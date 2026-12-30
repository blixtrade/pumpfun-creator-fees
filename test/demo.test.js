import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { view, csv } from '../index.js';

const cli = fileURLToPath(new URL('../cli.js', import.meta.url));
const cleanEnv = { ...process.env };
delete cleanEnv.MEMECOINAPI_KEY;

test('cli --demo works offline without MEMECOINAPI_KEY', () => {
  const out = execFileSync(process.execPath, [cli, '--demo'], { env: cleanEnv, encoding: 'utf8' });
  assert.ok(out.trim().length > 10, 'expected non-empty demo output');
  assert.doesNotMatch(out, /\x1b\[/, 'non-TTY output should not contain ANSI escapes');
});

test('cli --demo --json emits valid JSON without MEMECOINAPI_KEY', () => {
  const out = execFileSync(process.execPath, [cli, '--demo', '--json'], { env: cleanEnv, encoding: 'utf8' });
  const parsed = JSON.parse(out);
  assert.ok(parsed && typeof parsed === 'object');
});

test('cli --version and -v print package version and exit 0', () => {
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  for (const flag of ['--version', '-v']) {
    const res = spawnSync(process.execPath, [cli, flag], { env: cleanEnv, encoding: 'utf8' });
    assert.equal(res.status, 0, res.stderr);
    assert.equal(res.stdout.trim(), version);
  }
});

test('view() appends zero-unclaimed note when unclaimed_sol is 0 and !means', () => {
  const zero = view({ wallet: 'W1', unclaimed_sol: 0, unclaimed_usd: 0, curve_unclaimed_sol: 0, pool_unclaimed_sol: 0 });
  assert.ok(zero.includes('All creator fees are claimed (nothing waiting).'));

  const nonZero = view({ wallet: 'W1', unclaimed_sol: 1.5, unclaimed_usd: 200, curve_unclaimed_sol: 1, pool_unclaimed_sol: 0.5 });
  assert.ok(!nonZero.includes('All creator fees are claimed'));
});

test('csv() formats single and multiple wallets and CLI --demo --csv works offline', () => {
  const single = csv({
    wallet: 'W1',
    unclaimed_sol: 1.25,
    unclaimed_usd: 200,
    curve_unclaimed_sol: 0.75,
    pool_unclaimed_sol: 0.5,
  });
  assert.equal(single, 'wallet,unclaimed_sol,unclaimed_usd,curve_unclaimed_sol,pool_unclaimed_sol\nW1,1.25,200,0.75,0.5');

  const multi = csv([
    { wallet: 'W1', unclaimed_sol: 1, unclaimed_usd: 150, curve_unclaimed_sol: 1, pool_unclaimed_sol: 0 },
    { wallet: 'W2', unclaimed_sol: 2, unclaimed_usd: 300, curve_unclaimed_sol: 0, pool_unclaimed_sol: 2 },
  ]);
  assert.equal(
    multi,
    'wallet,unclaimed_sol,unclaimed_usd,curve_unclaimed_sol,pool_unclaimed_sol\nW1,1,150,1,0\nW2,2,300,0,2',
  );

  const out = execFileSync(process.execPath, [cli, '--demo', '--csv'], { env: cleanEnv, encoding: 'utf8' });
  assert.ok(out.startsWith('wallet,unclaimed_sol,unclaimed_usd,curve_unclaimed_sol,pool_unclaimed_sol\n'));
});

test('view distinguishes unknown fees from an actual zero', () => {
  for (const value of [null, undefined, NaN, Infinity, -Infinity]) {
    const output = view({
      unclaimed_sol: value, unclaimed_usd: value,
      curve_unclaimed_sol: value, pool_unclaimed_sol: value,
    });
    assert.equal(output, 'Wallet:      -\nUnclaimed:   - SOL (-)\n  curve:     - SOL\n  PumpSwap:  - SOL');
    assert.equal(view(null), output);
  }
  const partial = view({ wallet: 'W1', curve_unclaimed_sol: 1.25, pool_unclaimed_sol: 0 });
  assert.match(partial, /1\.25 SOL/);
  assert.match(partial, /PumpSwap:\s+0 SOL/);
  assert.doesNotMatch(partial, /All creator fees are claimed/);
  assert.match(view({ unclaimed_sol: 0 }), /All creator fees are claimed/);
});
