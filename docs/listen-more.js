'use strict'
function cleanLabs22(obj){
 const out={}
 for(const n of [34,212,392,431,471]){
  const r=obj?.[n];if(!r||typeof r!=='object')continue
  const text=v=>typeof v==='string'?v.slice(0,600):''
  const o=out[n]={heard:!!r.heard,twice:!!r.twice,first:text(r.first),detail:text(r.detail),again:!!r.again,open:!!r.open,help:!!r.help,
   ok:r.ok===true?true:r.ok===false?false:null,order:[0,1,2].includes(r.order)?r.order:1,pair:['12','13','23'].includes(r.pair)?r.pair:''}
  if(n!==34&&o.open&&!(o.first.trim()&&o.detail.trim()&&o.heard&&o.twice))o.help=true
 }
 return out
}
function probeSpec(n,t){
 const s=t.audio||t.q.replace(/<[^>]+>/g,'').trim()
 if(n>=145)return ['На стыке слов слышен /z/?',!/(livres|halls|cartes)/i.test(s)]
 if(!t.audio&&t.ans==='chant')return ['В слове canal есть носовой гласный?',false]
 if(!t.audio&&t.ans==='sac')return ['В слове banc произносится конечная c?',false]
 return ['Есть ли отдельный согласный /n/?',/anne|canal|banane/i.test(s)]
}
function gradeProbe(n,t,f){
 const x=f.trim().toLowerCase()
 if(!['да','нет'].includes(x))return 3
 return (x==='да')===probeSpec(n,t)[1]?1:2
}
function probeLabel(p){return ['прогноз не оценён','прогноз верен','прогноз не совпал','без прогноза'][p]||'без прогноза'}
function probeBox(n,t,e){
 return '<div class="paper" id="probe22"><b>Сначала свой прогноз</b><p>'+probeSpec(n,t)[0]+'</p><div class="actions">'+['Да','Нет','Пока не знаю'].map((s,i)=>'<button class="soft" type="button" onclick="pickProbe(this)" aria-pressed="'+(e.forecast===s)+'">'+s+'</button>').join('')+'</div><small id="probeChosen" role="status">'+(e.forecast?'Вы выбрали «'+esc(e.forecast)+'».':'Сначала выберите ответ здесь, затем откройте варианты задания.')+'</small></div>'
}
function pickProbe(btn){
 const z=queryII();if(z.item.audio&&!z.e.heard){msg('Сначала дослушайте запись.');return}
 if(z.e.revealed)return
 z.e.forecast=btn.textContent
 for(const b of $('probe22').querySelectorAll('button'))b.setAttribute('aria-pressed',b===btn)
 $('probeChosen').textContent='Вы выбрали «'+z.e.forecast+'». Прогноз и ответ проверяются отдельно.'
 save()
}
function probeResult(n,t,e){
 const [q,a]=probeSpec(n,t)
 return q+'<br>Ваш прогноз · '+esc(e.forecast||'—')+(e.ok!==undefined&&e.probe?'<br><b>'+probeLabel(e.probe)+'</b> · '+(a?'да':'нет')+'. '+(e.ok?'Ответ по вариантам верен.':'Ещё раз проверьте ответ по вариантам.'):'')
}

const heardTexts22={
 "212": [
  [
   "Mila et Lila sont à l’hôtel.",
   "Elles ont les cartes.",
   "Les cartes sont sur la table.",
   "Où sont les valises ?",
   "Les valises sont dans le hall.",
   "Elles sont rouges.",
   "Vous avez les sacs ?",
   "Oui, nous avons les sacs."
  ],
  "Что известно о разных вещах? Восстановите смысл, не переводя всё подряд.",
  "Где карты? Какого цвета чемоданы и где они? Что известно о сумках? Указано ли, в какой комнате они лежат?",
  "Карты на столе. Красные чемоданы в холле. Собеседники подтвердили, что сумки у них. Место, где лежат сумки, не названо.",
  "Ведите три цепочки. Ближайшая группа перед Elles sont rouges — les valises. В конце смена vous на nous показывает, кто ответил."
 ],
 "392": [
  [
   "Samedi, Mila peut visiter le musée.",
   "Lila ne peut pas venir samedi.",
   "Dimanche, elles peuvent visiter le musée.",
   "Tu peux venir dimanche ?",
   "Je peux venir dimanche à neuf heures."
  ],
  "Сначала сообщение о подругах, затем две реплики. Почему меняется день?",
  "Кто не может прийти в первый день? Какой день возможен для обеих? Какой час назван в диалоге? Его успели подтвердить?",
  "Мила может посетить музей в субботу, Лила в субботу прийти не может. Воскресенье подходит обеим. Один из собеседников может прийти в девять. Подтверждения времени пока не было.",
  "В ne peut pas отрицается возможность. Причина отсутствия Лилы неизвестна. Je peux сообщает о возможности."
 ],
 "431": [
  [
   "Bonjour !",
   "Tu veux visiter le musée samedi ?",
   "Je veux bien, mais je ne peux pas samedi.",
   "Tu peux venir dimanche ?",
   "Oui, je peux venir dimanche.",
   "À quelle heure ?",
   "Dimanche à dix heures ?",
   "D’accord, à dix heures !",
   "Nous allons visiter le musée dimanche à dix heures."
  ],
  "Какой план останется в силе к концу разговора?",
  "Что предлагали вначале? В чём препятствие? О каком времени договорились? Указано ли, чем занят второй собеседник или где встретятся перед посещением?",
  "Предложили музей в субботу. Желание есть, возможности прийти в субботу нет. Согласовали воскресенье, десять часов. Место встречи перед посещением и причина отказа от субботы не уточняются.",
  "После bien важно дослушать mais. Ответ D’accord закрепляет время. Передайте план одной фразой без текста."
 ],
 "471": [
  [
   "Bonjour !",
   "Vous vous appelez comment ?",
   "Je m’appelle Paul.",
   "Vous habitez où ?",
   "J’habite à Lyon.",
   "Vous avez trente ans ?",
   "Non, j’ai vingt-trois ans.",
   "Est-ce que vous voulez visiter le musée ?",
   "Oui, je veux bien.",
   "Tu veux venir samedi ?",
   "Je veux bien, mais je ne peux pas samedi.",
   "Tu peux venir dimanche ?",
   "Je peux venir dimanche à neuf heures."
  ],
  "Сначала знакомство, затем разговор друзей. Что пришлось исправить в каждой беседе?",
  "Как зовут первого собеседника, где он живёт и сколько ему лет? Какое число было предположением? Во второй беседе укажите день и час, предложенные взамен. Когда сменилось обращение?",
  "У Поля спросили, не тридцать ли ему лет. Ему двадцать три, живёт в Лионе. На предложение посетить музей он отвечает согласием. В другом разговоре суббота не подходит, названо воскресенье в девять. Подтверждения времени нет.",
  "Переход от vous к tu открывает второй диалог. Нельзя заключить, что в нём участвует Поль или что друзья идут в музей. Передайте только факты о Поле от третьего лица."
 ]
}

function labState22(n){
 state.lab22??={}
 return state.lab22[n]??={first:'',detail:'',order:Math.floor(Math.random()*3)}
}
function soundSet22(n,r){
 if(n!==34)return heardTexts22[n][0]
 const list=['fè','?fè'];list.splice(r.order,0,'fé');return list
}
function labWrite22(n,id,field){labState22(n)[id]=field.value;save()}
function refresh22(n,focus){
 save()
 const old=$('labMore22')
 if(!old||screen!==n)return
 old.outerHTML=labBody22(n)
 if(focus)$(focus)?.focus({preventScroll:true})
}
function hearMore22(n,btn){
 const r=labState22(n),second=r.again
 play('list24:'+soundSet22(n,r).join('|'),btn,()=>{
  if(screen!==n||!btn.isConnected||r!==state.lab22[n])return
  if(second)r.twice=true
  r.heard=true;refresh22(n,n===34?'picking22':r.open?null:'labDraft22')
 })
}
function advance22(n,help=false){
 const r=labState22(n)
 if(!r.heard)return
 if(help){halt();r.open=true;r.help=true}
 else if(!r.again){
  if(!r.heard||!r.first.trim()){msg('Дослушайте запись и запишите свою версию.');return}
  r.again=true
 }else{
  if(!r.twice||!r.detail.trim()){msg('Прослушайте ещё раз и укажите, что удалось понять.');return}
  r.open=true
 }
 refresh22(n,r.open?'labKey22':'labPlay22')
}
function pickEar22(pair){
 let r=labState22(34)
 if(!r.heard||r.open)return
 r.pair=pair;r.open=true;r.ok=pair===['23','13','12'][r.order]
 refresh22(34,'labKey22')
}
function resetLab22(n){
 if(n!==34&&!confirm('Начать заново? Обе заметки этой пробы будут заменены пустыми полями.'))return
 halt()
 const ord=labState22(n).order
 delete state.lab22[n]
 labState22(n).order=(ord+1+Math.floor(2*Math.random()))%3
 refresh22(n,'labPlay22')
}

function labBody22(n){
 const r=labState22(n),listen='<div class="actions"><button class="audio" type="button" id="labPlay22" data-study-blind onclick="hearMore22('+n+',this)">▷　'+(r.open||r.heard?'Послушать ещё раз':'Слушать')+'</button></div>'
 let html=''
 if(n===34){
  html='<p>Три коротких слога. В каких двух гласный одинаковый? Запомните номера, считая с единицы. Текст откроется после ответа.</p>'+listen
  if(!r.open&&r.heard)html+='<div class="actions" id="picking22" tabindex="-1">'+['12','13','23'].map(k=>'<button class="soft" onclick="pickEar22(\''+k+'\')">'+k[0]+' и '+k[1]+'</button>').join('')+'</div>'
  if(r.open){
   const pair=['23','13','12'][r.order]
   html+='<div id="labKey22" tabindex="-1" class="note '+(r.ok?'ok':'')+'"><b>'+(r.help?'С текстом':r.ok?'Верно':'Сравните ещё раз')+'</b><p>'+soundSet22(n,r).map((x,i)=>(i+1)+'. '+(x==='fé'?'fé /fe/':'fè /fɛ/')).join('　')+'</p><p>В позициях '+pair[0]+' и '+pair[1]+' слышно более открытое /ɛ/. Чуть опустите нижнюю челюсть. Для /e/ рот прикрыт сильнее. По одному /ɛ/ Вы не решите, писать è или ê. Уточните написание по слову. Сравните père и fête.</p></div>'
  }
 }else{
  const [lines,main,extra,answer,reason]=heardTexts22[n]
  html='<p>'+main+'</p><small>Новая последовательность знакомых реплик. Можно ответить по-русски. Обе заметки остаются у Вас, оценку Вы даёте сами.</small>'
  if(r.again||r.open)html+='<div class="note"><b>Общий смысл · Ваша версия</b><p>'+esc(r.first||'—')+'</p></div><p>'+extra+'</p>'
  html+=listen

  if(r.open){
   html+='<div class="note" tabindex="-1" id="labKey22"><b>'+(r.help?'Разбор с опорой':'Детали · Ваша версия')+'</b><p>'+esc(r.detail||'—')+'</p><b>Сверьте смысл</b><p>'+answer+'</p><p>'+reason+'</p></div><details><summary>Посмотреть французский текст</summary><ol lang="fr">'+lines.map((l,i)=>'<li>'+(n===471&&i===9?'<small lang="ru">Второй разговор</small><br>':'')+esc(l)+'</li>').join('')+'</ol></details>'
  }else if(r.again?r.twice:r.heard){
   const k=r.again?'detail':'first'
   html+='<label class="book-field">'+(r.again?'Детали и недостающие сведения':'Ваше первое впечатление')+'<textarea id="labDraft22" maxlength="600" rows="3" oninput="labWrite22('+n+',\''+k+'\',this)">'+esc(r[k])+'</textarea></label><button class="btn" onclick="advance22('+n+')">'+(r.again?'Сверить смысл':'К деталям · второй проход')+'</button>'
  }else html+='<small>Дослушайте до конца, чтобы открыть поле для ответа.</small>'
 }
 return '<div id="labMore22">'+html+'<div class="actions">'+(r.open?'<button class="soft" onclick="resetLab22('+n+')">'+(n===34?'Сменить порядок':'Начать заново')+'</button>':!r.heard?'':'<button class="link" onclick="advance22('+n+',true)">Показать разбор с опорой</button>')+'</div></div>'
}
function listeningLab(n){
 if(n===34||Object.hasOwn(heardTexts22,n)){
  const r=labState22(n)
  return '<details class="listenExtra22" '+((r.again||r.first)&&!r.open?'open':'')+'><summary>'+(n===34?'На слух · сравните три гласных':'Аудирование · от общего смысла к деталям')+'</summary>'+labBody22(n)+'</details>'
 }
 return ''
}
function labProgress22(){
 const lines=Object.entries(state.lab22||{}).filter(([n,r])=>r.heard||r.open).map(([n,r])=>'<button class="journal" onclick="go('+n+')">С. '+n+' · '+(r.help?'разбор с опорой':!r.open?'проба начата':n==='34'?(r.ok?'пара определена':'ещё раз сравните гласные'):'две заметки · самопроверка')+'</button>')
 return lines.length?'<details><summary>Дополнительные слуховые пробы</summary>'+lines.join('')+'</details>':''
}

