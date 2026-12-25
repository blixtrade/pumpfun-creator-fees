import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from '../index.js';

test('multiple wallets return both rows and their combined amounts',async()=>{
  const wallets=['A'.repeat(32),'B'.repeat(32)];
  const originalFetch=globalThis.fetch, originalKey=process.env.MEMECOINAPI_KEY;
  const calls=[];
  process.env.MEMECOINAPI_KEY='synthetic';
  globalThis.fetch=async url=>{
    const wallet=new URL(url).pathname.split('/').at(-2); calls.push(wallet);
    const index=wallets.indexOf(wallet);
    return new Response(JSON.stringify({data:{wallet,unclaimed_sol:index+1,unclaimed_usd:(index+1)*10}}),{status:200});
  };
  try {
    const out=await run({_:wallets});
    assert.equal(out.data.length,2);
    assert.deepEqual(out.data.map(row=>row.wallet),wallets);
    for(const wallet of wallets) assert.ok(out.text.includes(wallet));
    assert.match(out.text,/Total unclaimed: 3(?:\.0+)? SOL \(\$30(?:\.0+)?\)/);
    assert.deepEqual(calls,wallets);
    const one=await run({_: [wallets[0]]});
    assert.equal(Array.isArray(one.data),false);
    assert.equal(one.data.wallet,wallets[0]);
    calls.length=0;
    await assert.rejects(run({_: [wallets[0],'invalid']}),/doesn't look/);
    assert.equal(calls.length,0);
  } finally {
    globalThis.fetch=originalFetch;
    if(originalKey===undefined)delete process.env.MEMECOINAPI_KEY;
    else process.env.MEMECOINAPI_KEY=originalKey;
  }
});
