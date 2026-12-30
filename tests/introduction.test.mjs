import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const read = path => readFileSync(new URL('../docs/'+path,import.meta.url))
const text = path => read(path).toString('utf8')
const state = {step:0}
const {rendered,cleanIntro}=runInNewContext(['aims.js','lesson.js','introduction.js'].map(text).join('\n;')+'\n;({rendered:firstSteps,cleanIntro})',{
 save:()=>{},
 state,chap:()=>({no:'II'}),unit:()=>7,title:{35:'Губы и язык'},starts:{7:35,8:40},tasks:[],esc:s=>s,dueList:()=>[],
 aud:t=>'<button>'+t+'</button>',nextBtn:n=>'<button>стр. '+n+'</button>',
 bookTools:()=>'',progressBook:()=>'',audioInfo:''
})

test('Обложка сохраняет цели, методику и путь к алфавиту при повторном входе',()=>{
 for (const n of [0,35]){
  state.step=n
  const html=rendered.home()
  for (const s of ['Французский','B1','Как мы учимся','Введение в язык','Алфавит со звуком','Первое занятие','Bonjour, je m’appelle Mila.']) assert.ok(html.includes(s),s)
  assert.equal(html.includes('Продолжить · с. 35'),n===35)
  assert.ok(!html.includes('undefined'))
 }
})
test('Введение не меняет закладку, у каждого раздела есть практика и следующий шаг',()=>{
 state.step=35
 state.intro=cleanIntro()
 assert.equal(JSON.parse(text('release.json')).introduction.sections,8)
 for (let i=1;i<=8;i++){
  const html=rendered.visit(i)
  assert.ok(html.includes('00.'+i+' из 8'))
  assert.equal(state.intro.position,i)
  assert.equal(state.intro.visited[i],true)
  assert.ok(rendered.contents().includes("go('pre"+i+"')"))
  assert.ok(rendered.home().includes('Вернуться к введению · 00.'+i))
  const action=html.slice(html.indexOf('<nav aria-label="Страницы введения"'))
  assert.ok(html.includes('data-probe="'+(i-1)+'"'))
  assert.match(html,/<h1>[^<]+<\/h1>/)
  assert.ok(action.includes(i===8?'стр. 1':"go('pre"+(i+1)+"')"))
  assert.equal(state.step,35)
  assert.ok(!html.includes('undefined'))
 }
 assert.match(rendered.contents(),/Введение в язык/)
})
test('00.2–00.4 требуют закончить запись или явно выбрать опору',()=>{
 state.intro=cleanIntro()
 for(const n of [2,3,4]){
  const html=rendered.page(n)
  const probe=html.slice(html.indexOf('<section class="pro-test"')).split('</section>')[0]
  assert.match(probe,/data-study-blind/)
  assert.match(probe,/С текстом/)
  assert.equal((probe.match(/ disabled>/g)||[]).length,2)
  assert.doesNotMatch(probe,/pro-transcript/)
  assert.doesNotMatch(probe,/Вы узнали ключевое слово/)
  state.intro.read[n]=true
  const supported=rendered.page(n)
  assert.match(supported,/pro-transcript/)
  assert.match(supported,/С опорой на текст/)
  assert.ok(!state.intro.heard[n])
 }
})

test('Импорт введения отклоняет мнимое слушание и сохраняет исходную попытку после исправления',()=>{
 const incoming=cleanIntro()
 incoming.answers[2]={first:1,last:0,firstMode:'audio',lastMode:'audio'}
 assert.throws(()=>cleanIntro(incoming),/введения/)
 incoming.heard[2]=true
 state.intro=cleanIntro(incoming)
 assert.match(rendered.page(2),/Первая попытка · после записи · ошибка/)
 assert.match(rendered.page(2),/data-ok="true"/)
 incoming.answers[2].firstMode='text'
 incoming.read[2]=true
 assert.throws(()=>cleanIntro(incoming),/введения/)
 state.intro=cleanIntro()
})

test('00.6–00.8 связывают итоговую работу, самопроверку и возврат к данным',()=>{
 const article=n=>rendered.page(n).split('class="pro-nav"')[1].split('</details>').slice(1).join()
 assert.match(article(6),/Лион|вокзал/)
 assert.match(article(7),/проверьте|проверьтесь|исправ|проверить/i)
 assert.match(article(8),/Скачать копию/)
 assert.match(article(8),/Сбросить прогресс/)
 assert.match(rendered.home(),/Сбросить прогресс/)
})

test('Сцены Базыча и Базье доступны на обложке и только на двух страницах главы I',()=>{
 state.step=35
 const files=new Map([[0,'campagne'],[5,'ami'],[13,'lit']])
 for(let n=0;n<=23;n++){
  const html=n===0?rendered.home():rendered.illustration(n)
  if(!files.has(n)){assert.equal(html,'');continue}
  assert.ok(html.includes('media/'+files.get(n)+'.webp'))
  assert.ok(html.includes('firstSteps.openArt('+n+')'))
  assert.ok(html.includes('Базье') && html.includes('Базыч'))
  assert.ok(!html.includes('paris.webp'))
  assert.equal(state.step,35)
 }
 assert.match(rendered.home(),/План кампании/)
 assert.match(rendered.illustration(5),/император/)
 assert.match(rendered.illustration(13),/слух у тебя отличный/)
})

test('FR2-01 · каждый вариант введения имеет язык своей реплики, в 00.6 обе кнопки русские',()=>{
  const docLang=text('index.html').match(/<html lang="([^"]+)"/)?.[1]
  assert.equal(docLang,'ru')
  const expectedFrench=['Bonjour, Nora !','Je m’appelle Nora.','Mila lit un livre.','Mila lit le livre.']
  const actualFrench=[]
  for(let i=1;i<=8;i++){
    const block=rendered.page(i).split('<div class="pro-answers">')[1].split('</div>')[0]
    const buttons=[...block.matchAll(/<button\b([^>]*)>([^<]+)<\/button>/g)]
    assert.equal(buttons.length,2,'00.'+i)
    for(const [,attrs,label] of buttons){
      const explicit=attrs.match(/\blang="([^"]*)"/)?.[1]
      const lang=explicit??docLang
      assert.equal(lang,expectedFrench.includes(label)?'fr':'ru',label)
      if(i===6)assert.equal(explicit,'ru',label)
      if(lang==='fr')actualFrench.push(label)
    }
  }
  assert.deepEqual(actualFrench,expectedFrench)
})

test('Введение · после исправления видны исходная ошибка и последний ответ на языке примера',()=>{
 const d=cleanIntro()
 d.answers[1]={first:0,last:1,firstMode:'choice',lastMode:'choice'}
 state.intro=cleanIntro(d)
 const html=rendered.page(1)
 assert.match(html,/Первая попытка · ошибка .*Bonjour, Nora !.*Последний ответ — «<span lang="fr">Je m’appelle Nora[.]<.span>»/)
 assert.doesNotMatch(html,/Последний выбор · выбор/)
 state.intro=cleanIntro()
})
