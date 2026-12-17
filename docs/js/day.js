// Новые задания используют текущий учебный профиль. Они не переписывают
// результаты первого урока, отложенной проверки, словаря или БЛИЦА.
import {audioCatalog as audio} from './content.js';
import {dayPlan,dayStep,programs,plannedMinutes,practiceOffer} from './day-content.js';
import {evaluateReply,normaliseTurn,replyResult} from './lesson.js';
import {verdict,verdictTitle,focusVerdict,answerRows} from './feedback.js';

const french = x => x.normalize('NFC').toLocaleLowerCase('fr').replace(/[’‘ʼ]/gu,"'")
  .replace(/[.!?…\s]+$/u,'').replace(/\s*,\s*/gu,' ').replace(/\s+/gu,' ').trim();
const unknown={state:'self',title:'Самопроверка · без оценки',note:'Такую формулировку я не могу надёжно оценить. Сверь намерение и слова с примером. Несовпадение не означает ошибку.'};
const correct={state:'correct',title:'Засчитано',goal:true,target:true};
const alternate={...correct,target:false,title:'Смысл засчитан: другой способ сказать',note:'Смысл подходит. Именно оборот из образца ты здесь не проверял.'};
const changed=note=>({state:'nuance',title:'Не засчитано: смысл изменился',note});
function assessLine(t,text){
  if(t.scene){
    const a=evaluateReply(text,t.scene);
    const parts=normaliseTurn(text).match(/^je (la|une) cherche (pharmacie|boulangerie)$/u);
    if(parts){
      const wrong=parts[1]!== (t.scene.intent==='any'?'une':'la');
      return {state:'incorrect',title:'Не засчитано: порядок слов'+(wrong?' и артикль':''),
        note:'Когда называешь место, поставь артикль прямо перед названием, после Je cherche.'};
    }
    return {...replyResult({...a,text}),goal:a.goal===true,target:a.kind==='model'};
  }
  // Намеренно узкие списки. Не отрезаем merci: именно оно может быть целью.
  const q=french(text), word=t.noun;
  if(q===french(t.model))return correct;
  if(t.key==='which'){
    if(["laquelle s'il vous plaît","laquelle s'il vous plait","laquelle svp","pardon laquelle","laquelle exactement"].includes(q))return correct;
    if(['quelle '+word,'vous cherchez quelle '+word,'quelle '+word+' cherchez-vous','de quelle '+word+' parlez-vous','vous parlez de quelle '+word].includes(q))return alternate;
    if(q==='lequel')return {state:'incorrect',title:'Не засчитано: род слова',note:'И pharmacie, и boulangerie женского рода. Lequel подходит для существительного мужского рода.'};
    if(q===french(audio.near.fr))return changed('Ты предлагаешь место, а здесь важно узнать адрес заказа.');
  }
  if(t.key==='near'){
    if(['il y en a une à côté','il y en a une juste à côté','il y en a une juste ici','il y en a une pas loin'].includes(q))
      return {...correct,title:'Засчитано: другой способ указать близость',note:'Оборот Il y en a une сохранён. Сравни, как меняется конец реплики.'};
    if(['il y a une '+word+' tout près','il y a une '+word+' à côté','il y a une '+word+' juste à côté',"il y a une "+word+" près d'ici"].includes(q))return alternate;
    if(['il y en a une tout pres','il y en a une tout prêt'].includes(q))return {state:'nuance',title:'Без зачёта: проверь написание',note:'Для «рядом» нужно près с è. Сравни конец предложения.'};
    if(q==='il y en a tout près')return {state:'nuance',title:'Близость понятна, количество не названо',note:'Так можно сказать. В этом задании нужно ещё показать, что рядом есть одна. Сравни с вариантом ниже.'};
    if(q==='laquelle')return changed('Так можно переспросить. Но посетитель не выбирал адрес, а ты уже знаешь, что искомое место рядом.');
  }
  if(['yes','no'].includes(t.key)){
    const first=t.key==='yes'?'oui':'non', other=first==='oui'?'non':'oui';
    if([first+' merci beaucoup','merci '+first,first+' merci à vous'].includes(q))return correct;
    if([first+" c'est gentil",first+" c'est très gentil",first+" merci c'est gentil"].includes(q))return alternate;
    if(q===first)return {state:'nuance',title:'Решение понятно, благодарность не выражена',note:'Согласие или отказ есть. Добавь короткое merci. Здесь важна и вежливость.'};
    if([other,other+' merci','merci '+other,other+' merci beaucoup'].includes(q))return changed('Получилось противоположное решение. Сравни первое слово.');
  }
  if(t.type==='build')return {state:'incorrect',title:'Не засчитано: проверь порядок частей',note:'Сравни собранный ответ с репликой по частям.'};
  return unknown;
}
export function assessDay(t,a){
  const {text}=a;
  if(a.kind==='skip')return {state:'skip',title:'Пропуск · без оценки',note:'Пример открыт без самостоятельного ответа.'};
  if(t.type==='say')return {state:'self',title:'Самопроверка · без оценки',note:'Мы не записывали и не оценивали твою речь. Сверь смысл и послушай ритм.'};
  let result;
  if(t.type==='choice'){
    result=text===t.model?correct:t.lang==='ru'?
      {state:'incorrect',title:'Не засчитано: проверь смысл ситуации'}:changed(t.reasons?.[t.options.indexOf(text)]);
  }else result=assessLine(t,text);
  if(t.id==='pointing'&&text===audio.which.fr)
    result={state:'nuance',title:'Так спросить можно · цель не показана',note:'Это нормальный вопрос, но он не уточняет, о твоей ли отметке говорит гость.'};
  if(t.type==='edit'&&t.id==='bread'&&text===audio.seekKnown.fr)
    result=changed('Ты всё ещё ищешь аптеку, теперь конкретную. А нужен хлеб. Замена артикля не меняет заведение.');
  if(t.type==='build'&&t.scene&&result.state==='self')
    result={state:'incorrect',title:'Не засчитано: проверь состав и порядок',note:'Начни с того, кто действует, потом назови действие и место с артиклем.'};
  if(!a.read&&!a.retry&&!a.aid&&!a.support&&(!t.listen||a.heard))return result;
  const qualifier=a.retry?'повторная попытка':a.read?'по тексту, не на слух':a.support?'после разбора':t.listen&&!a.heard?'без прослушивания':'с опорой';
  return {...result,state:result.goal?'nuance':result.state,assisted:!!result.goal,qualifier,
    title:result.goal?'Подходит · без самостоятельного зачёта':result.title};
}

const btn=(id,text,cls='secondary',attributes='')=>'<button type="button" class="'+cls+'" data-day="'+id+'" '+attributes+'>'+text+'</button>';
const link=(r,label,cls='secondary')=>'<a class="'+cls+'" href="#/'+r+'">'+label+'</a>';
const group=(...children)=>'<div class="actions">'+children.join('')+'</div>';
const shell=(body)=>'<article class="day panel">'+body+'<p role="alert" hidden data-daily-alert></p></article>';
const header=(tag,title)=>'<header><p class="eyebrow">'+tag+'</p><h1 tabindex="-1">'+title+'</h1></header>';
const sentence=(ctx,id,marks)=>'<div class="day-sample">'+answerRows({model:audio[id].fr,modelLabel:'Ещё одна реплика',modelMarks:marks})+
  '<p>'+ctx.esc(audio[id].ru)+'</p>'+ctx.audio(id,{transcript:false})+'</div>';

function taskNote(t,answer){
  const marks=t.marks??(t.scene?['une','la']:[]);
  const result=assessDay(t,answer);
  const highlight=t.id==='bread'?
    [...(!answer.text.includes('une ')?['une','la']:[]),...(!answer.text.includes('boulangerie')||result.goal?['pharmacie','boulangerie']:[])]:
    result.goal&&!result.target?[]:marks;
  return verdict({...result,answer:answer.text,lang:t.lang??'fr',marks:highlight,
    model:french(answer.text)===french(t.model)?'':t.model,modelMarks:highlight,
    modelLabel:t.type==='say'?'Сверь с образцом':'Подходящий вариант'});
}
function explanation(ctx,t,answer,action=''){
  let material='';
  if(t.listen)material+='<div class="day-sample"><span class="meta">В записи</span><p class="day-speech" lang="fr">'+ctx.esc(audio[t.listen].fr)+'</p><p>'+ctx.esc(audio[t.listen].ru)+'</p>'+ctx.audio(t.listen,{transcript:false})+'</div>';
  if(t.sample)material+='<div class="day-sample">'+(t.model===audio[t.sample].fr?'':'<p class="day-speech" lang="fr">'+ctx.esc(audio[t.sample].fr)+'</p>')+
    '<p>'+ctx.esc(audio[t.sample].ru)+'</p>'+ctx.audio(t.sample,{transcript:false})+'</div>';
  if(t.compare)material+=sentence(ctx,t.compare,t.marks);
  return '<section class="day-review">'+taskNote(t,answer)+
    '<p class="day-reason">'+ctx.esc(t.why)+'</p>'+action+material+'</section>';
}
function summary(ctx,data,name){
  const pack=programs[name], run=dayStep(data,name).run;
  const end=pack.tasks.filter(t=>t.blind);
  const outcomes=end.map(t=>({t,a:run.answers[t.id],r:assessDay(t,run.answers[t.id])}));
  return '<section class="day-total"><h2>'+ctx.esc(pack.title)+'</h2>'+
    (end.length?'<p>Две новые ситуации. Здесь важны твои первые ответы, не время.</p>':'<p>Дополнительная практика завершена. Она не заменяет проверку.</p>')+
    outcomes.map(({t,a,r})=>{
      const independent=r.goal&&!a.aid&&!a.read&&!a.retry&&!a.support;
      const stamp=independent?'✓ Самостоятельно'+(r.target?'':' · другой способ'):r.state==='self'?'? Сверить самостоятельно':'↻ Ещё потренировать';
      return '<details><summary><span class="day-stamp" data-pass="'+!!independent+'">'+stamp+'</span> · '+ctx.esc(t.title)+'</summary><p>'+ctx.esc(t.situation)+'</p>'+explanation(ctx,t,a)+'</details>';
    }).join('')+
    '<details><summary>Разобрать пройденные задания</summary>'+pack.tasks.filter(t=>!t.blind).map(t=>
      '<details><summary>'+ctx.esc(t.title)+'</summary><p>'+ctx.esc(t.situation)+' '+ctx.esc(t.task)+'</p>'+taskNote(t,run.answers[t.id])+'<p>'+ctx.esc(t.why)+'</p></details>').join('')+'</details></section>';
}
function finished(ctx,data,plan,extra){
  const offer=plan.extra?link('extra',plan.resume==='extra'?'Продолжить · '+programs[plan.extra].title:'Ещё '+plannedMinutes(plan.extra)+' мин · '+programs[plan.extra].title):'';
  const summaryText=extra?'Дополнительная практика завершена':plan.title;
  return shell(header('Занятие дня · '+plan.day,summaryText)+'<p>'+ctx.esc(plan.lead)+'</p>'+
    (plan.day===1?'<p class="meta">Проверка откроется '+ctx.esc(data.lesson.dueDate)+' по местному календарю.</p>':'')+
    summary(ctx,data,plan.name)+group(link('','Завершить','primary'),offer,link('blitz','Блиц','quiet'))+
    (plan.day===2?'<details><summary>Итог прогулки</summary>'+summary(ctx,data,'street')+'</details>':'')+
    ['streetPlus','deskPlus'].filter(k=>dayStep(data,k).finished).map(k=>'<details><summary>'+programs[k].title+'</summary>'+summary(ctx,data,k)+'</details>').join(''));
}

function buildControls(ctx,t,draft){
  if(t.type==='edit'){
    const parts=(draft||t.initial).split(/([\p{L}]+)/gu);
    const text=parts.map(word=>{
      const index=t.toggle.findIndex(z=>z.includes(word));
      return index<0?ctx.esc(word):btn('edit',ctx.esc(word),'day-toggle','data-at="'+index+'" aria-label="Заменить '+ctx.esc(word)+'"');
    }).join('');
    return '<div class="day-edit" lang="fr">'+text+'</div>';
  }
  const chosen=draft?draft.split('|'):[];
  return '<div class="day-build" aria-live="polite">'+(chosen.length?chosen.map(id=>'<span lang="fr">'+ctx.esc(t.tiles[Number(id)])+'</span>').join(' '):'Здесь появится твоя фраза')+'</div>'+
    '<div class="day-tiles">'+t.tiles.map((word,i)=>btn('add',ctx.esc(word),'secondary','lang="fr" data-at="'+i+'" '+(chosen.includes(String(i))?'disabled':''))).join('')+'</div>'+
    group(btn('undo','Убрать последнее','quiet',chosen.length?'':'disabled'),btn('clear','Сначала','quiet',chosen.length?'':'disabled'));
}
function controls(ctx,t,run){
  const draft=run.draft??'';
  let panel='';
  if(t.type==='choice'){
    panel='<div class="day-choices">'+t.options.map((word,i)=>btn('pick',ctx.esc(word),'secondary','lang="'+(t.lang??'fr')+'" data-at="'+i+'"')).join('')+'</div>';
  }else if(t.type==='say'){
    panel='<p class="meta">Вслух или про себя. Микрофон не нужен.</p>'+group(btn('say','Сверить после попытки','primary'),btn('skip','Нужен образец','quiet'));
  }else{
    const field=t.type==='write'?'<label for="day-answer">Твоя реплика</label><textarea id="day-answer" rows="2" maxlength="280" lang="fr" autocomplete="off" spellcheck="false">'+ctx.esc(draft)+'</textarea><p class="meta" data-day-writing></p>':
      '<div data-day-construct>'+buildControls(ctx,t,draft)+'</div>';
    panel=field+group(btn('answer',t.blind?'Сохранить ответ':'Проверить','primary'),btn('skip','Пропустить','quiet'));
  }
  if(!t.listen)return panel;
  const hasEvidence=run.heard||run.read;
  return ctx.audio(t.listen,{transcript:false})+
    (run.read?'<div class="day-read"><p lang="fr">'+ctx.esc(audio[t.listen].fr)+'</p><p class="meta">По тексту · без зачёта на слух</p></div>':'')+
    group(run.read?'':btn('read','Прочитать без аудио','quiet'),btn('skip','Пропустить','quiet'))+
    '<p data-hearing class="meta" role="status">'+(!hasEvidence?'Дослушай запись до конца или открой текст.':'')+'</p>'+
    '<fieldset class="day-listen" '+(hasEvidence?'':'disabled')+'><legend class="sr-only">Выбери ответ</legend>'+panel+'</fieldset>';
}
function view(ctx,data,name){
  const {run,index,task:t}=dayStep(data,name);
  const pack=programs[name], length=pack.tasks.length, answer=run.answers[t.id], last=index===length-1;
  const post=t.blind&&last, pair=pack.tasks.filter(x=>x.blind);
  const tag=(pack.extra?'Дополнительно':'День 0'+pack.day)+' · '+(index+1)+' из '+length;
  const completed=index+(answer?1:0);
  let body=header(tag,post&&answer?'Разбор двух ситуаций':t.title)+'<progress value="'+completed+'" max="'+length+'" aria-label="Завершено заданий в этой части: '+completed+' из '+length+'"></progress>';
  if(answer){
    const outcomes=post?pair:[t];
    if(post)body+='<ol class="day-pair" tabindex="-1" aria-label="Ответы в двух ситуациях">'+outcomes.map(item=>
      '<li>'+ctx.esc(item.title)+verdictTitle(assessDay(item,run.answers[item.id]),true)+'</li>').join('')+'</ol>'+group(btn('next','К итогу','primary'));
    const retry=!t.blind&&t.type!=='say'&&!answer.retry&&!assessDay(t,answer).goal;
    const controls=post?'':group(btn('next',last?'К итогу':'Дальше','primary'),retry?btn('retry','Попробовать ещё раз'):'');
    body+=outcomes.map((item,i)=>'<section>'+((i||post)?'<h2>'+(i+1)+'. '+ctx.esc(item.title)+'</h2><p>'+ctx.esc(item.situation)+'</p>':'')+
      explanation(ctx,item,run.answers[item.id],controls)+group(btn('ai','Разобрать с ИИ','quiet','data-task="'+item.id+'"'))+'</section>').join('');
  }else{
    if(t.blind)body+='<p class="day-ribbon" role="status">'+(last?'Первый ход сохранён. После ответа увидишь обе реплики.':'Две новые ситуации без подсказок. Разбор откроется после обеих.')+'</p>';
    if(run.retry)body+='<p class="day-ribbon">Повторная попытка · без самостоятельного зачёта.</p>';
    if(t.map)body+='<figure><img src="./art/'+t.map.src+'.svg" width="432" height="184" alt="Две аптеки, обведена точка справа внизу"><figcaption>'+ctx.esc(t.map.caption)+'</figcaption></figure>';
    body+='<p class="day-context">'+ctx.esc(t.situation)+'</p><h2 class="day-question">'+ctx.esc(t.task)+'</h2>'+controls(ctx,t,run);
  }
  return shell(body+'<footer>'+link('route','К маршруту','quiet')+'<span class="meta">'+ctx.esc(pack.title)+'</span></footer>');
}

export function renderDay(root,ctx,{extra=false,walkSummary=false}={}){
  const data=ctx.state(), plan=dayPlan(data,ctx.today());
  if(plan.route!=='day'||(extra&&!plan.summary)||(walkSummary&&!dayStep(data,'street').finished)){
    root.innerHTML=shell(header('Занятие дня',plan.title)+'<p>'+ctx.esc(plan.detail)+'</p>'+group(link(plan.route,plan.action,'primary')));
    return;
  }
  if(walkSummary&&plan.day===2){
    root.innerHTML=shell(header('День 01 · Итог','Прогулка завершена')+
      '<p>Ты попросил о помощи в новых ситуациях. Теперь можно поменяться ролями и помочь гостю самому.</p>'+
      summary(ctx,data,'street')+
      group(link('day',plan.summary?'К итогу смены':plan.action,'primary'),link('','На главную','quiet')));
    return;
  }
  const name=extra?plan.extra:plan.name;
  if((plan.summary&&(!extra||walkSummary))||!name){
    root.innerHTML=finished(ctx,data,plan,extra);
    return;
  }
  const step=dayStep(data,name), {run,task:t}=step, current=run.answers[t.id];
  root.innerHTML=view(ctx,data,name);
  const host=root.querySelector('.day');
  let draft=run.draft??'', busy=false, stale=false;
  const warn=message=>{
    const alert=host.querySelector('[data-daily-alert]');
    alert.hidden=false;alert.textContent=message;
    alert.scrollIntoView({block:'nearest'});
  };
  const redraw=(showAnswer=false)=>{
    if(!host.isConnected)return;
    ctx.refresh();
    const pair=root.querySelector('.day-pair');
    if(pair&&showAnswer){
      pair.focus({preventScroll:true});
      root.querySelector('h1').scrollIntoView({block:'start'});
      document.getElementById('announce').textContent=pair.innerText;
      return;
    }
    const mark=root.querySelector('.day-review .verdict');
    if(showAnswer&&mark&&focusVerdict(mark)){
      const live=document.getElementById('announce');
      if(live&&!live.textContent)live.textContent=mark.closest('.day-review').querySelector('.day-reason')?.textContent??'';
      return;
    }
    const title=root.querySelector('h1');
    title?.focus({preventScroll:true});
    title?.scrollIntoView({block:'start'});
  };
  const save=async(change,previous,meta)=>{
    let changed=false;
    try{
      await ctx.update(d=>{
        const p=dayPlan(d,ctx.today());
        if(p.route!=='day'||(extra?(!p.summary||practiceOffer(d,p.day)?.name!==name):p.name!==name))return;
        const now=dayStep(d,name);
        if(now.task?.id!==t.id||!!now.run.answers[t.id]!==!!current||
          !!now.run.retry!==!!run.retry||(previous!==undefined&&(now.run.draft??'')!==previous))return;
        const day=d.practice.daily??={v:1,runs:{}};
        const next=day.runs[name]??={answers:{}};
        change(next);changed=true;
      },meta);
      if(!changed&&host.isConnected){
        stale=true;
        warn('Задание изменилось в другой вкладке или наступил новый день. Скопируй свой текст и открой занятие заново.');
        host.querySelector('[data-daily-alert]').append(' ');
        const open=document.createElement('a');open.href='#/';open.textContent='На главную';
        host.querySelector('[data-daily-alert]').append(open);
      }
      return changed;
    }catch{
      warn('Не удалось сохранить изменение. Оставь страницу открытой и повтори попытку.');
      return false;
    }
  };
  const field=host.querySelector('#day-answer');
  field?.addEventListener('input',async()=>{
    if(stale||busy)return;
    const baseline=draft, value=field.value, label=host.querySelector('[data-day-writing]');
    draft=value;
    label.textContent='Сохраняю…';
    const ok=await save(next=>{next.draft=value;},baseline,
      {draft:{scope:'daily',name,id:t.id,retry:!!run.retry,value,baseline}});
    if(!host.isConnected||draft!==value)return;
    label.textContent=ok?(ctx.persistent?.()?'Черновик сохранён':'Только в этой вкладке'):'Черновик не сохранён.';
  });
  host.addEventListener('audio-evidence',async e=>{
    if(stale||current||!t.listen||e.detail.id!==t.listen||e.detail.kind!=='ended')return;
    if(await save(next=>{next.heard=true;})&&host.isConnected){
      host.querySelector('fieldset').disabled=false;
      host.querySelector('[data-hearing]').textContent=run.read?'':'Запись закончилась. Можно ответить.';
    }
  });
  host.addEventListener('click',async e=>{
    const el=e.target.closest('[data-day]');
    if(!el||busy||stale)return;
    const {day:act,at}=el.dataset;
    if(act==='ai'){
      const item=programs[name].tasks.find(x=>x.id===el.dataset.task);
      ctx.prompt({topic:item.title,context:item.situation,task:item.task,construction:item.model,mode:'dialogue',attempt:run.answers[item.id]?.text});
      return;
    }
    busy=true;
    try{
      if(['edit','add','undo','clear'].includes(act)){
        const ids=draft?draft.split('|'):[];
        let value;
        if(act==='edit'){
          const [x,y]=t.toggle[Number(at)], initial=draft||t.initial;
          value=initial.includes(x)?initial.replace(x,y):initial.replace(y,x);
        }else{
          if(act==='add'&&!ids.includes(at))ids.push(at);
          if(act==='undo')ids.pop();
          value=act==='clear'?'':ids.join('|');
        }
        // Only show a completed move once its IDB transaction committed.
        const box=host.querySelector('[data-day-construct]');
        const lock=host.querySelectorAll('button[data-day]:not(:disabled)');
        lock.forEach(b=>b.disabled=true);
        box.setAttribute('aria-busy','true');
        const saved=await save(next=>{next.draft=value;},draft);
        lock.forEach(b=>b.disabled=false);
        box.removeAttribute('aria-busy');
        if(!saved||!host.isConnected)return;
        draft=value;
        box.innerHTML=buildControls(ctx,t,draft);
        const target=act==='edit'?box.querySelector('[data-at="'+at+'"]'):box.querySelector('button:not(:disabled)');
        target?.focus({preventScroll:true});
        return;
      }
      if(act==='read'){
        if(await save(next=>{next.read=true;}))redraw();
        return;
      }
      if(act==='next'&&current){
        if(await save(next=>{next.answers[t.id].done=true;})){
          const updated=ctx.state();
          if(extra&&dayStep(updated,name).finished)ctx.go('day');
          else if(name==='street'&&dayStep(updated,name).finished&&dayPlan(updated,ctx.today()).name==='desk')ctx.go('walk-summary');
          else redraw();
        }
        return;
      }
      if(act==='retry'&&current&&!t.blind&&!current.retry){
        if(await save(next=>{
          next.retry=true;
          next.first=current.text;
          if(t.type==='write')next.draft=current.text;
          delete next.answers[t.id];
        }))redraw();
        return;
      }
      if(current||!['say','skip','answer','pick'].includes(act))return;
      let text='';
      if(act==='pick')text=t.options[Number(at)];
      if(act==='answer'){
        text=t.type==='edit'?draft||t.initial:t.type==='build'?draft.split('|').filter(Boolean).map(i=>t.tiles[Number(i)]).join(' '):field.value.trim();
        if(!text){
          warn(t.type==='build'?'Выбери части фразы или пропусти задание.':'Напиши реплику или пропусти задание.');field?.focus();return;
        }
      }
      if(t.listen&&act!=='skip'&&host.querySelector('fieldset').disabled)return;
      const hold=!!t.blind&&step.index<programs[name].tasks.length-1;
      if(field)field.readOnly=true;
      if(await save(next=>{
        next.answers[t.id]={text,kind:act,done:hold,read:!!next.read,heard:!!next.heard,aid:!!next.aid,
          retry:!!next.retry,...(next.retry?{first:next.first}:{})};
        for(const k of ['retry','first','draft','heard','read'])delete next[k];
        if(!hold)delete next.aid;
      },draft))redraw(!hold);
      else if(field)field.readOnly=false;
    }finally{busy=false;}
  });
}
