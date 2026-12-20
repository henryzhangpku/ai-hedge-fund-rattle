// Generate the offline experiment from CLI output. Node is only needed to refresh the data.
import {readFileSync, writeFileSync, mkdtempSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const input = readFileSync('examples/fund.txt', 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'aihf-'));
const runs = {};
try {
  for (const [label, mix] of Object.entries({
    'All strategies':'1 1 1 1', 'Deep Value':'1 0 0 0', 'Earnings Drift':'0 1 0 0',
    'Fundamental L/S':'0 0 1 0', 'Inflections':'0 0 0 1'
  })) {
    runs[label] = {};
    for (const cap of [20,40,60,100]) {
      for (const fees of [true,false]) {
        const tape = input.replace(/^fund .+$/m, 'fund 100000 1 '+mix)
          .replace(/^risk 0.4 /m, 'risk '+cap/100+' ')
          .replace(/^cost .+$/m, fees?'cost 5 0.005 1 0.005':'cost 0 0 0 0.005');
        const file = join(dir,'tape.txt');
        writeFileSync(file,tape);
        const text = execFileSync(process.argv[2] || 'build/aihf',['backtest',file],{encoding:'utf8'});
        const days = text.split(/^session /m).slice(1).map(day=>{
          const [,a,b,nav,benchmark] = day.match(/shares \[(-?\d+), (-?\d+)\] NAV ([\d.]+) benchmark ([\d.]+)/);
          return [day.slice(0,8),+nav,+benchmark,+a,+b];
        });
        const [,dd,cost] = text.match(/max drawdown ([\d.]+)% .* costs ([\d.]+)/);
        if(days.length!==5) throw Error('Expected five sessions');
        runs[label][cap+'-'+fees] = {days,dd,cost};
      }
    }
  }
} finally {rmSync(dir,{recursive:true,force:true})}
const path='examples/replay.html';
const html=readFileSync(path,'utf8');
writeFileSync(path, html.replace(/^const runs = .*$/m,'const runs = '+JSON.stringify(runs)+';'));
