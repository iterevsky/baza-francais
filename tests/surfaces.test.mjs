import test from 'node:test';
import assert from 'node:assert/strict';
import {vocab, audioCatalog, practiceAudio} from '../docs/js/content.js';
import {checkRecall, gameSession, makeReview, nextRecall, recallTask, reviewCount} from '../docs/js/surfaces.js';

function day(offset=0) {
  const d=new Date();
  d.setDate(d.getDate()+offset);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}

test('Повторение: проверяются полные ответы, а не совпавшее слово',()=>{
  const form={id:'pharmacy',round:0}, use={id:'pharmacy',round:1};
  assert.equal(checkRecall(form,' La   pharmacie. ').kind,'exact');
  assert.equal(checkRecall(form,'pharmacie').kind,'form');
  assert.equal(checkRecall(form,'Je ne cherche pas la pharmacie').kind,'unknown');
  assert.equal(checkRecall(form,'la pharmacíe').kind,'unknown');
  assert.equal(checkRecall(use,'Je cherche la pharmacie.').kind,'meaning');
  assert.equal(checkRecall(use,'Je cherche une pharmacie.').kind,'exact');
  assert.equal(checkRecall(use,'Où trouver une pharmacie ?').kind,'unknown');
  assert.equal(checkRecall({id:'please',round:0},"s ' il vous plaît.").kind,'exact');
  assert.equal(checkRecall({id:'please',round:0},'S’il vous plait').kind,'exact');
  assert.equal(checkRecall({id:'which',round:0},'Laquelle ?').kind,'exact');
});

test('Словарь и повторение не показывают ключи контрольных и отложенных заданий',()=>{
  for (const word of vocab) {
    assert.ok(audioCatalog[word.audio] && !audioCatalog[word.audio].hidden);
    for (let round=0;round<8;round++) {
      const q={id:word.id,round};
      const t=recallTask(q);
      assert.equal(checkRecall(q,t.target).kind,'exact');
      assert.ok(audioCatalog[t.audio] && !audioCatalog[t.audio].hidden);
      assert.doesNotMatch(t.target,/cherche (la|une) librairie/i);
    }
  }
  assert.ok(practiceAudio.every(id=>audioCatalog[id]&&!audioCatalog[id].hidden));
});

test('План повторения: новые, подошедшие и будущие слова не смешиваются',()=>{
  const cards=Object.fromEntries(vocab.map(w=>[w.id,{due:day(3),rounds:4}]));
  cards.look.due=day(-4);
  cards.pharmacy.due=day();
  delete cards.which;
  assert.equal(reviewCount({practice:{cards}}),2);
  assert.deepEqual(makeReview({cards}).list.map(item=>item.id),['look','pharmacy','which']);
  assert.equal(makeReview({}).list.length,vocab.length);
});

test('Повтор сегодня или после показа ключа не увеличивает интервал',()=>{
  const card={};
  nextRecall(card,true);
  assert.equal(card.level,1);
  assert.equal(card.due,day(1));
  nextRecall(card,true);
  assert.equal(card.level,1);
  card.last=day(-1);card.due=day();
  nextRecall(card,true);
  assert.equal(card.level,2);
  assert.equal(card.due,day(3));
  nextRecall(card,false);
  nextRecall(card,true);
  assert.equal(card.level,0);
  assert.equal(card.due,day(1));
});

test('В каждом режиме БЛИЦ пять разных ходов, ни одной контрольной реплики',()=>{
  for (let run=0;run<32;run++) {
    for (const mode of ['build','edit']) {
      const {list,index,history}=gameSession(mode);
      assert.equal(index,0);
      assert.equal(history.length,0);
      assert.equal(list.length,5);
      assert.equal(new Set(list.map(item=>item.i)).size,5);
      for (const item of list) {
        if (mode==='edit') assert.deepEqual([...item.order].sort(),[0,1,2]);
        else {
          assert.equal(item.order.length,5);
          for (const word of ['Je','cherche','une','la']) assert.ok(item.order.includes(word));
          assert.ok(item.order.includes('pharmacie') || item.order.includes('boulangerie'));
        }
      }
    }
  }
});
