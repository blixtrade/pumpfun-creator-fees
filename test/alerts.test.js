import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {run} from '../index.js';

const cli = fileURLToPath(new URL('../cli.js',import.meta.url));
const wallet = 'A'.repeat(32);
function invoke(amount,minimum,extra=[]) {
  const code = `process.env.MEMECOINAPI_KEY='synthetic';
  globalThis.fetch=async()=>new Response(JSON.stringify({data:{wallet:'synthetic',unclaimed_sol:${amount},unclaimed_usd:0,curve_unclaimed_sol:0,pool_unclaimed_sol:0}}),{status:200});
  process.argv=[process.execPath,${JSON.stringify(cli)},'--exit-code',${JSON.stringify(wallet)},'--min-sol',${JSON.stringify(String(minimum))},...${JSON.stringify(extra)}];
  await import(${JSON.stringify(new URL('../cli.js',import.meta.url).href)});`;
  return spawnSync(process.execPath,['--input-type=module','-e',code],{encoding:'utf8'});
}
for(const [amount,expected] of [[1.2,2],[0.1,0],[0.5,0]]) test('CLI threshold '+amount,()=>{
  const result=invoke(amount,0.5,['--json']);
  assert.equal(result.status,expected,result.stderr);
  assert.equal(JSON.parse(result.stdout).unclaimed_sol,amount);
});
test('invalid thresholds are rejected before a request',async()=>{
  for(const value of ['abc','Infinity',-1,true,'']) {
    await assert.rejects(run({_: [wallet],'exit-code':true,'min-sol':value}),/--min-sol/);
  }
});
