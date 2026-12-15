// node --test tests/lesson.test.mjs
// Это проверка локального ключа, не доказательство эффективности урока.
import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {evaluateReply,normaliseTurn} from '../docs/js/lesson.js';
import {audioCatalog,practiceAudio,scenes,nouns,vocab,minutes} from '../docs/js/content.js';

const cases = {
  talk:[
    ['je cherche une pharmacie','model'],
    ['  Bonjour, Je   cherche   une pharmacie, S’IL VOUS PLAÎT !  ','model'],
    ['Pardon ! Je cherche une pharmacie.','model'],
    ['Où est la pharmacie ?','meaning'],
    ['Ou est la pharmacie ?','spelling'],
    ['Où est la pharmacie la plus proche ?','nearest'],
    ['Où se trouve la pharmacie la plus proche ?','nearest'],
    ['Y a-t-il une pharmacie près d’ici ?','alternative'],
    ['Est-ce qu’il y a une pharmacie dans le coin ?','alternative'],
    ['J’ai besoin d’une pharmacie.','alternative'],
    ['Je cherche la pharmacie.','meaning'],
    ['Je ne cherche pas une pharmacie.','unknown'],
    ['Je cherche une pharmacie et une librairie.','unknown'],
    ['Je cherche une pharmacie sans vouloir y aller.','unknown'],
    ['anticonstitutionnellement','unknown'],
    ['On parle de la phrase « Je cherche une pharmacie ».','unknown'],
    ['','empty'],
    ['Je cherche un pharmacie.','gender'],
    ['Je cherche le pharmacie.','gender'],
    ['Je cherche pharmacie.','missing'],
    ['Je cherche une farmacie.','spelling'],
    ['Je veut une pharmacie.','unknown'],
    ['Je veux une pharmacie.','register'],
    ['Je cherche une boulangerie.','place'],
    ['Je cherches une pharmacie.','agreement'],
    ['Je cherche cette pharmacie.','unknown'],
    ["Une pharmacie, s'il vous plaît",'short']
  ],
  practice:[
    ['Je cherche cette boulangerie.','pointing'],
    ['Où est la boulangerie ?','alternative'],
    ['Je cherche la boulangerie que tu m’as montrée.','model'],
    ['Je cherche une boulangerie.','meaning'],
    ["Bonjour madame, je cherche la boulangerie s'il vous plait",'model']
  ],
  transferA:[
    ['Je cherche cette librairie.','pointing'],
    ['Je cherche la libraire.','person'],
    ['Où est cette librairie ?','pointing'],
    ['Je cherche la librairie sur la photo.','model'],
    ['Je cherche la librairie.','model'],
    ['Je cherche une librairie.','meaning']
  ],
  transferB:[
    ['Je cherche la librairie la plus proche.','nearest'],
    ['Je cherche une librairie.','model'],
    ['Il y a une librairie dans le quartier ?','alternative'],
    ['Je ne cherche aucune librairie.','unknown'],
    ['Je cherche une librairie ou pas !','unknown']
  ],
  tomorrow:[
    ['Je cherche la pharmacie.','model'],
    ['Où est la pharmacie ?','alternative'],
    ['Je cherche une pharmacie.','meaning']
  ]
};
for (const [key,tests] of Object.entries(cases)) {
  test(`${scenes[key].title}: число проверенных реплик — ${tests.length}`,()=>{
    for(const [text,kind] of tests) {
      const a=evaluateReply(text,key);
      assert.equal(a.kind,kind,text);
      if (['unknown','empty'].includes(kind)) {
        assert.deepEqual([a.goal,a.article,a.frame],[null,null,null],text);
      } else if(['nearest','pointing'].includes(kind)) {
        assert.equal(a.goal,true,text);
        assert.equal(a.article,null,text);
      } else if(kind==='model') {
        assert.deepEqual([a.goal,a.article,a.frame],[true,true,true],text);
      } else if(kind==='meaning') {
        assert.equal(a.goal,false,text);
        assert.equal(a.article,false,text);
      } else if(kind==='alternative' || kind==='short') {
        assert.deepEqual([a.goal,a.article,a.frame],[true,true,false],text);
      } else {
        assert.notEqual(a.goal,true,text);
      }
    }
  });
}
test('Цель, общие ориентиры и новая роль: контрольные сцены не дублируют тренировочные',()=>{
  assert.equal(minutes.reduce((sum,x)=>sum+x,0),20);
  const all=Object.values(scenes);
  assert.equal(new Set(all.map(s=>s.family)).size,all.length);
  assert.equal(scenes.transferA.noun,scenes.transferB.noun);
  assert.notEqual(scenes.transferA.intent,scenes.transferB.intent);
  for(const s of all) {
    const key=nouns[s.noun][s.intent];
    const sample=audioCatalog[key];
    assert.equal(evaluateReply(sample.fr,s).kind,'model');
    if(s.role==='transfer') {
      assert.equal(sample.hidden,true);
      assert.ok(!practiceAudio.includes(key));
      for(const v of vocab) assert.notEqual(normaliseTurn(v.example),normaliseTurn(sample.fr));
    }
  }
  assert.ok(audioCatalog.dayAfter.hidden && !practiceAudio.includes('dayAfter'));
  assert.notEqual(normaliseTurn('Où est la pharmacie ?'),normaliseTurn('Ou est la pharmacie ?'));
});
