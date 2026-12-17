import test from 'node:test';
import assert from 'node:assert/strict';
import {bookPages} from '../docs/js/book-content.js';
import {audioCatalog} from '../docs/js/content.js';
import {
  bookIndex, bookURL, markPage, bookMarkup, bookStep, bookReport, right, shuffledTiles, validBook
} from '../docs/js/book.js';
import {openStore, readBackup} from '../docs/js/state.js';

const tasks = bookPages.flatMap((p,index) => p.blocks.flatMap((b,i) =>
  ['choice','order'].includes(b.type) ? [{b,index,key:p.id + ':' + i}] : []));
const choice = tasks.find(t=>t.b.type==='choice' && !t.b.audio);
const order = tasks.find(t=>t.b.type==='order');
const ear = tasks.find(t=>t.b.type==='choice' && t.b.audio);
const answer = b => b.type === 'choice' ? [b.correct] : b.parts.map((_,i)=>i);
const mistake = b => b.type === 'choice' ? [(b.correct+1)%b.options.length] : [...answer(b)].reverse();
const pick = (b,a,ids)=>ids.reduce((state,id)=>bookStep(b,state,'pick',id),a);
const fresh = () => ({practice:{}});
function state(t,a) {
  const data=fresh();
  markPage(data,t.index);
  data.practice.book.answers[t.key]=a;
  return data;
}

test('Первое открытие учит, не проверяет. Сквозная навигация не зависит от решения',()=>{
  const data=fresh(), first=bookMarkup(0,data);
  assert.equal(bookIndex('#/',data),0);
  assert.match(first,/class="book-fr"/);
  assert.match(first,/class="book-ru"/);
  assert.match(first,/data-book-play/);
  assert.doesNotMatch(first,/data-book-task|data-tile/);
  assert.equal(new Set(bookPages.map(p=>p.id)).size,bookPages.length);
  for(let i=0;i<bookPages.length;i++){
    const html=bookMarkup(i,data);
    assert.doesNotMatch(html,/<(?:input|textarea)\b|contenteditable|data-result=/);
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    assert.equal(bookIndex(bookURL(i),data),i);
    assert.equal(html.includes('rel="prev"'),i>0);
    assert.equal(html.includes('rel="next"'),i+1<bookPages.length);
    if(i)assert.ok(html.includes('href="'+bookURL(i-1)+'"'));
    if(i+1<bookPages.length)assert.ok(html.includes('href="'+bookURL(i+1)+'"'));
    markPage(data,i);
    assert.equal(bookIndex('#/',data),i);
    assert.equal(bookIndex('#/book/unknown',data),i);
    assert.equal(bookIndex('#/contents',data),i);
  }
  assert.deepEqual(bookReport(data),{total:tasks.length,first:0,helped:0,remaining:tasks.length,next:tasks[0].index});
});

test('Все упражнения: первая ошибка, повтор без сброса истории, полный ответ и проверка статуса',()=>{
  for(const t of tasks){
    const {b,index,key}=t;
    const isAudio=b.type==='choice' && b.audio;
    const initial=isAudio?bookStep(b,null,'heard'):null;
    const wrong=pick(b,initial,mistake(b));
    const before=bookMarkup(index,fresh());
    assert.doesNotMatch(before,/Подходящий вариант|class="verdict-title"/,key);
    assert.equal(wrong.tries,1,key);
    assert.equal(right(b,wrong.last.ids),false,key);
    assert.equal(validBook(state(t,wrong).practice.book),true,key);
    const html=bookMarkup(index,state(t,wrong));
    assert.ok(html.includes('data-result="'+(b.nuance?'nuance':'incorrect')+'"'),key);
    assert.match(html,/Твой ответ/,key);
    assert.match(html,/Подходящий вариант/,key);
    if(b.frame)assert.ok(html.replace(/<[^>]+>/g,'').includes(b.frame.replace('___',b.options[b.correct])),key);
    const again=bookStep(b,wrong,'retry');
    assert.deepEqual(again.first,wrong.first,key);
    const ok=pick(b,again,answer(b));
    assert.equal(ok.tries,2,key);
    assert.equal(right(b,ok.last.ids),true,key);
    assert.equal(validBook(state(t,ok).practice.book),true,key);
    const result=bookMarkup(index,state(t,ok));
    assert.match(result,/data-result="correct"/,key);
    assert.match(result,/Теперь верно/,key);
    assert.equal(bookReport(state(t,ok)).helped,1,key);
    assert.equal(bookReport(state(t,ok)).first,0,key);
    assert.deepEqual(pick(b,ok,mistake(b)),ok,key);
    assert.deepEqual(wrong.last.ids,mistake(b),key);
  }
});

test('Нельзя выбрать одну плитку дважды; сборка обратима, порядок не показывает ключ',()=>{
  for(const {b,key,index} of tasks.filter(t=>t.b.type==='order')){
    const initial=bookMarkup(index,fresh());
    assert.doesNotMatch(initial,/data-book-play/);
    const tiles=shuffledTiles(b.parts,key);
    assert.equal(right(b,tiles),false);
    assert.deepEqual([...tiles].sort((a,b)=>a-b),answer(b));
    assert.deepEqual(tiles,shuffledTiles(b.parts,key));
    let a=bookStep(b,null,'pick',0);
    assert.deepEqual(a.draft,[0]);
    assert.equal(a.tries,0);
    for(const n of [-1,0,0.5,b.parts.length,undefined,'1'])assert.deepEqual(bookStep(b,a,'pick',n),a);
    a=bookStep(b,a,'undo');
    assert.deepEqual(a.draft,[]);
    const final=pick(b,a,answer(b));
    assert.equal(final.tries,1);
    assert.equal(right(b,final.last.ids),true);
    if(b.audio)assert.match(bookMarkup(index,state({b,key,index},final)),/data-book-play/);
  }
  const repeated={type:'order',parts:['un','et','un']};
  assert.ok(right(repeated,[2,1,0]));
  assert.ok(!right(repeated,[0,1,0]));
});

test('Текст записи остаётся опорой даже после закрытия. Нельзя засчитать слух по одному нажатию',()=>{
  for(const t of tasks.filter(t=>t.b.type==='choice'&&t.b.audio)){
    const {b,key}=t;
    assert.ok(audioCatalog[b.audio],key);
    assert.equal(pick(b,null,answer(b)).tries,0);
    const clean=pick(b,bookStep(b,null,'heard'),answer(b));
    assert.equal(bookReport(state(t,clean)).first,1);
    const laterRead=bookStep(b,clean,'read');
    assert.equal(bookReport(state(t,laterRead)).first,1);
    assert.equal(laterRead.first.read,false);
    for(const actions of [['heard','read'],['read','heard'],['read']]){
      const events=actions.reduce((a,action)=>bookStep(b,a,action),null);
      const assisted=pick(b,events,answer(b));
      assert.equal(assisted.last.read,true);
      assert.equal(bookReport(state(t,assisted)).helped,1);
      assert.equal(bookReport(state(t,assisted)).first,0);
      assert.match(bookMarkup(t.index,state(t,assisted)),/Верно с опорой на текст/);
      const retry=pick(b,bookStep(b,assisted,'retry'),answer(b));
      assert.equal(retry.last.read,true);
      assert.ok(validBook(state(t,retry).practice.book));
    }
  }
});

test('Копии 0.1.x и 0.2.x дополняются книгой, первая попытка и черновик сборки сохраняются',async()=>{
  for(const daily of [false,true]){
    const old=await openStore({indexedDB:null});
    await old.update(s=>{
      s.settings.theme='dark';
      s.lesson={step:2,drafts:{probe:'une phar'}};
      s.time={'2026-12-14':{lesson:32677,blitz:9320}};
      s.practice.cards={p:{level:1}};
      if(daily)s.practice.daily={v:1,runs:{street:{answers:{plaster:{
        kind:'pick',text:audioCatalog.seekAny.fr,done:true,heard:false,read:false,aid:false,retry:false
      }}}}};
    });
    const previous=old.exportData();
    const next=await openStore({indexedDB:null});
    await next.importData(previous);
    await next.update(s=>{
      markPage(s,order.index);
      const a=s.practice.book.answers;
      a[order.key]=bookStep(order.b,null,'pick',0);
      a[choice.key]=pick(choice.b,null,mistake(choice.b));
      a[ear.key]=pick(ear.b,bookStep(ear.b,null,'read'),answer(ear.b));
    });
    const file=next.exportData();
    const saved=readBackup(JSON.stringify(file));
    assert.deepEqual(saved,next.state());
    assert.equal(bookIndex('#/',saved),order.index);
    assert.deepEqual(saved.practice.book.answers[order.key].draft,[0]);
    assert.deepEqual(saved.practice.book.answers[choice.key].first.ids,mistake(choice.b));
    assert.ok(saved.practice.book.answers[ear.key].first.read);
    delete saved.practice.book;
    assert.deepEqual(saved,previous.data);
    await old.close();await next.close();
  }
});

test('Поддельная закладка, чужое упражнение, ложное аудирование или произвольная оценка не затирают данные',async()=>{
  const store=await openStore({indexedDB:null});
  await store.update(s=>{
    markPage(s,ear.index);
    const a=s.practice.book.answers;
    a[ear.key]=pick(ear.b,bookStep(ear.b,null,'heard'),answer(ear.b));
    a[order.key]=bookStep(order.b,null,'pick',0);
    a[choice.key]=pick(choice.b,null,answer(choice.b));
  });
  const good=store.exportData();
  for(const corrupt of [
    b=>b.page='not-a-page',
    b=>b.v=2,
    b=>b.answers['bad:1']={},
    b=>b.answers[ear.key].heard=false,
    b=>b.answers[ear.key].score=100,
    b=>b.answers[ear.key].first.read=true,
    b=>b.answers[order.key].draft=[0,0],
    b=>b.answers[choice.key].tries=0,
    b=>b.answers[choice.key].last.ids=[99],
    b=>b.answers[choice.key].read=true
  ]){
    const bad=JSON.parse(JSON.stringify(good));
    corrupt(bad.data.practice.book);
    await assert.rejects(store.importData(bad),/book/);
    assert.deepEqual(store.state(),good.data);
  }
  await store.close();
});
