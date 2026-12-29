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

function fixture({damaged=false,quota={}}={}){
  const calls=[],events={},messages=[]
  const old=new Map([[scope+'index.html','старая книга'],[scope+'media/ami.mp3',sample['media/ami.mp3']]])
  const data=new Map([[previous,old],[unrelated,new Map()]])
  const stores={
    keys:async()=>[...data.keys()],
    delete:async id=>data.delete(id),
    open:async id=>{
      if(quota.open)throw new DOMException('cache unavailable','QuotaExceededError')
      if(!data.has(id))data.set(id,new Map())
      const entries=data.get(id)
      return {
        match:async url=>entries.has(url)?new Response(entries.get(url)):undefined,
        put:async (url,r)=>{
          if(quota.put)throw new DOMException('cache full','QuotaExceededError')
          entries.set(url,await r.text())
        }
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

test('Недостаток места в кэше не блокирует проверенную запись из сети',async()=>{
  const quota={}
  const {emit,data,active}=fixture({quota})
  await emit('install')
  await emit('activate')
  const url=scope+'media/ami.mp3'
  data.get(active).delete(url)
  for(const phase of ['put','open']){
    quota[phase]=true
    const response=await emit('fetch',{request:new Request(url,{headers:{Range:'bytes=3-6'}})})
    assert.equal(response.status,206)
    assert.equal(await response.text(),'3456')
    assert.equal(data.get(active).has(url),false)
    quota[phase]=false
  }
})

test('При нехватке места причина передаётся читателю. Предыдущая копия остаётся до успешного повтора',async()=>{
  for(const phase of ['open','put']){
    const quota={[phase]:true}
    const {emit,data,active,self,messages}=fixture({quota})
    const legacy='baza-fr-public:'+scope+':v2.13.1:installed'
    data.set(legacy,new Map(data.get(previous)))
    await assert.rejects(emit('install'),{name:'QuotaExceededError'})
    assert.equal(data.has(active),false)
    assert.ok(!self.activated)
    assert.equal(data.get(legacy).get(scope+'index.html'),'старая книга')
    assert.ok(data.has(unrelated))
    const alert=messages.find(m=>m.type==='PAGES_INSTALL_ERROR'&&m.quota)
    assert.match(alert.detail,/Недостаточно места/)
    const old=messages.find(m=>m.type==='PAGES_INSTALL_ERROR'&&m.build==='v2.13.1'&&m.targetBuild)
    assert.equal(old.targetBuild,alert.build)
    assert.match(old.detail.slice(0,180),/не очищая данные сайта/)
    quota[phase]=false
    await emit('install')
    assert.ok(self.activated)
    assert.ok(data.has(legacy))
    await emit('activate')
    assert.equal(data.has(legacy),false)
    assert.ok(data.has(unrelated))
  }
})

test('Неполный кэш при исчерпании квоты не получает ложный статус готовности и восстанавливается',async()=>{
  const quota={}
  const {emit,data,active}=fixture({quota})
  await emit('install')
  data.get(active).delete(scope+'media/ami.mp3')
  const messages=[]
  const ask=()=>emit('message',{ports:[{postMessage:m=>messages.push(m)}],data:{type:'PAGES_STATUS',repair:true}})
  quota.put=true
  await ask()
  assert.equal(messages.at(-1).complete,false)
  assert.equal(messages.at(-1).quota,true)
  assert.equal(messages.at(-1).ready,1)
  quota.put=false
  await ask()
  assert.equal(messages.at(-1).complete,true)
  assert.equal(messages.at(-1).quota,false)
})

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
