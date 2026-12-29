// Методическая регрессия: до каждого вопроса есть конкретный образец с переводом.
// Эти проверки не могут установить, понял ли образец живой читатель.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bookPages as pages} from '../docs/js/book-content.js';
import {audioCatalog} from '../docs/js/content.js';
import {bookMarkup} from '../docs/js/book.js';

const task = b => b.type === 'choice' || b.type === 'order';
const examples = block => block.type === 'phrase' ? [block] :
  block.type === 'compare' ? block.items : [];
const options = b => (b.options ?? []).map(o => typeof o === 'string' ? o : o.text);
const words = v => String(v || '').normalize('NFC').replace(/[\u2018\u2019\u02bc]/gu,"'")
  .toLocaleLowerCase('fr').match(/\p{Script=Latin}+(?:['-]\p{Script=Latin}+)*/gu) ?? [];
const forms = v => words(v).join(' ');
const tasks = pages.flatMap((p,i)=>p.blocks.filter(task).map(b=>({p,i,b})));

// В зачёт идёт только показанное ДО упражнения, не другой вопрос, не его
// варианты ответа, не пояснение, которое открывается после первой ошибки.
function inspectOrder(sequence) {
  const seen = new Set(), heard = new Set(), models = new Set();
  for (const p of sequence) {
    for (const b of p.blocks) {
      for (const ex of examples(b)) {
        assert.ok(ex.audio && ex.fr && /[а-яё]/iu.test(ex.ru), p.id+': у образца нет звука или перевода');
        assert.equal(ex.fr,audioCatalog[ex.audio]?.fr,p.id+': подпись расходится с каталогом');
        heard.add(ex.audio);
        models.add(forms(ex.fr));
        words(ex.fr).forEach(w=>seen.add(w));
      }
      if (!task(b)) continue;
      let target = [p.title,p.lead,b.question,b.frame,...options(b),...(b.parts??[])];
      if (b.audio) {
        assert.ok(heard.has(b.audio),p.id+': запись до знакомства с ней: '+b.audio);
        target.push(audioCatalog[b.audio].fr);
      }
      for (const w of target.flatMap(words)) {
        assert.ok(seen.has(w),p.id+': слово до примера: '+w);
      }
      if (b.type==='order') {
        const phrase = forms(b.parts.join(' '));
        assert.ok(models.has(phrase),p.id+': собирать нужно уже показанный образец');
        assert.equal(phrase,forms(audioCatalog[b.audio].fr),p.id+': запись не соответствует сборке');
      }
    }
  }
}

test('Первый разворот учит без вопроса; первая попытка на русском и без набора текста',()=>{
  const intro=pages[0], html=bookMarkup(0,{});
  assert.ok(!intro.blocks.some(task));
  assert.match(html,/Je cherche une pharmacie\./);
  assert.match(html,/Я ищу аптеку\./);
  assert.match(html,/data-book-play/);
  assert.equal((html.match(/data-book-play/g)??[]).length,1,'Не дублировать плеер на первом развороте');
  assert.doesNotMatch(html,/data-book-task|<textarea\b|<input\b|contenteditable/i);
  const {b}=tasks[0];
  assert.equal(b.type,'choice');
  assert.ok(options(b).every(x=>/[а-яё]/iu.test(x)&&!words(x).length));
  for(const [i,p] of pages.entries()) {
    const visible=bookMarkup(i,{});
    assert.doesNotMatch(visible,/<textarea\b|<input\b|contenteditable/i,p.id);
    assert.ok(p.blocks.every(b=>['text','phrase','compare','choice','order'].includes(b.type)),p.id);
  }
});

test('Вопрос, пропуск, варианты и каждое аудио уже обеспечены видимым образцом',()=>{
  inspectOrder(pages);
  // Реально срабатывает и на скрытом за другой задачей новом слове, и на
  // вынесении неразобранной записи вперёд. Не ломается от русской пунктуации.
  assert.deepEqual(words("«Пока не знаю» · S’il vous plaît !"),["s'il","vous","plaît"]);
  const copy=structuredClone(pages);
  copy.find(p=>p.id==='bread-fill').blocks[0].options.push('épicerie');
  assert.throws(()=>inspectOrder(copy),/слово до примера: épicerie/);
  const ear=pages.find(p=>p.id==='bread-ear');
  assert.throws(()=>inspectOrder([pages[0],ear]),/запись до знакомства с ней: bakeryAny/);
});

test('Ключи подстановки дают именно нужную просьбу, а не только допустимый индекс',()=>{
  // Независимые эталоны по смыслу сцен. Смена порядка вариантов не ломает тест.
  const expected={
    'bread-fill':'bakeryAny','map-meeting':'seekKnown','article-bread':'bakeryKnown',
    'thanks-fill':'yes','shop-known':'shopKnown'
  };
  const filling=tasks.filter(({b})=>b.frame);
  assert.equal(filling.length,Object.keys(expected).length);
  for(const {p,b} of filling) {
    assert.equal(b.frame.split('___').length,2,p.id);
    const sentence=b.frame.replace('___',options(b)[b.correct]);
    assert.equal(sentence,audioCatalog[expected[p.id]].fr,p.id);
  }
  const goals={
    'map-change':'seekAny','please-choose':'please','desk-listen':'which',
    'point-choose':'point','shop-any':'shopAny'
  };
  for(const [id,clip] of Object.entries(goals)) {
    const {b}=tasks.find(({p})=>p.id===id);
    assert.equal(options(b)[b.correct],audioCatalog[clip].fr,id);
  }
});

test('У каждого задания есть видимый источник опоры в текущей таблице книги',async()=>{
  const document=await readFile(new URL('../notes/BOOK-METHOD.md',import.meta.url),'utf8');
  const rows=document.split(/\r?\n/).filter(line=>/^\| \d+ · /.test(line));
  assert.equal(rows.length,tasks.length);
  const ids=new Set();
  for (const {p,i,b} of tasks) {
    assert.ok(!ids.has(p.id),p.id+': два задания на одном развороте');
    ids.add(p.id);
    const row=rows.find(line=>line.startsWith('| '+(i+1)+' · '+String.fromCharCode(96)+p.id+String.fromCharCode(96)+' | '));
    assert.ok(row,p.id+': обновить номер и источник в BOOK-METHOD.md');
    assert.ok(row.split('|')[2].trim().length>4,p.id);
    assert.ok(b.why && b.wrong,p.id+': не объяснён ответ');
  }
});
