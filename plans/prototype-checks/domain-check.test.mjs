import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseArgs, render, checkDomain, DEFAULT_A } from '../../scripts/executable_domain-check.mjs';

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
