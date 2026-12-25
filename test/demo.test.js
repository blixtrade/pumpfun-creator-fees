import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { view } from '../index.js';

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
