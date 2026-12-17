import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readBackup,recoverDraft} from '../docs/js/state.js';
import {audioCatalog, minutes} from '../docs/js/content.js';
import {programs, dayPlan, dayStep} from '../docs/js/day-content.js';
import {assessDay, renderDay} from '../docs/js/day.js';

const aDay='2031-02-17', later='2031-02-18';
const stamp='2031-02-17T08:00:00Z';
const base=()=>({lesson:{step:6,completedAt:stamp,dueDate:later},practice:{},
  settings:{theme:'system',timerPaused:false},time:{}});
const backup=data=>readBackup({format:'baza-francais',version:1,data});
const all=Object.values(programs).flatMap(p=>p.tasks);
const task=id=>all.find(t=>t.id===id);
function outcome(t,extra={}){
  return {text:t.type==='say'?'':t.type==='build'?t.model.replace(/[.!?]$/,''):t.model,
    kind:t.type==='say'?'say':t.type==='choice'?'pick':'answer',done:true,
    read:false,heard:!!t.listen,aid:false,retry:false,...extra};
}
const review=(id,text,flags={})=>assessDay(task(id),outcome(task(id),{text,...flags}));
function fill(data,name,size=programs[name].tasks.length){
  const learning=data.practice.daily??={v:1,runs:{}};
  return learning.runs[name]={answers:Object.fromEntries(programs[name].tasks.slice(0,size).map(t=>[t.id,outcome(t)]))};
}
// Этот двойник проверяет только содержимое первого рендера. Поведение браузера
// и DOM отдельно проверяются на выпущенной сборке.
function markup(data,today=aDay,extra=false,walkSummary=false){
  const host={querySelector:()=>null,addEventListener(){}};
  const root={querySelector:()=>host};
  renderDay(root,{state:()=>structuredClone(data),today:()=>today,esc:s=>String(s),
    audio:(id,opts)=>'<audio data-id="'+id+'" data-text="'+opts.transcript+'"></audio>'},{extra,walkSummary});
  return root.innerHTML;
}

test('У каждого шага есть уникальные ситуация и ID. Длительность — проект, не блокировка',()=>{
  assert.equal(new Set(all.map(x=>x.id)).size,all.length);
  assert.equal(new Set(all.map(x=>x.situation)).size,all.length);
  const planned=key=>programs[key].tasks.reduce((s,t)=>s+t.seconds,0);
  assert.ok(planned('street')+minutes.reduce((a,b)=>a+b)*60>=1800);
  assert.ok(planned('desk')>=1800);
  for(const p of [programs.street,programs.desk]){
    assert.deepEqual(p.tasks.filter(x=>x.blind),p.tasks.slice(-2));
    assert.ok(p.tasks.slice(-2).every(t=>t.type==='write'&&!t.listen));
    assert.deepEqual(new Set(p.tasks.map(x=>x.type)),new Set(['choice','say','build','edit','write']));
  }
  for(const t of all){
    assert.ok(t.situation&&t.task&&t.model&&t.why&&t.seconds>0,t.id);
    for(const id of [t.sample,t.compare,t.listen].filter(Boolean)){
      assert.ok(audioCatalog[id]&&!audioCatalog[id].hidden,id);
    }
    if(t.options)assert.equal(t.options.filter(s=>s===t.model).length,1,t.id);
    if(t.tiles)assert.equal(new Set(t.tiles).size,t.tiles.length,t.id);
  }
});

test('Доступ до урока и при отсрочке: на обеих ссылках ни ключей, ни флага подсказки',()=>{
  const data=base();
  data.lesson={step:5,answers:{},drafts:{transferA:'Je…'}};
  const before=structuredClone(data);
  for(const extra of [true,false]){
    const html=markup(data,aDay,extra);
    assert.match(html,/#\/lesson/);
    assert.doesNotMatch(html,/Je cherche|Laquelle|<audio|pharmacie|boulangerie|librairie|day-answer/);
  }
  assert.deepEqual(data,before);
  const due=base();
  for(const extra of [true,false]){
    const html=markup(due,later,extra);
    assert.match(html,/#\/delayed/);
    assert.doesNotMatch(html,/Je cherche|Laquelle|<audio|pharmacie|boulangerie|librairie|day-answer/);
  }
  assert.equal(due.lesson.delayed,undefined);
});
test('Основа → прогулка → итог → отсрочка → стойка → итог без потери основной попытки',()=>{
  const s=base(), original=structuredClone(s.lesson);
  assert.equal(dayPlan(s,aDay).name,'street');
  fill(s,'street',4);
  assert.equal(dayStep(s,'street').task.id,'voice');
  assert.equal(dayPlan(s,later).route,'delayed');
  fill(s,'street');
  assert.equal(dayPlan(s,aDay).summary,true);
  assert.deepEqual(s.lesson,original);
  s.lesson.delayed={completedAt:stamp};
  assert.equal(dayPlan(s,later).name,'desk');
  assert.equal(dayPlan(s,later).summary,undefined);
  fill(s,'desk');
  assert.equal(dayPlan(s,later).summary,true);
  assert.match(markup(s,later),/Оба занятия завершены/);
  assert.deepEqual(backup(s),s);
});
test('Все модели проверены; самосверка, опора, повтор, пропуск не выдают самостоятельный успех',()=>{
  for(const t of all){
    const check=flags=>assessDay(t,outcome(t,flags));
    if(t.type==='say'){
      assert.equal(check({}).state,'self',t.id);
    }else{
      assert.equal(check({}).state,'correct',t.id);
      for(const flag of ['read','retry','aid'])assert.notEqual(check({[flag]:true}).state,'correct',t.id);
    }
    assert.equal(check({kind:'skip',text:''}).state,'skip');
    if(t.listen){
      assert.notEqual(check({heard:false}).state,'correct');
      assert.notEqual(check({read:true,heard:true}).state,'correct');
    }
    for(const wrong of (t.options??[]).filter(x=>x!==t.model))assert.ok(!check({text:wrong}).goal,t.id);
  }
});
test('Смысл, форма, правописание, намерение и неизвестная реплика различаются',()=>{
  assert.equal(review('counter','Laquelle, s’il vous plaît ?').state,'correct');
  assert.equal(review('parcel-desk','Quelle boulangerie ?').goal,true);
  assert.equal(review('parcel-desk','Quelle boulangerie ?').target,false);
  assert.equal(review('festival','Il y a une pharmacie tout près.').goal,true);
  assert.equal(review('festival','Il y en a une à côté.').target,true);
  assert.equal(review('festival','Laquelle ?').state,'nuance');
  assert.equal(review('festival','Il y en a tout près.').state,'nuance');
  assert.equal(review('festival','Il y a une pharmacie près d’ici.').target,false);
  assert.equal(review('parcel-desk','Vous parlez de quelle boulangerie ?').target,false);
  assert.equal(review('festival','Il y en a une tout pres.').state,'nuance');
  assert.equal(review('festival','Il n’y en a pas.').state,'self');
  assert.equal(review('morning','Laquelle merci').state,'self');
  assert.equal(review('refuse','Non, merci beaucoup !').state,'correct');
  assert.equal(review('refuse','Oui, merci.').state,'nuance');
  assert.equal(review('refuse','Non.').state,'nuance');
  assert.equal(review('accept','oui, merci !').state,'correct');
  assert.match(review('pointing','Laquelle ?').title,/можно/);
  assert.match(review('bread','Je cherche la pharmacie.').note,/по-прежнему|всё ещё/);
  assert.match(review('change','Je la cherche boulangerie.').title,/порядок слов и артикль/);
  assert.equal(review('ticket','Je cherche une boulangerie.').state,'nuance');
  assert.equal(review('battery','Où se trouve une pharmacie ?').goal,true);
  for(const id of ['ticket','battery','parcel-desk','festival'])assert.equal(review(id,'Мой неизвестный вариант.').state,'self');
});
test('Разбор обеих свободных проб появляется только после второго ответа',()=>{
  for(const name of ['street','desk']){
    const s=base(), p=programs[name];
    if(name==='desk'){s.lesson.delayed={completedAt:stamp};fill(s,'street');}
    const run=fill(s,name,p.tasks.length-1);
    const first=markup(s);
    assert.doesNotMatch(first,/day-review|day-pair|audio|answer-model|data-day="ai"|data-day="retry"/);
    const last=p.tasks.at(-1);
    run.answers[last.id]=outcome(last,{done:false});
    const second=markup(s);
    assert.match(second,/Разбор двух ситуаций/);
    assert.equal((second.match(/class="day-review"/g)??[]).length,2);
    assert.doesNotMatch(second,/data-day="retry"/);
    assert.equal((second.match(/data-day="next"/g)??[]).length,1);
    assert.deepEqual(backup(s),s);
  }
});
test('Фраза без точки не дублируется. Правка названия не выделяет артикль',()=>{
  const s=base(), t=task('parcel');
  const r=fill(s,'street',5);r.answers.parcel=outcome(t,{done:false});
  assert.doesNotMatch(markup(s),/class="answer-model"/);
  const edit=fill(s,'street',3);edit.answers.bread=outcome(task('bread'),{done:false});
  const html=markup(s);
  assert.match(html,/answer-change">boulangerie/);
  assert.doesNotMatch(html,/answer-change">une/);
});
test('Аудио без текста: нет готового ключа, доступны чтение и честный пропуск',()=>{
  const s=base(), run=fill(s,'street',4);
  const html=markup(s);
  assert.match(html,/data-text="false"/);
  assert.doesNotMatch(html,/Je cherche la boulangerie/);
  assert.match(html,/data-day="read"/);
  assert.match(html,/data-day="skip".*<fieldset[^>]+disabled/s);
  run.read=true;
  assert.match(markup(s),/Je cherche la boulangerie/);
  assert.doesNotMatch(markup(s),/<fieldset[^>]+disabled/);
});
test('Проверяется структура нового прогресса. Копия 0.1 без него остаётся совместимой',()=>{
  const s=base();
  assert.deepEqual(backup(s),s);
  const r=fill(s,'street',5);r.draft='2|4|3';
  assert.deepEqual(backup(s),s);
  for(const corrupt of [
    d=>{d.v=2;},d=>{d.runs.x={answers:{}};},d=>{d.runs.street.answers.bad={};},
    d=>{delete d.runs.street.answers.plaster;},d=>{d.runs.street.draft='2|4|2';},
    d=>{d.runs.street.draft='200';},d=>{d.runs.street.answers.voice.heard=false;},
    d=>{d.runs.street.answers.voice.text='то, чего не было в вариантах';},
    d=>{d.runs.street.answers.voice.done=false;},d=>{d.runs.street.retry=true;}
  ]){
    const bad=structuredClone(s);corrupt(bad.practice.daily);assert.throws(()=>backup(bad),/daily/);
  }
  for(const [k,p] of Object.entries(programs)){
    for(let n=0;n<=p.tasks.length;n++){
      const sample=base();fill(sample,k,n);
      assert.deepEqual(backup(sample),sample,k+' '+n);
    }
  }
});
test('Восстанавливается только незаписанный текст текущего задания и поколения',()=>{
  const data=base(), run=fill(data,'street',6);
  const job={scope:'daily',name:'street',id:'change',generation:4,retry:false,first:'',baseline:'J',value:'Je'};
  const row={generation:4,data};
  assert.equal(recoverDraft(row,{...job,generation:3}),false);
  assert.equal(recoverDraft(row,{...job,id:'ticket'}),false);
  assert.equal(recoverDraft(row,{...job,retry:true}),false);
  assert.equal(recoverDraft(row,job),true);
  assert.equal(run.draft,'Je');
  assert.equal(recoverDraft(row,job),false);
  run.draft='Autre';
  assert.equal(recoverDraft(row,job),false);
  assert.equal(run.draft,'Autre');
  delete run.draft;
  run.answers.change=outcome(task('change'),{done:false});
  assert.equal(recoverDraft(row,job),false);
});
test('Прогулка после отсрочки открывает собственный итог, не скрывая результаты',()=>{
  const s=base();
  s.lesson.delayed={completedAt:stamp};
  fill(s,'street',10);
  const pending=markup(s,later,false,true);
  assert.doesNotMatch(pending,/Прогулка завершена|class="day-total"/);
  fill(s,'street');
  const complete=markup(s,later,false,true);
  assert.match(complete,/Прогулка завершена/);
  assert.match(complete,/Ключи у кассы/);
  assert.match(complete,/Батарея разрядилась/);
  assert.match(complete,/href="#\/day">Начать смену/);
  assert.doesNotMatch(complete,/Первая смена/);
  const notDue=base();fill(notDue,'street');
  assert.doesNotMatch(markup(notDue,later,false,true),/Ключи у кассы|Прогулка завершена/);
});
test('Незавершённое усиление прошлого дня подхватывается на главной и в практике',()=>{
  const s=base();
  s.lesson.delayed={completedAt:stamp};
  for(const name of ['street','desk','deskPlus'])fill(s,name);
  assert.equal(dayPlan(s,later).resume,'day');
  const r=fill(s,'streetPlus',1);r.draft='Je cherche la pharmacie';
  const p=dayPlan(s,later);
  assert.equal(p.resume,'extra');
  assert.equal(p.extra,'streetPlus');
  assert.equal(p.action,'Продолжить практику');
  assert.match(markup(s,later,true),/Je cherche la pharmacie/);
  fill(s,'streetPlus');
  assert.equal(dayPlan(s,later).extra,undefined);
  assert.equal(dayPlan(s,later).resume,'day');
});
