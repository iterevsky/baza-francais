import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

// Запускаем те же определения и функции, что в книге. Проверки положения
// фокуса, реального звука, хранения и сети в этом контексте невозможны.
const read=name=>readFileSync(new URL('../docs/'+name,import.meta.url),'utf8')
const release=JSON.parse(read('release.json'))
const element={addEventListener(){},querySelectorAll(){return []},dataset:{},setAttribute(){},pause(){}}
const context=createContext({
  document:{...element,documentElement:element,getElementById:()=>element}, history:{}, window:{...element},
  navigator:{},location:{protocol:'https:'},localStorage:{getItem:()=>null,setItem(){}},
  Audio:class{}, MutationObserver:class{observe(){}},matchMedia:()=>({matches:false}),setInterval(){},clearTimeout(){}
})
const run=code=>runInContext(code,context)
for(const [,file] of read('index.html').matchAll(/<script src="(.*?)"/g)){
  if(['route.js','start.js','progress.js'].includes(file))continue
  runInContext(read(file),context,{filename:file})
}
run('state.log210??=[];state.recent210??=[];state.work210??={};save=()=>{}')
const {chapters,starts,title,units,itemsII,pages24,recordings,clips,tasks,tracks,keys,lesson,lessonII,assess,listen,clean,live}=run(
  '({chapters,starts,title,units,itemsII,pages24,recordings,clips,tasks,tracks,keys,lesson,lessonII,assess,listen,clean,live:state})'
)
const material=n=>run('studyPage')(n,n<24?lesson(n):lessonII(n))
const plain=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()

test('Реальные 612 страниц подряд распределены по 30 главам и 121 уроку с прежними номерами',()=>{
  assert.equal(release.pages,612)
  assert.equal(chapters.length,30)
  assert.equal(units.length-1,121)
  assert.equal(starts.length,123)
  assert.equal(starts.at(-1),613)
  assert.equal(title.length,613)
  assert.equal(tasks.length,253)
  assert.deepEqual(release.scope,Array.from({length:121},(_,i)=>'N'+String(i+1).padStart(2,'0')))
  assert.deepEqual(Array.from(chapters,c=>({first:c.first,last:c.end})),release.chapters)
  const unit=run('unit')
  let page=1,expectedUnit=0
  for(const chapter of chapters){
    assert.ok(chapter.label.trim())
    assert.equal(chapter.first,page)
    assert.ok(starts.includes(page))
    for(;page<=chapter.end;page++){
      if(starts.includes(page)) expectedUnit++
      assert.equal(unit(page),expectedUnit)
      assert.ok(title[page].trim()&&units[expectedUnit].trim(),'Стр. '+page)
      if(page>=53)assert.equal(title[page],pages24[page].title)
    }
  }
  assert.equal(page,613)
  assert.equal(expectedUnit,121)
})

test('Имя M и звук /m/ разобраны до стр. 4. Первая ошибка отличается от последующего исправления',()=>{
  assert.match(plain(material(1)),/26 букв/)
  assert.match(plain(material(2)),/Букву мы видим и пишем. Звук произносим и слышим/)
  assert.match(plain(material(3)),/M называют \/ɛm\/.*получается \/m\//)
  assert.equal(keys[4],1)
  assert.match(plain(material(1)),/A, M, I/)
  assert.doesNotMatch(material(4).split('<h2>')[0],/[/]m[/]/)
  assert.match(plain(material(4)),/середине слова/)
  run('screen=4')
  assert.match(material(4),/answer\(1\)[^>]*><span>2<\/span>\/m\//)
  assert.doesNotMatch(material(4),/Так называется буква|губы создают преграду/)
  run('mark(4,0)')
  assert.match(material(4),/губы создают преграду/)
  assert.match(plain(material(4)),/Так называется буква.*сомкнутых губ/)
  run('mark(4,1)')
  assert.equal(live.first[4],0)
  assert.equal(live.done[4],1)
  assert.equal(live.log210.at(-1).aid,true)
  assert.equal(live.log210.at(-1).ok,true)
  assert.equal(live.schedule23[live.log210.at(-1).g].level,0)
  const round=clean(live)
  assert.equal(round.first[4],0)
  assert.equal(round.done[4],1)
  assert.equal(round.log210.length,2)
})

test('Слово, новый слог, замена имени и артикли опираются на предыдущие примеры',()=>{
  assert.match(plain(material(5)),/a \/a\/.*m \/m\/.*i \/i\//)
  assert.match(plain(material(5)),/существительные/)
  assert.equal(keys[6],'ami')
  assert.match(plain(material(7)),/заменим гласный.*ma/)
  assert.match(plain(material(8)),/без подсказки.*Mimi/)
  assert.match(plain(material(14)),/прямой порядок слов/)
  assert.match(plain(material(14)),/Mila lit\./)
  assert.match(plain(material(15)),/Лила читает/)
  assert.doesNotMatch(material(15),/Lila lit\./)
  assert.match(plain(material(26)),/le sac.*la table/)
  assert.equal(itemsII[27][0].ans,'le sac')
  assert.match(itemsII[27][0].why,/мужского рода/)
})

test('Письмо на стр. 15 объясняет причину неверного ответа и не принимает пустой ввод',()=>{
  const expected=run('expected(15)')
  assert.equal(expected,'Lila lit.')
  for(const [s,feedback] of [['',/Сначала напишите/],['Лила читает.',/латинские/],['Mila lit.',/Уточните имя/],['Lila li.',/буква — t/],['lit Lila.',/Сначала укажите/],['lila lit.',/заглавной буквы/],['Lila lit.',/^Верно/]]){
    assert.match(assess(s,expected),feedback,s)
  }
  assert.equal(run('esc(\'<button onclick="x">&\')'),'&lt;button onclick=&quot;x&quot;>&amp;')
})

test('У 729 заданий основной серии есть вопрос, ключ, разбор и корректные варианты',()=>{
  const all=Object.values(itemsII).flat()
  assert.equal(all.length,729)
  assert.equal(all.filter(t=>t.audio).length,359)
  assert.equal(all.filter(t=>t.opts).length,311)
  for(const item of all){
    for(const k of ['q','ans','why'])assert.ok(item[k].trim(),k+' · '+item.q)
    if(item.opts){
      assert.ok(item.opts.length>=2)
      assert.equal(item.opts.filter(o=>o===item.ans).length,1,item.q)
    }
  }
})

test('Устные задания, диалоги, алфавит и альтернативные дубли ссылаются на существующие клипы',()=>{
  assert.equal(clips.length,2447)
  const requireAudio=ref=>{
    for(const id of tracks(ref))assert.ok(clips[recordings[id]],'Нет записи: '+id)
  }
  // Запись с индексом #2 в тренировке хранится под именем ?…#2.
  // Получаем идентификатор у самого плеера, не угадываем имя по формулировке.
  const selectAudio=run(`(n,item)=>{
    const prev={play,screen,replay}
    try{
      let track
      play=id=>{track=id}
      screen='review'
      replay={n,item,e:{}}
      showAudioII({setAttribute(){}})
      return track
    }finally{play=prev.play;screen=prev.screen;replay=prev.replay}
  }`)
  const series=[...Object.entries(itemsII),...Object.values(run('skills23')).map(g=>[g.page,g.bank])]
  for(const [n,bank] of series)for(const item of bank){
    if(item.audio)requireAudio(selectAudio(Number(n),item))
    if(item.contrast)for(const ref of item.contrast)requireAudio(Object.hasOwn(recordings,ref)?ref:'?'+ref)
    else if(item.track)requireAudio(item.track)
  }
  for(const ref of ['abcAll','parts','blend','contrast',...Object.values(listen).flat().map(t=>'?'+t)])requireAudio(ref)
  const dialog=run('[...Object.keys(dialogue241),...Object.keys(pages24).filter(n=>pages24[n].listen)]')
  assert.equal(dialog.length,47)
  for(const n of dialog){
    const [kind,lines]=pages24[n].parts.find(p=>p[0]==='story'||p[0]==='dialogue')
    for(const row of lines)requireAudio(row[kind==='dialogue'?1:0])
  }
  for(const text of Object.values(run('heardTexts22')))for(const ref of text[0])requireAudio(ref)
})

test('Аудирование на стр. 12 и 21 не открывает ответ до завершения записи',()=>{
  for(const n of [12,21]){
    assert.match(lesson(n),/id="listentry" hidden/)
    assert.match(lesson(n),/Сначала дослушайте/)
    assert.equal(live.done[n],undefined)
    live.heard[n]=true
    assert.doesNotMatch(lesson(n),/id="listentry" hidden/)
    assert.equal(live.done[n],undefined)
  }
})

test('Восстановление отделяет чтение, пропуск, неполное аудирование и самостоятельную гипотезу',()=>{
  const entry=(mode,heard,a=['Книга','В сумке'])=>({mode,heard,a})
  for(const [page,record,want] of [
    [91,entry('ear',false),''],[91,entry('ear',true,['?','текст']),''],
    [91,entry('ear',true),'ear'],[91,entry('text',false),'text'],
    [491,entry('text',false),''],[491,entry('text',true),'text']
  ]){
    const after=clean({step:page,done:{},listen210:{[page]:record}})
    assert.equal(after.listen210[page].mode,want)
    assert.equal(after.done[page],undefined)
  }
  assert.equal(run("cleanLabs22({212:{open:true,heard:false}})[212].help"),true)
  assert.equal(run("cleanLabs22({212:{open:true,heard:true,twice:true,first:'a',detail:'b'}})[212].help"),false)
})

// Модель двух вкладок с общей памятью и последовательной выдачей Web Lock.
// Приложение использует собственный progress.js, clean() и cleanIntro().
// События storage намеренно не доставляем — фоновая вкладка может отстать.
function storage(){
  const data=Object.create({
    getItem(name){return this[name]??null},
    setItem(name,value){this[name]=value},
    removeItem(name){delete this[name]}
  })
  let queue=Promise.resolve()
  const locks={request(name,fn){
    assert.equal(name,release.progress)
    queue=queue.then(fn)
    return queue
  }}
  const snapshot=()=>JSON.parse(data[release.progress])
  data[release.migrateFrom]=JSON.stringify({step:4,done:{},first:{},seenPages:{4:true},theme:'light',palette:1,edition23:true})
  const tab=async(expected=true)=>{
    const loadedRecord=JSON.parse(data[release.progress]||data[release.migrateFrom])
    const loadedBook=loadedRecord.data||loadedRecord
    const notice={toggleAttribute(){},querySelector(){return this},hidden:true}
    const local=createContext({
      ...run('({clean,cleanIntro,unit,pos,starts,keys,chapters,skills23,last24,transferPairs2102})'),
      migratingBook:!data[release.progress],loadedRecord,loadedBook,state:clean(loadedBook),memory:true,
      key:release.progress,localStorage:data,navigator:{locks},window:{addEventListener(){}},
      location:{pathname:'/',search:'',reload(){}},history:{replaceState(){}},writeProgress:null,
      document:{documentElement:{dataset:{theme:loadedBook.theme}}},$:()=>notice,halt(){},
      crypto:globalThis.crypto,TextEncoder,queueMicrotask
    })
    runInContext(read('progress.js'),local)
    const store=runInContext('startProgress();progressBookStore',local)
    await store.waiting()
    assert.equal(local.memory,expected)
    return {
      store,notice,local,
      async save(patch){
        Object.assign(local.state,patch)
        local.writeProgress()
        await store.waiting()
      },
      reset:(source,id)=>local.withoutSection(source,id)
    }
  }
  return {data,snapshot,tab}
}

test('FR-01 · запись /m/ на стр. 4 переживает отставшую вкладку, переход на стр. 3 и повторный вход',async()=>{
  const {tab,snapshot,data}=storage()
  const a=await tab(),b=await tab()
  await a.save({done:{4:1},first:{4:1}})
  await b.save({step:3,theme:'dark'})
  const result=snapshot().data
  assert.equal(result.step,3)
  assert.equal(result.theme,'dark')
  assert.equal(result.first[4],1)
  assert.equal(result.done[4],1)
  const again=await tab()
  assert.equal(again.local.state.first[4],1)
  assert.equal(again.local.state.done[4],1)
  assert.deepEqual(JSON.parse(data[release.migrateFrom]).done,{})
})

test('Независимые поля двух вкладок сохраняются, конкурентный черновик той же страницы требует разрешения',async()=>{
  const {tab,snapshot}=storage()
  const a=await tab(),b=await tab()
  await Promise.all([a.save({text:{15:'Lila lit.'}}),b.save({text:{20:'Mila parle.'}})])
  assert.deepEqual(snapshot().data.text,{15:'Lila lit.',20:'Mila parle.'})
  const c=await tab(),d=await tab()
  await c.save({text:{15:'Lila lit',20:'Mila parle.'}})
  await d.save({text:{15:'Mila lit.',20:'Mila parle.'}})
  assert.equal(d.local.memory,false)
  assert.equal(d.notice.hidden,false)
  assert.equal(d.local.state.text[15],'Mila lit.')
  assert.equal(snapshot().data.text[15],'Lila lit')
})

test('Новая эпоха сброса защищает результат от поздней записи. Смена версии во время подтверждения отменяет замену',async()=>{
  const {tab,snapshot}=storage()
  const a=await tab(),b=await tab()
  await a.save({done:{4:1},first:{4:1},text:{20:'Mila parle.',34:'le café'}})
  const ref=await a.store.snapshot()
  const partial=a.reset(ref.data,'1')
  assert.equal(partial.text[20],undefined)
  assert.equal(partial.text[34],'le café')
  assert.equal(partial.step,1)
  await a.store.replace(ref,partial)
  await b.save({text:{15:'Lila lit.'}})
  assert.notEqual(snapshot().epoch,ref.epoch)
  assert.equal(b.local.memory,false)
  assert.equal(snapshot().data.text[15],undefined)
  assert.equal(snapshot().data.done[4],undefined)
  const c=await tab(),d=await tab()
  const old=await c.store.snapshot()
  await d.save({text:{34:'le café',39:'mu'}})
  await c.store.replace(old,c.reset(old.data,'all'))
  assert.equal(c.local.memory,false)
  assert.equal(snapshot().data.text[39],'mu')
})

test('Каждый отложенный клип совпадает с записью в нужной главе, включая произношение по ссылке',()=>{
  const banks=run('audioBanksFR')
  assert.equal(Object.keys(banks).length,28)
  let total=0
  for(const [file,ids] of Object.entries(banks)){
    const raw=read(file).trim()
    const actual=JSON.parse(raw.slice(raw.indexOf(',')+1,-2))
    assert.deepEqual(Array.from(ids),Object.keys(actual))
    for(const id of ids){
      const slot=clips[recordings[id]]
      assert.equal(slot.tag,id,id)
      assert.equal(slot.file,file,id)
      assert.match(actual[id],/^ZkxhQw/)
      total++
    }
  }
  assert.equal(total,2270)
  for(const [alias,name] of Object.entries(run('SAME_IV'))){
    assert.ok(Number.isInteger(recordings[name]),alias)
    assert.equal(recordings[alias],recordings[name])
  }
})

test('Старая копия без палитры сохраняется в новом формате. Испорченный вложенный черновик отклоняется',async()=>{
  const {tab}=storage()
  const {store}=await tab()
  const restored=store.checkShape({step:15,done:{4:1}},false)
  assert.equal(restored.palette,0)
  assert.equal(store.checkShape(JSON.parse(JSON.stringify(restored)),true).done[4],1)
  assert.throws(()=>store.checkShape({step:15,done:{4:1},work210:{1:{text:24}}},false))
})

test('Прерывание при конфликте оставляет второй черновик для скачивания после повторного входа',async()=>{
  const {tab,data,snapshot}=storage()
  const a=await tab(),b=await tab()
  await a.save({text:{15:'Lila lit.'}})
  b.local.state.text[15]='Mila parle.'
  b.local.writeProgress()
  const id=Object.keys(data).find(k=>k.includes('.pending.'))
  const pending=data[id]
  assert.ok(pending)
  await b.store.waiting()
  // Восстанавливаем момент обрыва после записи намерения, до обработки конфликта.
  data[id]=pending
  const after=await tab(false)
  assert.equal(after.store.local().text[15],'Mila parle.')
  assert.equal(snapshot().data.text[15],'Lila lit.')
  assert.equal(data[id],pending)
})

test('Стр. 57 · пустая проверка 2.12.1 не закрывает доступ к журналу, заполненная проба сохраняется',async()=>{
  const {tab}=storage()
  const {store}=await tab()
  const file={step:57,done:{4:1},transfer2102:{57:[{}]}}
  const old=store.checkShape(file,false)
  assert.equal(old.done[4],1)
  assert.equal(old.transfer2102[57],undefined)
  const first={text:run('transferPairs2102[57][0][1]'),ok:true,first:true,day:'2026-12-29'}
  file.transfer2102[57]=[first,{}]
  const loaded=store.checkShape(file,false)
  assert.equal(loaded.transfer2102[57].length,1)
  assert.equal(loaded.transfer2102[57][0].text,first.text)
  assert.equal(loaded.transfer2102[57][0].first,true)
  assert.throws(()=>store.checkShape({...file,transfer2102:{57:[{text:1}]}},false))
  assert.throws(()=>store.checkShape({...file,transfer2102:{999:[{}]}},false))
  let focus=false
  const area={value:'',focus(){focus=true}},label={}
  run('trCheck2102')({querySelector:q=>q==='textarea'?area:label},57,0)
  assert.equal(focus,true)
  assert.match(label.textContent,/Сначала запишите/)
  assert.equal(live.transfer2102[57],undefined)
})

test('Ввод с третьего поля разминки и третьего критерия мастерской переживает JSON и продолжение',async()=>{
  const {tab,snapshot}=storage()
  const a=await tab()
  await a.save({warm22:[,,'Alpha'],work210:{1:{text:'bonjour',criteria:[,,true]}}})
  assert.deepEqual(snapshot().data.warm22,['','','Alpha'])
  assert.deepEqual(snapshot().data.work210[1].criteria,[false,false,true])
  const b=await tab()
  b.local.state.work210[1].help=true
  b.local.state.warm22[2]='Bonjour'
  await b.save({})
  assert.equal(b.local.memory,true)
  assert.equal(snapshot().data.work210[1].help,true)
  assert.equal(snapshot().data.warm22[2],'Bonjour')
})
