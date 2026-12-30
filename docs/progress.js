'use strict'
// Отдельный ключ исключает запись старого приложения поверх мигрированного журнала.
// Состояние экрана может быть старше данных на диске. Записываем только изменения
// к последней версии ЭТОГО экрана и сверяем затронутые записи внутри Web Lock.
const progressBookStore = (() => {
 const prefix=key+'.pending.', writer=crypto.randomUUID?.()||String(Math.random())
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const clone=x=>JSON.parse(JSON.stringify(x))
 const requireValid=ok=>{if(!ok)throw Error('Повреждён журнал')}
 const maps=new Set(('first done text aid heard shown seenPages listens variants rounds plan schedule23 errors23 work23 script23 notes271 transfer261 own24 listen210 lab22 acDraft210 work210 transfer2102').split(' '))
 const journalLimits={log210:400,recent210:140}
 const pageFields=['first','done','text','aid','heard','listens','rounds']
 const prefs=['theme','palette','slow']
 const empty=()=>({step:0,palette:0,done:{},first:{},text:{},shown:{},seenPages:{},heard:{},listens:{},aid:{},draft:'',pair:'',choice:0,edition23:true})
 let epoch='initial', revision=0, serial=0, previous, initial, queued=0, stopped=false, external=false
 let waiting=Promise.resolve()
 let recovered=null
 const unresolved=[]
 const notice=$('storageNotice')
 function warn(text,critical=false){
  if(stopped&&!critical)return
  notice.hidden=false
  notice.toggleAttribute('data-danger',critical)
  notice.querySelector('span').textContent=text
  notice.querySelector('button').hidden=!critical
  if(critical){stopped=true;memory=false;halt()}
 }
 const changed=()=>warn('Прогресс заменён в другой вкладке. Эта вкладка остановила запись. Скачайте нужные черновики отдельно и обновите её.',true)
 const conflict=()=>warn('Эту же запись уже изменили в другой вкладке. Ваш вариант здесь не сохранён. Скачайте его при необходимости и обновите вкладку. В журнале остался первый сохранённый вариант.',true)
 const failed=()=>warn('Не удалось сохранить изменения. Запись в этой вкладке остановлена. Скачайте копию перед выходом и проверьте свободное место и доступ к памяти.',true)
 function normal(v){
  const out=Object.assign(empty(),clean(v))
  out.intro=clone(cleanIntro(v.intro))
  if(out.step){
   const u=unit(out.step),id='N'+String(u).padStart(2,'0')
   out.lastPosition=pos(id,id+'.B'+String(out.step-starts[u]+1).padStart(2,'0'))
  }
  return out
 }
 function checkShape(v,strict){
  requireValid(object(v)&&Number.isInteger(v.step)&&v.step>=0&&v.step<=last24&&object(v.done))
  for(const k of maps)if(k in v)requireValid(object(v[k]))
  for(const k of ['log210','recent210','warm22'])if(k in v)requireValid(Array.isArray(v[k]))
  if(strict)for(const k of ['first','text','seenPages','rounds','log210','schedule23','intro','theme','palette'])requireValid(k in v)
  if('theme' in v)requireValid(['light','dark'].includes(v.theme))
  if('palette' in v)requireValid([0,1,2].includes(v.palette))
  if('slow' in v)requireValid(typeof v.slow==='boolean')
  const out=normal(v)
  // Старые файлы не имеют контрольной суммы. Не принимать повреждённые
  // записи за отсутствующие при фильтрации старым загрузчиком.
  for(const k of maps){
   for(const [id,val] of Object.entries(v[k]||{})){
    if(!v.edition23&&id==='45')continue
    // 2.13.1 создавал пустой слот ещё до проверки пустого ввода.
    // Он не содержит попытки. Не допускаем иных потерь текста или результата.
    if(!strict&&k==='transfer2102'&&Array.isArray(val)&&[1,2].includes(val.length)&&
       Object.hasOwn(transferPairs2102,id)&&object(val.at(-1))&&!Object.keys(val.at(-1)).length){
     if(val.length===1)continue
     const first=out[k]?.[id]?.[0]
     requireValid(first?.ok===true&&first.text===val[0]?.text&&first.first===val[0]?.first)
     continue
    }
    const x=out[k]?.[id]
    requireValid(Object.hasOwn(out[k]||{},id)&&x!==undefined)
    if(object(x))requireValid(object(val))
    else if(Array.isArray(x))requireValid(Array.isArray(val)&&val.length===x.length)
    else requireValid(x===val)
    if(k==='work210')requireValid(typeof val.text==='string'&&x.text===val.text)
    if(k==='acDraft210')requireValid(typeof val==='string')
    if(k==='transfer2102')requireValid(val.every((row,i)=>object(row)&&x[i]?.text===row.text))
    if(['own24','notes271','transfer261'].includes(k))requireValid(x.text===val.text)
    if(k==='rounds')requireValid(Array.isArray(val.rows)&&val.rows.length===x.rows.length&&val.rows.every(object))
    if(k==='listen210'&&object(val))requireValid(x.mode===val.mode&&x.heard===val.heard)
    if(k==='done'||k==='first'){
     if(keys[id]!==undefined)requireValid(typeof val===typeof keys[id])
     if(+id===6)requireValid(/^(?!.*(.).*\1)[aim]{3}$/.test(val))
    }
   }
  }
  if(v.log210)requireValid(v.log210.length===out.log210.length)
  if(v.recent210)requireValid(v.recent210.length===out.recent210.length)
  for(const k of ['call28','mail251','story26']){
   if(k in v)requireValid(object(v[k])&&typeof v[k].text==='string'&&out[k]?.text===v[k].text)
  }
  for(const k of ['draft','ownII','story23','switch23'])if(k in v)requireValid(typeof v[k]==='string'&&out[k]===v[k])
  if(strict)requireValid(Object.keys(v).every(k=>Object.hasOwn(out,k)))
  return out
 }
 function current(){
  const raw=localStorage.getItem(key)
  if(raw===null){
   if(!migratingBook||revision>0)throw Error('Хранилище очищено')
   return {epoch:'initial',rev:0,data:initial}
  }
  const x=JSON.parse(raw)
  requireValid(x.schema===3&&typeof x.epoch==='string'&&Number.isSafeInteger(x.rev)&&object(x.data)&&object(x.data.done))
  // Пустые ячейки разреженных массивов после JSON могут стать null.
  if(x.data.warm22?.includes(null)||Object.values(x.data.work210||{}).some(r=>r.criteria?.includes(null)))x.data=normal(x.data)
  return x
 }
 function commit(x){
  const next={...x,schema:3,rev:x.rev+1,writer}
  localStorage.setItem(key,JSON.stringify(next))
  migratingBook=false
  return next
 }
 function diff(a,b){
  const edits=[],guards={},append={}
  const paths=(left,right,base=[])=>{
   for(const field of new Set([...Object.keys(left),...Object.keys(right)])){
    const x=left[field],y=right[field],path=[...base,field]
    if(equal(x,y))continue
    if(!base.length&&journalLimits[field]){
     let drop=0
     while(drop<x.length&&!equal(x.slice(drop),y.slice(0,x.length-drop)))drop++
     append[field]=y.slice(x.length-drop)
    }else if(!base.length&&(maps.has(field)||field==='intro')||base.length===1&&base[0]==='intro'&&field!=='position'){
     paths(x||{},y||{},path)
    }else{
     edits.push({path,before:x,after:y})
     if(base.length===1&&pageFields.includes(base[0])){
      guards[field]=pageFields.map(k=>a[k]?.[field]??null)
     }
     if(base[0]==='intro'&&base.length===2&&base[1]!=='visited'){
      guards['intro'+field]=['answers','read','heard'].map(k=>a.intro[k][field]??null)
     }
    }
   }
  }
  paths(a,b)
  return {edits,guards,append}
 }
 function apply(data,op,localView=false){
  const out=clone(data)
  for(const [id,expect] of Object.entries(op.guards)){
   const actual=id.startsWith('intro')?['answers','read','heard'].map(k=>data.intro[k][id.slice(5)]??null):pageFields.map(k=>data[k]?.[id]??null)
   if(!equal(actual,expect)){
    if(!localView)return null
    // При обрыве сохраним исходный вариант только для явного скачивания.
    const intro=id.startsWith('intro'),n=intro?id.slice(5):id
    const fields=intro?['answers','read','heard']:pageFields
    const target=intro?out.intro:out
    fields.forEach((k,i)=>{
     if(expect[i]==null)delete target[k][n]
     else target[k][n]=expect[i]
    })
   }
  }
  for(const {path,before,after} of op.edits){
   requireValid(path.every(k=>typeof k==='string'&&!['__proto__','prototype','constructor'].includes(k)))
   const field=path.at(-1),slot=path.slice(0,-1).reduce((v,k)=>v[k]??={},out)
   if(equal(slot[field],after))continue
   // Последний сознательный переход задаёт закладку. Вводный раздел
   // и настройки независимы от ответов и от номера основной страницы.
   const scalar=['step','lastPosition','choice','mixCycle',...prefs].includes(path[0])||path.join('.')==='intro.position'
   if(!localView&&!scalar&&!equal(slot[field],before))return null
   if(after===undefined)delete slot[field]
   else slot[field]=after
  }
  for(const [field,list] of Object.entries(op.append)){
   requireValid(Object.hasOwn(journalLimits,field)&&Array.isArray(list))
   out[field]=out[field].concat(list).slice(-journalLimits[field])
  }
  return out
 }
 function run(id,recovery=false){
  const raw=localStorage.getItem(id)
  if(!raw)return
  const op=JSON.parse(raw),x=current()
  if(x.epoch!==op.epoch){localStorage.removeItem(id);changed();return}
  if(x.last!==id){
   const data=apply(x.data,op)
   if(!data){
    if(!recovery)localStorage.removeItem(id)
    else{
     // После reload исходное окно утрачено. Собираем его отложенные
     // действия в отдельную копию и оставляем их до явного решения.
     recovered=x.data
     const source=id.slice(0,id.lastIndexOf('.')+1)
     for(const pending of Object.keys(localStorage).filter(k=>k.startsWith(source)&&k>=id).sort()){
      const edit=JSON.parse(localStorage.getItem(pending))
      if(edit.epoch!==x.epoch)continue
      recovered=apply(recovered,edit,true)
      unresolved.push(pending)
     }
    }
    conflict()
    if(recovery){
     notice.querySelector('span').textContent='После прерывания обнаружены два варианта записи. В журнале остался первый. Скачайте отложенный вариант перед отказом от него.'
     notice.querySelector('button').textContent='Скачать отложенный вариант'
     notice.querySelector('button:last-of-type').textContent='Отказаться от варианта и обновить'
    }
    return
   }
   if(revision!==x.rev&&x.writer!==writer)external=true
   const saved=commit({...x,data,last:id})
   revision=saved.rev
  }
  localStorage.removeItem(id)
 }
 function exclusive(fn){
  queued++
  waiting=waiting.then(()=>navigator.locks.request(key,fn)).catch(failed).finally(()=>{queued--})
  return waiting
 }
 function store(){
  if(stopped)return
  try{
   const next=normal(state),patch=diff(previous,next)
   if(!patch.edits.length&&!Object.keys(patch.append).length)return
   const id=prefix+writer+'.'+String(++serial).padStart(10,'0')
   // Синхронная короткая запись до ожидания блокировки переживает немедленный reload.
   localStorage.setItem(id,JSON.stringify({...patch,epoch}))
   previous=next
   exclusive(()=>{if(stopped)localStorage.removeItem(id);else run(id)})
  }catch{failed()}
 }
 function refresh(){
  if(stopped)return true
  try{
   const x=current()
   if(x.epoch!==epoch){changed();return false}
   if(queued||(!external&&x.rev===revision))return true
   state=normal(x.data);previous=clone(state);revision=x.rev;external=false
   path=state.path;bookPage=null
   document.documentElement.dataset.theme=state.theme
   palette(state.palette||0)
   notice.hidden=true
   return true
  }catch{failed();return true}
 }
 function start(){
  try{
   state.intro=cleanIntro(loadedBook?.intro)
   if(!memory||!navigator.locks)throw Error()
   if(loadedBook)checkShape(loadedBook,!migratingBook)
   if(!migratingBook){
    const saved=loadedRecord
    requireValid(saved?.schema===3&&Number.isSafeInteger(saved.rev)&&typeof saved.epoch==='string')
    epoch=saved.epoch;revision=saved.rev
   }
   state.theme=document.documentElement.dataset.theme
   initial=previous=normal(state)
   const pending=Object.keys(localStorage).filter(k=>k.startsWith(prefix)).sort()
   if(migratingBook||pending.length){
    exclusive(()=>{
     const x=current()
     if(!x.rev)revision=commit(x).rev
     else if(migratingBook)external=true
     for(const id of pending){
      if(stopped)break
      const pendingOp=localStorage.getItem(id)
      if(pendingOp&&JSON.parse(pendingOp).epoch!==current().epoch)localStorage.removeItem(id)
      else run(id,true)
     }
     if(!stopped&&pending.length){
      external=true
      queueMicrotask(()=>waiting.then(()=>{if(refresh())render(false)}))
     }
    })
   }
   writeProgress=store
   window.addEventListener('storage',e=>{
    if(e.key!==key&&e.key!==null||stopped)return
    try{
     const x=current()
     if(x.epoch!==epoch){changed();return}
     if(x.writer===writer)return
     external=true
     warn('Есть изменения в другой вкладке. Они появятся при переходе. При совпадении записей учебник остановит сохранение.')
    }catch{failed()}
   })
   window.addEventListener('pageshow',e=>{if(e.persisted&&refresh())render(false)})
  }catch{
   state.intro??=cleanIntro()
   failed()
  }
 }
 async function snapshot(){
  await waiting
  if(stopped)throw Error()
  const x=current()
  if(x.epoch!==epoch){changed();throw Error()}
  return x
 }
 async function replace(ref,data){
  await exclusive(()=>{
   const x=current()
   if(stopped||x.rev!==ref.rev||x.epoch!==ref.epoch){
    warn('За время подтверждения журнал изменился. Замена отменена. Обновите вкладку и проверьте записи.',true)
    return
   }
   commit({data,epoch:writer+'-'+Date.now(),rev:x.rev})
   stopped=true
   if(location.hash)history.replaceState(null,'',location.pathname+location.search)
   location.reload()
  })
 }
 function reload(){
  if(unresolved.length){
   if(!confirm('Удалить отложенный вариант? Сохранённый журнал останется без изменений.'))return
   for(const id of unresolved)localStorage.removeItem(id)
  }
  location.reload()
 }
 return {start,refresh,snapshot,replace,normal,checkShape,prefs,empty,reload,local:()=>normal(recovered||state),waiting:()=>waiting}
})()
function startProgress(){progressBookStore.start()}
function refreshBookState(){return progressBookStore.refresh()}

// Номер, показанный на обложке, мог измениться в соседнем окне.
async function resumeBookmark(intro=false){
 await progressBookStore.waiting()
 if(!refreshBookState())return
 go(intro?'pre'+getIntroPosition():state.step||1,false,false)
}
function progressTools(){
 return '<div class="journal-tools"><button onclick="copyFile()">Скачать копию</button><button onclick="document.getElementById(\'fileN\').click()">Восстановить</button><button onclick="openReset()">Сбросить прогресс</button></div>'
}

async function bookChecksum(data){
 const bytes=new TextEncoder().encode(JSON.stringify(data))
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
async function copyFile(local=false){
 try{
  // При конфликте вторая версия скачивается только по отдельной явной кнопке.
  const data=local||!memory?progressBookStore.local():(await progressBookStore.snapshot()).data
  const payload={format:'baza.fr.N.v3',schemaVersion:3,appVersion:'2.15.0',data,sha256:await bookChecksum(data)}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}))
  link.download='BAZA-FR-'+(local||!memory?'local-':'')+new Date().toISOString().slice(0,10)+'.json'
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),6000)
 }catch{msg('Копию создать не удалось. Не закрывайте вкладку. Проверьте память браузера.')}
}
async function importFile(el){
 const file=el.files[0]
 if(!file)return
 try{
  const ref=await progressBookStore.snapshot()
  if(file.size>8000000)throw Error()
  const x=JSON.parse(await file.text())
  const modern=x.format==='baza.fr.N.v3'
  if(modern){
   if(x.schemaVersion!==3||x.sha256!==await bookChecksum(x.data))throw Error()
  }else if(!['baza.fr.N.v1','baza.fr.N.v2'].includes(x.format))throw Error()
  const data=progressBookStore.checkShape(x.data,modern)
  if(!confirm('Восстановить '+(data.step?'закладку на стр. '+data.step:'книгу с обложки')+' и журнал ('+data.log210.length+' действий)? Текущие данные введения, всех глав и настройки будут заменены. '+(modern?'':'Старая копия не содержит результатов введения. ')+'Если нужна копия текущих записей, отмените действие и скачайте её.'))return
  await progressBookStore.replace(ref,data)
 }catch{msg('Восстановление отменено. Проверьте формат, целостность файла и доступ к памяти. Текущий журнал не заменён.')}
 finally{el.value=''}
}

// В одной главе несколько уроков. Ключи расписания соответствуют умениям,
// а черновики связаны со страницей, уроком или итогом конкретной главы.
function withoutSection(source,scope){
 const {normal,prefs,empty}=progressBookStore
 const d=normal(source)
 if(scope==='intro'){d.intro=cleanIntro();return d}
 if(scope==='all'){
  const fresh=empty()
  for(const k of prefs)fresh[k]=d[k]
  return normal(fresh)
 }
 const c=chapters[Number(scope)-1]
 if(!c)throw Error()
 const inside=n=>n>=c.first&&n<=c.end
 const drop=(map,belongs)=>{for(const id of Object.keys(map||{}))if(belongs(id))delete map[id]}
 for(const k of ['done','first','text','aid','shown','seenPages','heard','listens','rounds','plan','lab22','own24','transfer261','transfer2102'])drop(d[k],inside)
 drop(d.listen210,id=>inside(Number(id)||(/^note/.test(id)?292:/^(plan|say|msg)/.test(id)?412:/^card/.test(id)?472:0)))
 drop(d.acDraft210,id=>inside(starts[+id]))
 drop(d.errors23,id=>inside(d.errors23[id].n))
 drop(d.schedule23,id=>inside(skills23[id]?.page))
 d.log210=d.log210.filter(row=>!inside(skills23[row.g]?.page))
 d.recent210=d.recent210.filter(id=>!inside(skills23[id.split(':')[0]]?.page))
 delete d.work210[scope]
 if(inside(1)){
  for(const k of ['draft','choice','variants','path','origin','pair23','pairRetry','freeMessage','freeOK','lastFree','seen','warm22'])delete d[k]
  for(const k of ['done','first','text','aid','shown','heard'])delete d[k].free
  for(const id of ['mimi','lips'])delete d.work23[id]
 }
 if(inside(24)){
  for(const k of ['script23','earlier45','story23','ownII','turnII','switch23'])delete d[k]
  for(const id of ['vowels','gesture','pitch','nasal','subject'])delete d.work23[id]
 }
 for(const [n,fields] of Object.entries({172:['mail251'],229:['story26'],292:['notes271','last271'],352:['call28'],412:['case29','ind291'],472:['meeting30']})){
  if(inside(+n))for(const field of fields)delete d[field]
 }
 if(inside(d.step))d.step=c.first
 return normal(d)
}
let resetRef=null
async function openReset(){
 const selector=$('resetScope')
 try{resetRef=await progressBookStore.snapshot()}
 catch{msg('Сброс недоступен. Сохраните свою копию и обновите вкладку.');return}
 selector.replaceChildren(new Option('Выберите раздел…',''),new Option('Введение · 00.1–00.8','intro'),
  ...chapters.map((c,i)=>new Option(c.no+' · '+c.label,String(i+1))),new Option('Весь курс и введение','all'))
 describeReset()
 $('resetBook').showModal()
 selector.focus()
}
function describeReset(){
 const scope=$('resetScope').value,c=chapters[+scope-1],d=resetRef.data
 $('resetYes').checked=false
 $('resetYes').disabled=!scope
 $('resetDo').disabled=true
 $('resetError').textContent=''
 let target='',impact='Выберите область, чтобы увидеть, что будет удалено. Изменение нельзя отменить после подтверждения.'
 if(scope==='intro'){
  target='введение'
  impact='Удалятся закладка введения, посещения, отметки чтения и прослушивания, первые и последние ответы ('+Object.keys(d.intro.answers).length+' из 8 разделов). Главы и их закладка сохранятся.'
 }else if(scope==='all'){
  target='весь курс вместе с введением'
  impact='Удалятся обе закладки, посещения, черновики, пробы, подсказки, ответы, повторы, мастерские и журнал ('+d.log210.length+' действий) введения и всех 30 глав. Вы вернётесь к началу.'
 }else if(c){
  target='главу '+c.no+' · '+c.label
  const after=withoutSection(d,scope)
  impact='Страницы '+c.first+'–'+c.end+'. Удалятся посещения, ответы и первые попытки, подсказки, черновики, слуховые пробы, итоговые задания, мастерская и связанные повторы. Из журнала исчезнет записей: '+(d.log210.length-after.log210.length)+'. '+(d.step>=c.first&&d.step<=c.end?'Закладка перейдёт на стр. '+c.first+'. ':'Закладка сохранится. ')+(c.first===1?'Сбросятся также записи начальной разминки. ':'')+'Остальные главы и введение сохранятся.'
 }
 $('resetImpact').textContent=impact
 $('resetLabel').textContent=scope?'Подтверждаю сброс. Хочу начать заново '+target+'.':'Сначала выберите раздел'
}
async function resetProgress(){
 const scope=$('resetScope').value
 if(!scope||!$('resetYes').checked||$('resetDo').disabled||!resetRef)return
 $('resetDo').disabled=true
 const data=withoutSection(resetRef.data,scope)
 $('resetBook').close()
 await progressBookStore.replace(resetRef,data)
}
