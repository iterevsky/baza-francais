import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {verdict} from '../docs/js/feedback.js';
import {evaluateReply,replyResult,earResult} from '../docs/js/lesson.js';
import {checkRecall,gameVerdict,recallVerdict} from '../docs/js/surfaces.js';

const plain=html=>html.replace(/<[^>]*>/gu,'').replace(/\s+/gu,' ').trim();
const state=html=>html.match(/data-result="([^"]+)"/)?.[1];
const build=(i,answer,ok=false)=>gameVerdict('build',i,{answer,ok});

test('Блиц: после ответа видны решение, собственная реплика, образец и смысл перестановки',()=>{
  const html=build(2,'Je la cherche boulangerie.');
  assert.equal(state(html),'incorrect');
  assert.match(plain(html),/^✕ Не засчитано: порядок слов и артикль Твой ответ Je la cherche boulangerie\. Подходящий вариант Je cherche une boulangerie\./u);
  assert.match(plain(html),/«Я её ищу»/);
  assert.deepEqual([...html.matchAll(/class="answer-change">([^<]+)/g)].map(m=>m[1]),['la','une']);
  assert.match(plain(build(3,'Je la cherche boulangerie.')),/порядок слов Твой ответ/);
  assert.match(plain(build(2,'Je cherche la boulangerie.')),/смысл изменился/);
  assert.match(plain(build(2,'Je cherche la une.')),/два артикля/);
  assert.match(plain(build(2,'Je cherche une boulangerie.',true)),/^✓ Засчитано/);
});

test('Сборка: 8 задач × 120 допустимых перестановок, результат не меняется при повторном показе',()=>{
  function* all(items,picked=[]) {
    if (picked.length===4) {yield picked;return;}
    for (const w of items) yield* all(items.filter(x=>x!==w),[...picked,w]);
  }
  let count=0;
  const tasks=['une pharmacie','la pharmacie','une boulangerie','la boulangerie',
    'une boulangerie','la pharmacie','une pharmacie','la boulangerie'];
  for (const [i,pair] of tasks.entries()){
    const noun=pair.split(' ')[1];
    for (const tokens of all(['Je','cherche','la','une',noun])){
      const answer=tokens.join(' ')+'.';
      const ok=answer==='Je cherche '+pair+'.';
      const result=Object.freeze({answer,ok});
      const html=gameVerdict('build',i,result);
      const meaningOnly=!ok&&/^Je cherche (une|la) (pharmacie|boulangerie)\.$/.test(answer);
      assert.equal(state(html),ok?'correct':meaningOnly?'nuance':'incorrect');
      assert.ok(plain(html).includes('Твой ответ '+answer));
      assert.equal(plain(html).includes('Подходящий вариант Je cherche '+pair+'.'),!ok);
      assert.equal(gameVerdict('build',i,result),html);
      count++;
    }
  }
  assert.equal(count,960);
});

test('Редактор: видны исходник и выбор, меняется именно место, а не артикль',()=>{
  const answer='Заменить une на la';
  const html=gameVerdict('edit',5,{answer,ok:false});
  assert.match(plain(html),/Исходная фраза: Je cherche une pharmacie\./);
  assert.ok(plain(html).includes('Твой ответ '+answer));
  assert.match(html,/class="answer-change">boulangerie</);
  assert.doesNotMatch(html,/class="answer-change">une</);
  assert.match(plain(gameVerdict('edit',2,{ok:false,answer:'Оставить как есть'})),/род существительного/);
  assert.match(plain(gameVerdict('edit',1,{ok:false,answer:'Убрать une'})),/пропущен артикль/);
});

test('Урок: не смешивать совпадение, альтернативу, частичное подтверждение, ошибку и самопроверку',()=>{
  const cases=[
    ['Je cherche une pharmacie.', 'correct', /Засчитано/],
    ['Est-ce qu’il y a une pharmacie par ici ?', 'correct', /Засчитано: другой/],
    ['Une pharmacie, s’il vous plaît.', 'correct', /короткая просьба/],
    ['Où est la pharmacie la plus proche ?', 'nuance', /артикль не проверен/],
    ['Je cherche la pharmacie.', 'nuance', /смысл изменился/],
    ['Je cherche le pharmacie.', 'incorrect', /род/],
    ['Je cherches une pharmacie.', 'incorrect', /форма глагола/],
    ['Je cherche une farmacie.', 'nuance', /написание/],
    ['Je cherche pharmacie.', 'incorrect', /пропущен артикль/],
    ['Je cherche une boulangerie.', 'incorrect', /другое место/],
    ['Je ne cherche pas une pharmacie.', 'self', /без оценки/]
  ];
  for(const [answer,tone,re] of cases) {
    const x=replyResult(evaluateReply(answer,'talk'));
    assert.equal(x.state,tone,answer);
    assert.match(x.title,re);
  }
  const correct=evaluateReply('Je cherche une pharmacie.','talk');
  const helped=replyResult({...correct,help:true},1,true);
  assert.equal(helped.state,'nuance');
  assert.equal(helped.title,'Верно');
  assert.equal(helped.qualifier,'с подсказкой');
  assert.match(helped.note,/не самостоятельный зачёт/);
  assert.doesNotMatch(replyResult({...correct,help:true},2).title,/Засчитано/);
  assert.match(replyResult({...correct,help:true},2).qualifier,/повторная/);
  assert.equal(replyResult({kind:'skip'}).state,'skip');
});

test('Урок: точная ошибка «Je la cherche + название» распознаётся без изменения зачёта',()=>{
  const cases=[
    ['Je la cherche boulangerie.','practice','Не засчитано: порядок слов'],
    ['Je la cherche boulangerie.','talk','Не засчитано: порядок слов'],
    ['Je la cherche pharmacie.','talk','Не засчитано: порядок слов и артикль'],
    ['Je une cherche pharmacie.','tomorrow','Не засчитано: порядок слов и артикль'],
    ['Je une cherche librairie.','transferA','Не засчитано: порядок слов и артикль'],
    ['Je une cherche librairie.','transferB','Не засчитано: порядок слов']
  ];
  for (const [text,id,title] of cases) {
    const grade=evaluateReply(text,id);
    assert.equal(grade.kind,'unknown');
    assert.equal(grade.goal,null);
    const view=replyResult({...grade,text},1,false,id);
    assert.equal(view.state,'incorrect');
    assert.equal(view.title,title);
    assert.doesNotMatch(view.note,/Je cherche (la|une)/u);
  }
  for (const text of ['Je la cherche.','Je la cherche près de la pharmacie.','Je la cherche, la boulangerie.','Je la cherche gare.']) {
    const view=replyResult({...evaluateReply(text,'practice'),text},1,false,'practice');
    assert.equal(view.state,'self',text);
    assert.doesNotMatch(view.note,/Она может подойти/);
  }
});

test('Ответ без полного прослушивания отличается от аудирования и от пропуска',()=>{
  for (const goal of [false,true]){
    const x=earResult({kind:'heard',source:'unverified',goal,help:true});
    assert.notEqual(x.state,'correct');
    assert.match(x.qualifier,/без полного/);
    assert.equal(x.title,goal?'Ответ совпал':'Ответ не совпал');
  }
  assert.equal(earResult({kind:'skip',source:'audio'}).state,'skip');
  assert.equal(earResult({kind:'heard',source:'audio',goal:true}).state,'correct');
  assert.match(earResult({kind:'heard',source:'transcript',goal:true,help:true}).qualifier,/расшифровкой/);
});

test('Повторение: промежуточная подсказка без образца, опора, ошибка и неизвестный ответ',()=>{
  const q={id:'bakery',round:0};
  const render=(answer,firstHint=false)=>recallVerdict(q,{...checkRecall(q,answer),answer},{firstHint});
  const first=render('une boulangerie',true);
  assert.equal(state(first),'nuance');
  assert.doesNotMatch(plain(first),/la boulangerie|Подходящий вариант/);
  assert.match(plain(first),/словарная форма/);
  const second=render('le boulangerie');
  assert.equal(state(second),'incorrect');
  assert.match(plain(second),/Подходящий вариант la boulangerie/);
  assert.doesNotMatch(plain(second),/Проверь ещё раз/);
  assert.equal(state(render('une boulangerie près de la gare')),'self');
  assert.equal(state(render('Je cherche')),'self');
  assert.match(plain(render('Je cherche')),/Другое выражение.*«Я ищу…»/);
  assert.equal(state(recallVerdict(q,{kind:'shown'})),'self');
  assert.equal(state(recallVerdict(q,{ok:true,independent:false,answer:'la boulangerie'})),'nuance');
  assert.equal(state(recallVerdict(q,{ok:true,independent:true,answer:'la boulangerie'})),'correct');
});

test('Свободный текст и данные из старой копии экранируются даже внутри выделения',()=>{
  const payload='<b id="test">la & une</b>';
  const html=verdict({state:'self',title:'Самопроверка',answer:payload,marks:['la','une']});
  assert.match(html,/&lt;b id=&quot;test&quot;&gt;/);
  assert.doesNotMatch(html,/<b id="test">/);
  assert.match(html,/aria-hidden="true">\?/);
  assert.doesNotMatch(gameVerdict('edit',5,{answer:payload,ok:false}),/<b id="test">/);
});

test('Контраст статусов, подписей и акцентов на обоих фонах не ниже 4,5:1',async()=>{
  const css=await readFile(new URL('../docs/css/base.css',import.meta.url),'utf8');
  const extra=await readFile(new URL('../docs/css/feedback.css',import.meta.url),'utf8');
  assert.match(extra,/color-mix\(in srgb, var\(--tone\) 5%, var\(--paper\)\)/);
  const lum=rgb=>rgb.reduce((s,c,k)=>s+[.2126,.7152,.0722][k]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
  const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  for(const theme of [':root {',':root[data-theme="dark"] {']){
    const section=css.slice(css.indexOf(theme)).split('}')[0];
    const color=key=>section.match(new RegExp('--'+key+': #([a-f0-9]{6})'))[1].match(/../g).map(x=>parseInt(x,16)/255);
    for(const tone of ['success','danger','warning','muted']){
      const mix=color('paper').map((v,i)=>v*.95+color(tone)[i]*.05);
      for(const bg of [mix,color('paper'),color('surface')])
        for(const ink of [tone,'muted','ink','accent'])
          assert.ok(ratio(color(ink),bg)>=4.5,theme+' '+ink);
    }
  }
});
