import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'

const read = path => readFileSync(new URL('../docs/'+path,import.meta.url))
const text = path => read(path).toString('utf8')
const state = {step:0}
const rendered=runInNewContext(text('introduction.js')+'\n;firstSteps',{
 state,chap:()=>({no:'II'}),unit:()=>7,title:{35:'Губы и язык'},starts:{7:35},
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
 for (let i=1;i<=6;i++){
  const html=rendered.page(i)
  assert.ok(html.includes('data-probe="'+(i-1)+'"'))
  assert.match(html,/<h1>[^<]+<\/h1>/)
  assert.ok(html.includes(i===6?'стр. 1':"go('pre"+(i+1)+"')"))
  assert.equal(state.step,35)
  assert.ok(!html.includes('undefined'))
 }
 assert.match(rendered.contents(),/Введение в язык/)
})
test('Офлайн-копия включает обложку и введение, версии и контрольные суммы совпадают',()=>{
 const sw=text('sw.js'),release=JSON.parse(text('release.json'))
 const files=JSON.parse(sw.split('FILES=')[1].split(';')[0])
 assert.ok(sw.includes("BUILD='v"+release.appVersion+"'"))
 for(const f of ['introduction.js','introduction.css','paris.webp','chapter.js','index.html'])assert.ok(files[f],f)
 for(const [path,expected] of Object.entries(files)){
  assert.equal(createHash('sha256').update(read(path)).digest('hex'),expected,path)
 }
 assert.ok(text('chapter.js').includes("edition='v"+release.appVersion+"'"))
 assert.ok(text('index.html').includes('v'+release.appVersion))
})
