import {test} from 'node:test'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {sha} from '../scripts/build.mjs'

// Сценарии ошибок проверяют обработчики из самого sw.js. Вместо сетевых
// запросов и 115 ресурсов берём две записи Cache Storage в оперативной памяти.
const source=readFileSync(new URL('../docs/sw.js',import.meta.url),'utf8')
const scope='https://example.invalid/baza-francais/'
const previous='baza-fr-public:'+scope+':v2.12.1:old'
const unrelated='baza-fr-public:https://example.invalid/other/:v2.12.1:old'
const sample={'index.html':'нова́я книга','media/ami.mp3':'0123456789'}
const files=Object.fromEntries(Object.entries(sample).map(([name,data])=>[name,sha(data)]))

function fixture({damaged=false}={}){
  const calls=[],events={},messages=[]
  const old=new Map([[scope+'index.html','старая книга'],[scope+'media/ami.mp3',sample['media/ami.mp3']]])
  const data=new Map([[previous,old],[unrelated,new Map()]])
  const stores={
    keys:async()=>[...data.keys()],
    delete:async id=>data.delete(id),
    open:async id=>{
      if(!data.has(id))data.set(id,new Map())
      const entries=data.get(id)
      return {
        match:async url=>entries.has(url)?new Response(entries.get(url)):undefined,
        put:async (url,r)=>entries.set(url,await r.text())
      }
    }
  }
  const self={
    registration:{scope},addEventListener:(name,listener)=>{events[name]=listener},
    clients:{matchAll:async()=>[{url:scope,postMessage:m=>messages.push(m)}],claim(){}},
    skipWaiting(){self.activated=true}
  }
  const fetch=async url=>{
    calls.push(url)
    const name=url.slice(scope.length).split('?')[0]
    if(!Object.hasOwn(sample,name))throw Error('Нет ресурса '+name)
    return new Response(damaged?'другие байты':sample[name])
  }
  const code=source.replace(/FILES=\{.*\};/,'FILES='+JSON.stringify(files)+';')
  const active=runInNewContext(code+'\n;CACHE',{
    self,caches:stores,fetch,crypto:webcrypto,URL,Response,Headers,AbortController,
    setTimeout:(fn,ms)=>{if(ms<30000)fn()},clearTimeout(){}
  })
  function emit(name,event={}){
    let promise
    const capture=p=>{promise=p}
    events[name]({...event,waitUntil:capture,respondWith:capture})
    return promise
  }
  return {emit,active,data,calls,self,messages}
}

test('Сбой проверки SHA-256 не активирует смешанную офлайн-копию и не удаляет рабочую',async()=>{
  const {emit,data,active,self,calls,messages}=fixture({damaged:true})
  await assert.rejects(emit('install'),/SHA-256/)
  assert.equal(data.has(active),false)
  assert.ok(!self.activated)
  assert.equal(data.get(previous).get(scope+'index.html'),'старая книга')
  assert.ok(data.has(unrelated))
  assert.equal(calls.length,3)
  assert.equal(messages.filter(m=>m.type==='PAGES_RETRY').length,2)
  assert.ok(messages.some(m=>m.type==='PAGES_INSTALL_ERROR'&&m.detail.includes('index.html')))
})

test('Обновление использует идентичный звук, удаляет только свой старый кэш и выдаёт офлайн-диапазоны',async()=>{
  const {emit,data,active,self,calls}=fixture()
  await emit('install')
  assert.ok(self.activated)
  assert.deepEqual(calls,[scope+'index.html'])
  assert.ok(data.has(previous))
  await emit('activate')
  assert.ok(data.has(unrelated))
  assert.ok(!data.has(previous))
  assert.equal(data.get(active).size,2)
  const home=await emit('fetch',{request:{url:scope,method:'GET',mode:'navigate'}})
  assert.equal(await home.text(),sample['index.html'])
  const range=bytes=>emit('fetch',{request:new Request(scope+'media/ami.mp3',{headers:{Range:'bytes='+bytes}})})
  const fragment=await range('3-5')
  assert.equal(fragment.status,206)
  assert.equal(fragment.headers.get('Content-Range'),'bytes 3-5/10')
  assert.equal(await fragment.text(),'345')
  assert.equal((await range('42-')).status,416)
  assert.equal(calls.length,1)
  assert.equal(emit('fetch',{request:new Request('https://example.invalid/other/')}),undefined)
})

test('Проверка обнаруживает недостающий звук, явное восстановление возвращает его',async()=>{
  const {emit,data,active,calls}=fixture()
  await emit('install')
  data.get(active).delete(scope+'media/ami.mp3')
  const answers=[]
  const query=repair=>emit('message',{ports:[{postMessage:m=>answers.push(m)}],data:{type:'PAGES_STATUS',repair}})
  await query(false)
  assert.equal(answers.at(-1).complete,false)
  assert.equal(answers.at(-1).ready,1)
  await query(true)
  assert.equal(answers.at(-1).complete,true)
  assert.equal(answers.at(-1).ready,2)
  assert.equal(calls.at(-1),scope+'media/ami.mp3')
})
