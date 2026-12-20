import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const {instance:{exports:sim}}=await WebAssembly.instantiate(readFileSync('web/public/engine.wasm'));
const full=execFileSync('build/aihf',['backtest','examples/fund.txt'],{encoding:'utf8'});
let checked=0;
for(let id=0;id<5;id++)for(const cap of [5,20,40,60,100])for(let fees=0;fees<2;fees++)
for(const cash of [10000,100000,1000000])for(let remove=0;remove<6;remove++){
  const ptr=sim.run(id,cap,fees,cash,remove);
  const bytes=new Uint8Array(sim.memory.buffer,ptr);
  const text=new TextDecoder().decode(bytes.subarray(0,bytes.indexOf(0)));
  assert.equal(text.match(/^session /gm).length,5);
  assert(!/NaN|Infinity/.test(text));
  if(!fees)assert(text.endsWith('costs 0.00'));
  if(!id&&cap===40&&fees&&cash===100000&&!remove){
    assert.equal(text.split('\ndrawdown ')[0],full.split('\nreturn ')[0]);
    assert(text.endsWith('drawdown 4.48 costs 659.41'));
  }
  checked++;
}
console.log('CLI parity on default replay and', checked,'browser scenarios passed');
