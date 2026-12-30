const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
let now=Date.parse('2026-12-30T12:00:00Z'), fail=false, signals=0, beeps=0;
const intervals=new Map(), elements=new Map(), data=new Map(), session=new Map();let seq=0;
class Clock extends Date {constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
function element(){return {value:'',dataset:{},children:[],style:{},hidden:false,classList:{toggle(){}},listeners:{},addEventListener(k,f){(this.listeners[k]??=[]).push(f)},dispatchEvent(e){for(const f of this.listeners[e.type]||[])f()},append(...nodes){this.children.push(...nodes)},querySelector(s){return s==='.singleSetSave'?this.children.find(x=>x.className?.includes('singleSetSave')):null},set textContent(v){this._text=v},get textContent(){return this._text},get innerHTML(){return String(this._text??'').replace(/&/g,'&amp;').replace(/</g,'&lt;')}}}
const get=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id)};
function storage(map){return{getItem:k=>map.get(k)??null,setItem(k,v){if(fail&&map===data)throw Error('write');map.set(k,v)},removeItem:k=>map.delete(k)}}
class AudioContext{constructor(){this.state='running';this.destination={};this.currentTime=0}createOscillator(){return{frequency:{},connect(){},start(){beeps++},stop(){}}}createGain(){return{gain:{},connect(){}}}}
const context=vm.createContext({console,Date:Clock,document:{getElementById:get,createElement:element},window:{AudioContext},navigator:{vibrate(){signals++}},localStorage:storage(data),sessionStorage:storage(session),alert(){},confirm(){return true},setInterval(f){intervals.set(++seq,f);return seq},clearInterval(i){intervals.delete(i)},Event:class{constructor(type){this.type=type}}});
vm.runInContext(source.slice(0,source.indexOf('$("saveBtn").onclick=saveDevice;'))+`
 globalThis.a={setState:s=>state=s,getState:()=>state,getSetDraft,storeSetDraft,methodLabel,methodSetCount,methodTarget,rpSeconds,defaultSetWeight,draftSetInputs,bindSetDraft,readTrainingForm,buildTrainingLog,commitTraining,methodMetrics,historyDetailsHtml,buildAnalysisPrompt,coachRecommendation,coachComparison,isAssistedPullup,bestWeight,restPauseDetails,selectedMethod,regularWorkSets,stopRestTimer,startRestTimer,startRestPauseTimer,restoreTimer,timerTick,timer,trainingSetLabel, setNote:()=>askTrainingNote=async()=>({text:"Halten",decision:"hold",freeText:""})};
})();`,context);
const a=context.a;const note={text:'Halten',decision:'hold',freeText:''};
const plain=x=>JSON.parse(JSON.stringify(x));
const old={date:'2026-12-01T10:00:00Z',method:'Klassisch 3×8',setReps:[8,7,6],setWeights:[40,40,40],trainingNote:'alt',unknownField:42};
const d={id:'a',name:'Trizeps',muscle:'Arme',weight:44,sets:3,reps:9,step:5,logs:[structuredClone(old)]};
const other={id:'b',name:'Klimmzüge (assistiert)',weight:60,step:5,logs:[]};a.setState({devices:[d,other]});
function setup(count, prefix='r', wp='w', id='grid'){const cards=Array.from({length:count},element);const grid={children:cards};const root=get(id);root.querySelector=()=>grid;root.querySelectorAll=()=>cards;for(let i=0;i<count;i++){elements.set(prefix+'_'+i,element());elements.set(wp+'_'+i,element());get(wp+'_'+i).value=String(a.defaultSetWeight(d,i,a.selectedMethod(d),a.getSetDraft(d)?.rows));}a.bindSetDraft(d,id,prefix,wp);return {cards,save(i){cards[i].children[0].onclick()},set(i,r,w){get(prefix+'_'+i).value=String(r);if(w!==undefined){get(wp+'_'+i).value=String(w);get(wp+'_'+i).dispatchEvent({type:'input'})}}}}
function runClock(seconds){now+=seconds*1000;for(const f of [...intervals.values()])f()}
assert.equal(a.methodLabel('Klassisch 3×8'),'Klassisches Krafttraining');
assert.equal(a.isAssistedPullup(other),true);
assert.equal(a.methodTarget(d),'Frei eintragbar');
assert.equal(a.rpSeconds(9),20);assert.equal(a.rpSeconds(10),10);assert.equal(a.rpSeconds(30),30);assert.equal(a.rpSeconds(31),20);
assert.equal(a.storeSetDraft(d,{method:'restPause',rows:[],plannedCount:6,restPauseSeconds:20}),true);
assert.equal(a.methodSetCount(d),6);assert.match(a.draftSetInputs(d,'r','w'),/Rest-Pause 2/);
let f=setup(6);
for(let i=0;i<3;i++){f.set(i,8,i===0?24:44);f.save(i);assert.equal(intervals.size,0)}
f.set(3,8,46);assert.equal(get('w_4').value,'46');assert.equal(get('w_5').value,'46');
f.set(3,8,44);fail=true;f.save(3);assert.equal(intervals.size,0);assert.equal(a.getSetDraft(d).rows[3],undefined);fail=false;
f.save(3);assert.equal(a.timer.remaining,20);assert.equal(intervals.size,1);const t=a.timer.deadline;
runClock(5);assert.equal(a.timer.remaining,15);f.save(3);assert.equal(a.timer.deadline,t);
const savedAt=a.getSetDraft(d).rows[3].savedAt;
runClock(15);assert.equal(intervals.size,0);assert.equal(signals,1);assert.equal(beeps,1);
f.set(4,4);f.save(4);assert.equal(intervals.size,1);
f.set(5,3);f.save(5);assert.equal(intervals.size,0);
const form=a.readTrainingForm(d,'grid','r','w');const {log}=a.buildTrainingLog(d,form,note);
assert.equal(log.regularReps,24);assert.equal(log.restPauseReps,7);assert.equal(log.restPauseStagesCompleted,2);assert.equal(log.volumeKgReps,1556);assert.equal(log.setTimestamps[3].savedAt,savedAt);assert.equal(log.restPausePauses.length,2);
assert.equal(log.restPauseWeightMismatch,false);assert.equal(log.up,false);
f.set(5,3,40);const mismatched=a.buildTrainingLog(d,a.readTrainingForm(d,'grid','r','w'),note).log;assert.equal(mismatched.restPauseWeightMismatch,true);assert.match(a.restPauseDetails(d,mismatched).join(' '),/Abweichende Stufengewichte/);
f.set(5,3,44);d.logs.unshift(log);assert.match(a.historyDetailsHtml(d,log),/Rest-Pause 2/);let prompt=a.buildAnalysisPrompt();assert.match(prompt,/Reguläre Arbeitswiederholungen: 24/);assert.match(prompt,/Zusätzliche Rest-Pause-Wiederholungen: 7/);assert.match(prompt,/vorgesehenen Pause, nicht zwingend/);assert.match(prompt,/Halten/);assert.deepEqual(d.logs[1],old);assert.equal(d.reps,9);assert.equal(d.sets,3);
const restored=plain(a.getState());assert.deepEqual(restored.devices[0].logs[0],plain(log));assert.deepEqual(restored.devices[0].logs[1],old);
a.storeSetDraft(d,{method:'restPause',rows:[],plannedCount:7,restPauseSeconds:10,restPauseVibration:false});assert.equal(a.methodSetCount(d),7);f=setup(7,'woRep','woWeight','workout');
for(let i=0;i<4;i++){f.set(i,i===0?6:7,44);f.save(i)}
assert.equal(a.timer.remaining,10);const signalBefore=signals;runClock(10);assert.equal(signals,signalBefore);
f.set(4,2,44);f.save(4);assert.equal(a.timer.remaining,10);
let early=a.readTrainingForm(d,'workout','woRep','woWeight',true);let earlyLog=a.buildTrainingLog(d,early,note).log;assert.equal(earlyLog.restPauseStagesCompleted,1);assert.equal(earlyLog.restPauseEndedEarly,true);assert.equal(earlyLog.regularReps,21);assert.equal(earlyLog.restPausePlannedStages,3);
a.setNote();(async()=>{fail=true;assert.equal(await a.commitTraining(d,'workout','woRep','woWeight',true),false);assert.equal(d.logs.length,2);assert.ok(a.getSetDraft(d));fail=false;assert.equal(await a.commitTraining(d,'workout','woRep','woWeight',true),true);assert.equal(d.logs.length,3);assert.equal(a.getSetDraft(d),null);
for(const reps of [5,8,12]){const x={...d,logs:[{method:'classic',warmupFirst:true,setWeights:[20,44,44,44],setReps:[8,reps,reps,reps]}]};assert.match(a.coachRecommendation(x).title,/Keine automatische/)}
other.logs=[{method:'classic',warmupFirst:true,setReps:[8,5,5,5],setWeights:[70,55,55,55],trainingDecision:'increase'}];assert.equal(a.coachRecommendation(other).weight,50);assert.equal(a.bestWeight(other),55);
a.storeSetDraft(d,{method:'stair',rows:[]});assert.equal(a.methodTarget(d),'3 / 4 / 5 / 6 / 7');f=setup(6);f.set(1,3);f.save(1);assert.equal(a.timer.remaining,15);a.stopRestTimer();
a.storeSetDraft(d,{method:'drop',rows:[]});assert.equal(a.methodSetCount(d),5);assert.equal(a.defaultSetWeight(d,4,'drop'),'');
a.storeSetDraft(d,{method:'restPause',rows:[],restPauseSeconds:30});a.startRestPauseTimer(d);assert.equal(a.timer.remaining,30);runClock(7);assert.equal(a.timer.remaining,23);intervals.clear();a.timer.handle=null;a.restoreTimer();assert.equal(a.timer.remaining,23);assert.equal(intervals.size,1);a.startRestTimer(60);assert.equal(intervals.size,1);a.stopRestTimer();assert.equal(intervals.size,0);
console.log('PASS: method selection, legacy alias, weights, timestamps, timers, storage rollback, early end, metrics, export, backup roundtrip, progression, stair/drop regression');
})().catch(e=>{console.error(e);process.exitCode=1});
