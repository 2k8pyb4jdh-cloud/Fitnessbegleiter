const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const script = source.split('<script>')[1].split('</script>')[0];
const elements = new Map();
const get = id => { if (!elements.has(id)) elements.set(id,{textContent:'',innerHTML:'',querySelectorAll:()=>[]}); return elements.get(id); };
const context = vm.createContext({document:{getElementById:get},console,localStorage:{getItem:()=>null},window:{},Date});
vm.runInContext(script.slice(0,script.indexOf('$("saveBtn").onclick=saveDevice;'))+`
 globalThis.a={setState:s=>state=s,setMonth:(y,m)=>calCursor=new Date(y,m,1),renderCalendar, trainingDays};
})();`,context);
const dates=[1,3,6,7,10,11,13,14,15,20,21,22,28,29];
const log=(y,m,d)=>({date:new Date(y,m,d,12).toISOString()});
const data={devices:[{logs:dates.map(d=>log(2026,10,d)).concat([log(2026,11,31),log(2027,0,1),log(2026,0,1),log(2024,1,29)])},{logs:[log(2026,10,1),log(2026,10,29)]}]};
const before=JSON.stringify(data);context.a.setState(data);
for(const [y,m,expected] of [[2026,10,14],[2026,11,1],[2027,0,1],[2027,1,0],[2026,10,14],[2026,0,1],[2024,1,1]]){
 context.a.setMonth(y,m);context.a.renderCalendar();
 assert.equal(get('calMonth').textContent,expected);
 assert.equal((get('calendarGrid').innerHTML.match(/class="calDay trained /g)||[]).length,expected);
 assert.equal(get('calTitle').textContent,new Date(y,m,1).toLocaleDateString('de-DE',{month:'long',year:'numeric'}));
}
assert.equal(JSON.stringify(data),before);
assert.doesNotMatch(source,/id="calWeek"|id="calStreak"/);
console.log('PASS: selected month, 14 distinct November training days, multiple logs per day, year rollover, empty month, leap day, no data change');
