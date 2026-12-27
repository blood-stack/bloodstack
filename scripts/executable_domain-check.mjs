#!/usr/bin/env node
/**
 * domain-check - verify a deployed domain's DNS, www CNAME or A, and HTTPS site.
 *
 * Usage:
 *   scripts/executable_domain-check.mjs [DOMAIN] [options]
 *   scripts/executable_domain-check.mjs bloodstack.dev --expect-body bloodstack
 *   scripts/executable_domain-check.mjs --json --plain bloodstack.dev
 *   scripts/executable_domain-check.mjs --watch --every 5 --max 120
 *
 * Checks: apex A records, www CNAME or A, HTTP->HTTPS, HTTPS status and TLS cert.
 * --watch repeats the checks until they pass or --max minutes run out.
 * Defaults to bloodstack.dev with Vercel's A and CNAME targets.
 * Env overrides: DOMAIN_CHECK_DOMAIN, DOMAIN_CHECK_TIMEOUT (seconds).
 *
 * Impact: read-only; performs DNS lookups and HTTPS requests only.
 *
 * Exit: 0 valid, 2 usage or invalid input, 3 check failed or timeout, 130 Ctrl-C.
 */

import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import { pathToFileURL } from 'node:url';

export const HELP = `Usage: executable_domain-check.mjs [DOMAIN] [options]

Verify DNS (apex A), www CNAME or A, HTTP->HTTPS redirect and HTTPS site status.

Arguments:
  DOMAIN                 Domain to check (default: bloodstack.dev,
                         or DOMAIN_CHECK_DOMAIN)

Options:
  --domain DOMAIN        Same as the positional DOMAIN (repeatable)
  --expect-a IP          Allowed apex A value (repeatable; default Vercel anycast)
  --expect-cname HOST    Allowed www CNAME target (repeatable; default Vercel)
  --expect-body TEXT     Require TEXT in the HTTPS apex response body
  --timeout SECONDS      Per-request timeout (default: 15, or DOMAIN_CHECK_TIMEOUT)
  --watch                Repeat until every check passes or --max minutes run out
  --every SECONDS        Seconds between --watch attempts (default: 5)
  --max MINUTES          Minutes to keep watching before failing (default: 120)
  --dry-run              Print the checks without network access
  --plain                Plain output without emoji
  --quiet                Only print failures and the final status
  --json                 Print one JSON result object
  -h, --help             Show this help

Exit: 0 valid, 2 bad usage, 3 check failed or watch timeout, 130 Ctrl-C.
`;

export const DEFAULT_A = ['216.198.79.1', '64.29.17.1', '76.76.21.21', '216.198.79.65', '64.29.17.65'];
export const DEFAULT_CNAME = [
  'd2c09113b069e3fe.vercel-dns-017.com',
  'cname.vercel-dns.com',
];

const DOMAIN_RE = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const HOST_RE = /^[a-z0-9.-]+\.[a-z]{2,63}$/;

export class UsageError extends Error {}

export function parseArgs(argv, env = process.env) {
  const opts = {
    domains: [],
    allowedA: [],
    allowedCname: [],
    expectBody: null,
    timeoutMs: Number(env.DOMAIN_CHECK_TIMEOUT ?? 15) * 1000,
    watch: false,
    everyMs: 5000,
    maxMs: 120 * 60 * 1000,
    dryRun: false,
    plain: false,
    quiet: false,
    json: false,
    help: false,
  };
  const value = (flag, raw) => {
    if (raw === undefined || raw.startsWith('--')) {
      throw new UsageError(`${flag} needs a value`);
    }
    return raw;
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const [flag, inline] = arg.startsWith('--') && arg.includes('=')
      ? [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)]
      : [arg, undefined];
    const next = () => {
      if (inline !== undefined) return inline;
      if (i + 1 >= argv.length) throw new UsageError(`${flag} needs a value`);
      return argv[++i];
    };
    switch (flag) {
      case '-h':
      case '--help': opts.help = true; break;
      case '--domain': opts.domains.push(next().toLowerCase()); break;
      case '--expect-a': {
        const ip = value(flag, next());
        if (!IPV4_RE.test(ip)) throw new UsageError(`--expect-a needs an IPv4 address, got '${ip}'`);
        opts.allowedA.push(ip);
        break;
      }
      case '--expect-cname': {
        const host = value(flag, next()).toLowerCase().replace(/\.$/, '');
        if (!HOST_RE.test(host)) throw new UsageError(`--expect-cname needs a hostname, got '${host}'`);
        opts.allowedCname.push(host);
        break;
      }
      case '--expect-body': opts.expectBody = value(flag, next()); break;
      case '--timeout': {
        const raw = value(flag, next());
        const sec = Number(raw);
        if (!Number.isFinite(sec) || sec <= 0) {
          throw new UsageError(`--timeout needs a positive number of seconds, got '${raw}'`);
        }
        opts.timeoutMs = sec * 1000;
        break;
      }
      case '--watch': opts.watch = true; break;
      case '--every': {
        const raw = value(flag, next());
        const sec = Number(raw);
        if (!Number.isFinite(sec) || sec <= 0) {
          throw new UsageError(`--every needs a positive number of seconds, got '${raw}'`);
        }
        opts.everyMs = sec * 1000;
        break;
      }
      case '--max': {
        const raw = value(flag, next());
        const min = Number(raw);
        if (!Number.isFinite(min) || min <= 0) {
          throw new UsageError(`--max needs a positive number of minutes, got '${raw}'`);
        }
        opts.maxMs = min * 60 * 1000;
        break;
      }
      case '--dry-run': opts.dryRun = true; break;
      case '--plain': opts.plain = true; break;
      case '--quiet': opts.quiet = true; break;
      case '--json': opts.json = true; break;
      default:
        if (arg.startsWith('-')) throw new UsageError(`unknown flag '${arg}'`);
        opts.domains.push(arg.toLowerCase());
    }
  }
  if (!opts.domains.length) {
    opts.domains.push((env.DOMAIN_CHECK_DOMAIN ?? 'bloodstack.dev').toLowerCase());
  }
  for (const domain of opts.domains) {
    if (!DOMAIN_RE.test(domain)) {
      throw new UsageError(`invalid domain '${domain}' (expected example.com)`);
    }
  }
  if (!opts.allowedA.length) opts.allowedA = [...DEFAULT_A];
  opts.allowFlattenedWww = !opts.allowedCname.length;
  if (!opts.allowedCname.length) opts.allowedCname = [...DEFAULT_CNAME];
  if (!Number.isFinite(opts.timeoutMs) || opts.timeoutMs <= 0) {
    throw new UsageError(`DOMAIN_CHECK_TIMEOUT must be a positive number, got '${env.DOMAIN_CHECK_TIMEOUT}'`);
  }
  return opts;
}

export function resolveUrl(hostname, timeoutMs, secure = true) {
  return new Promise((resolve) => {
    const lib = secure ? https : http;
    const req = lib.request(
      { hostname, port: secure ? 443 : 80, path: '/', method: 'GET', timeout: timeoutMs },
      (res) => {
        const chunks = [];
        let size = 0;
        res.on('data', (chunk) => {
          if (size < 262144) {
            chunks.push(chunk);
            size += chunk.length;
          }
        });
        res.on('end', () => {
          const cert = secure ? res.socket?.getPeerCertificate?.() : null;
          resolve({
            ok: true,
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
            cert: cert?.valid_to ? {
              validTo: cert.valid_to,
              subject: cert.subject?.CN ?? null,
              issuer: cert.issuer?.O ?? cert.issuer?.CN ?? null,
            } : null,
          });
        });
      },
    );
    req.on('timeout', () => req.destroy(Object.assign(new Error(`timed out after ${timeoutMs / 1000}s`), { code: 'ETIMEDOUT' })));
    req.on('error', (error) => resolve({ ok: false, error: error.code ?? error.message }));
    req.end();
  });
}

export async function checkDomain(opts, domain, deps = {}) {
  const resolve4 = deps.resolve4 ?? ((name) => dns.resolve4(name));
  const resolveCname = deps.resolveCname ?? ((name) => dns.resolveCname(name));
  const request = deps.request ?? resolveUrl;
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok, detail });

  let aRecords = [];
  try {
    aRecords = await resolve4(domain);
    const bad = aRecords.filter((ip) => !opts.allowedA.includes(ip));
    add('dns-a', aRecords.length > 0 && bad.length === 0,
      aRecords.length ? `A ${aRecords.join(', ')}` : 'no A records');
  } catch (error) {
    add('dns-a', false, `A lookup failed: ${error.code ?? error.message}`);
  }

  try {
    const cnames = (await resolveCname(`www.${domain}`)).map((h) => h.toLowerCase().replace(/\.$/, ''));
    const bad = cnames.filter((h) => !opts.allowedCname.includes(h));
    add('dns-www-cname', cnames.length > 0 && bad.length === 0,
      cnames.length ? `CNAME www -> ${cnames.join(', ')}` : 'no www CNAME');
  } catch (error) {
    if (error.code !== 'ENODATA' || !opts.allowFlattenedWww) {
      add('dns-www-cname', false, `www CNAME lookup failed: ${error.code ?? error.message}`);
    } else {
      try {
        const addresses = await resolve4(`www.${domain}`);
        add('dns-www-a', addresses.length > 0 && addresses.every(ip => opts.allowedA.includes(ip)),
          `A www -> ${addresses.join(', ')}`);
      } catch (failure) {
        add('dns-www-a', false, `www A lookup failed: ${failure.code ?? failure.message}`);
      }
    }
  }

  if (opts.dryRun) return { domain, ok: true, dryRun: true, checks };

  const httpRes = await request(domain, opts.timeoutMs, false);
  if (!httpRes.ok) {
    add('http', false, `HTTP error: ${httpRes.error}`);
  } else {
    const location = httpRes.headers?.location ?? '';
    const redirects = httpRes.status >= 300 && httpRes.status < 400 && /^https:\/\//i.test(location);
    const serves = httpRes.status >= 200 && httpRes.status < 300;
    add('http', redirects || serves,
      redirects ? `HTTP ${httpRes.status} -> ${location}`
        : serves ? `HTTP ${httpRes.status} (no HTTPS redirect)`
          : `HTTP ${httpRes.status}`);
  }

  const httpsRes = await request(domain, opts.timeoutMs, true);
  if (!httpsRes.ok) {
    add('https', false, `HTTPS error: ${httpsRes.error}`);
  } else {
    const statusOk = httpsRes.status >= 200 && httpsRes.status < 300;
    add('https', statusOk, `HTTPS ${httpsRes.status}`);
    if (httpsRes.cert) {
      const expires = new Date(httpsRes.cert.validTo);
      const valid = Number.isFinite(expires.getTime()) && expires.getTime() > Date.now();
      add('tls', valid, valid
        ? `cert valid to ${expires.toISOString().slice(0, 10)} (${httpsRes.cert.issuer ?? 'issuer unknown'})`
        : `cert expired or unreadable: ${httpsRes.cert.validTo}`);
    }
    if (opts.expectBody) {
      const found = httpsRes.body.includes(opts.expectBody);
      add('body', found, found
        ? `body contains '${opts.expectBody}'`
        : `body missing '${opts.expectBody}'`);
    }
  }

  const wwwRes = await request(`www.${domain}`, opts.timeoutMs, true);
  if (!wwwRes.ok) {
    add('https-www', false, `HTTPS www error: ${wwwRes.error}`);
  } else {
    const location = wwwRes.headers?.location ?? '';
    const ok = (wwwRes.status >= 200 && wwwRes.status < 300) || (wwwRes.status >= 300 && wwwRes.status < 400);
    add('https-www', ok, wwwRes.status >= 300 && wwwRes.status < 400
      ? `HTTPS www ${wwwRes.status} -> ${location}`
      : `HTTPS www ${wwwRes.status}`);
  }

  return { domain, ok: checks.every((check) => check.ok), dryRun: false, checks };
}

export function render(results, opts) {
  if (opts.json) {
    return `${JSON.stringify({ ok: results.every((r) => r.ok), results }, null, 2)}\n`;
  }
  const lines = [];
  for (const result of results) {
    if (!opts.quiet) {
      const mark = result.dryRun ? (opts.plain ? 'DRY ' : '🧪 dry-run')
        : result.ok ? (opts.plain ? 'OK  ' : '✅') : (opts.plain ? 'FAIL' : '❌');
      lines.push(`${mark} ${result.domain}`);
    }
    for (const check of result.checks) {
      if (opts.quiet && check.ok) continue;
      const mark = check.ok ? (opts.plain ? 'OK  ' : '✅') : (opts.plain ? 'FAIL' : '❌');
      lines.push(`  ${mark} ${check.name.padEnd(14)} ${check.detail}`);
    }
  }
  if (!opts.quiet) {
    const allOk = results.every((r) => r.ok);
    const summary = opts.dryRun ? 'dry run: no network requests made'
      : allOk ? 'all checks passed' : 'one or more checks failed';
    lines.push('', opts.plain ? summary : `${allOk ? '🎉' : '💤'} ${summary}`);
  }
  return `${lines.join('\n')}\n`;
}

function elapsedLabel(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s >= 3600) return `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;
  if (s >= 60) return `${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s`;
  return `${s}s`;
}

function attemptSummary(results, opts) {
  const checks = results.flatMap((result) => result.checks);
  const failed = checks.filter((check) => !check.ok);
  if (!failed.length) return opts.plain ? 'OK' : '✅ OK';
  const names = [...new Set(failed.map((check) => check.name))];
  const label = opts.plain ? 'WAIT' : '⏳ WAIT';
  return `${label} ${names.join(', ')}`;
}

export async function runWatch(opts, io, deps = {}) {
  const sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const now = deps.now ?? (() => Date.now());
  const start = now();
  let attempt = 0;
  let lastResults = [];
  const progress = opts.json ? io.error : io.log;

  while (true) {
    attempt++;
    const results = [];
    for (const domain of opts.domains) {
      results.push(await checkDomain(opts, domain, deps));
    }
    lastResults = results;
    const elapsed = elapsedLabel(now() - start);
    const stamp = new Date().toTimeString().slice(0, 8);
    if (!opts.quiet) {
      progress(`${stamp}  #${String(attempt).padEnd(4)} ${attemptSummary(results, opts)}  +${elapsed}`);
    }
    const passed = results.every((result) => result.ok);
    const timedOut = now() - start >= opts.maxMs;
    if (passed || timedOut) {
      if (opts.json) {
        io.log(JSON.stringify({
          ok: passed,
          timedOut: !passed && timedOut,
          attempts: attempt,
          elapsedMs: now() - start,
          results,
        }, null, 2));
      } else if (!opts.quiet || !passed) {
        io.log(render(results, opts).trimEnd());
      }
      if (timedOut && !passed && !opts.quiet) {
        io.log(opts.plain ? 'watch timed out' : '💤 watch timed out');
      }
      return passed ? 0 : 3;
    }
    await sleep(opts.everyMs);
  }
}

export async function main(argv = process.argv.slice(2), env = process.env, io = console, deps = {}) {
  let opts;
  try {
    opts = parseArgs(argv, env);
  } catch (error) {
    if (error instanceof UsageError) {
      io.error(`error: ${error.message}`);
      io.error('run with --help for usage');
      return 2;
    }
    throw error;
  }
  if (opts.help) {
    io.log(HELP.trimEnd());
    return 0;
  }
  if (opts.watch && !opts.dryRun) {
    return runWatch(opts, io, deps);
  }
  const results = [];
  for (const domain of opts.domains) {
    results.push(await checkDomain(opts, domain, deps));
  }
  io.log(render(results, opts).trimEnd());
  return results.every((result) => result.ok) ? 0 : 3;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.once('SIGINT', () => { process.exit(130); });
  main().then((code) => { process.exitCode = code; }).catch((error) => {
    console.error(`error: ${error.message}`);
    process.exitCode = 3;
  });
}
