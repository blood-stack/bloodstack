import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseArgs, render, checkDomain, main, DEFAULT_A } from '../../scripts/executable_domain-check.mjs';

const script = fileURLToPath(new URL('../../scripts/executable_domain-check.mjs', import.meta.url));

test('--help exits 0 and names the script', () => {
  const out = execFileSync(script, ['--help'], { encoding: 'utf8' });
  assert.match(out, /Usage: executable_domain-check\.mjs/);
});

test('unknown flag exits 2 naming the flag', () => {
  const result = spawnSync(script, ['--bogus'], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--bogus/);
});

test('bad domain and bad values exit 2', () => {
  for (const args of [['not a domain'], ['--expect-a', '999.1.1.1'], ['--timeout', 'zero']]) {
    const result = spawnSync(script, args, { encoding: 'utf8' });
    assert.equal(result.status, 2, args.join(' '));
  }
});

test('parseArgs defaults and dry-run options', () => {
  const opts = parseArgs(['bloodstack.dev', '--plain', '--json', '--dry-run']);
  assert.equal(opts.domains[0], 'bloodstack.dev');
  assert.deepEqual(opts.allowedA, DEFAULT_A);
  assert.equal(opts.plain, true);
  assert.equal(opts.json, true);
  assert.equal(opts.dryRun, true);
});

test('Vercel DNS can serve flattened A records for both hosts', async () => {
  const result = await checkDomain(parseArgs([]), 'bloodstack.dev', {
    resolve4: async () => ['216.198.79.65', '64.29.17.65'],
    resolveCname: async () => { throw Object.assign(new Error(), { code: 'ENODATA' }); },
    request: async () => ({ ok: true, status: 200, headers: {} }),
  });
  assert.equal(result.ok, true);
});


test('render plain has no emoji; json parses', async () => {
  const opts = parseArgs(['bloodstack.dev']);
  const fake = {
    resolve4: async () => ['216.198.79.1'],
    resolveCname: async () => ['d2c09113b069e3fe.vercel-dns-017.com'],
    request: async (host) => ({
      ok: true, status: 200, headers: {},
      body: 'bloodstack',
      cert: { validTo: 'Dec 27 2027 00:00:00 GMT', issuer: 'Test' },
    }),
  };
  const result = await checkDomain(opts, 'bloodstack.dev', fake);
  assert.equal(result.ok, true);
  const plain = render([result], { ...opts, plain: true });
  assert.doesNotMatch(plain, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  const json = JSON.parse(render([result], { ...opts, json: true, plain: true }));
  assert.equal(json.ok, true);
  assert.equal(json.results[0].checks.length, 6);
});

test('--watch retries until checks pass', async () => {
  const opts = parseArgs(['bloodstack.dev', '--watch', '--every', '2', '--max', '10', '--plain']);
  let calls = 0;
  let nowMs = 0;
  const deps = {
    resolve4: async () => ['216.198.79.1'],
    resolveCname: async () => ['d2c09113b069e3fe.vercel-dns-017.com'],
    request: async () => {
      calls++;
      if (calls <= 3) return { ok: false, error: 'ECONNRESET' };
      return { ok: true, status: 200, headers: {}, body: 'bloodstack',
        cert: { validTo: 'Dec 27 2027 00:00:00 GMT', issuer: 'Test' } };
    },
    now: () => nowMs,
    sleep: async (ms) => { nowMs += ms; },
  };
  const lines = [];
  const io = { log: (line) => lines.push(line), error: (line) => lines.push(line) };
  const code = await main(['bloodstack.dev', '--watch', '--every', '2', '--max', '10', '--plain'], {}, io, deps);
  assert.equal(code, 0);
  assert.match(lines.join('\n'), /#1\s+WAIT/);
  assert.match(lines.join('\n'), /all checks passed/);
  assert.doesNotMatch(lines.join('\n'), /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  assert.equal(opts.everyMs, 2000);
});

test('--watch exits 3 after --max expires', async () => {
  let nowMs = 0;
  const deps = {
    resolve4: async () => ['216.198.79.1'],
    resolveCname: async () => ['d2c09113b069e3fe.vercel-dns-017.com'],
    request: async () => ({ ok: false, error: 'ECONNRESET' }),
    now: () => nowMs,
    sleep: async (ms) => { nowMs += ms; },
  };
  const out = [];
  const io = { log: (line) => out.push(line), error: (line) => out.push(line) };
  const code = await main(['bloodstack.dev', '--watch', '--every', '0.5', '--max', '0.02', '--plain'], {}, io, deps);
  assert.equal(code, 3);
  assert.match(out.join('\n'), /watch timed out/);
});

test('failed DNS or TLS marks result not ok', async () => {
  const opts = parseArgs(['bloodstack.dev']);
  const fake = {
    resolve4: async () => ['1.2.3.4'],
    resolveCname: async () => ['elsewhere.example.com'],
    request: async () => ({ ok: false, error: 'ECONNRESET' }),
  };
  const result = await checkDomain(opts, 'bloodstack.dev', fake);
  assert.equal(result.ok, false);
  assert.match(render([result], { ...opts, plain: true }), /FAIL/);
});
