'use strict'
// Указатели к действующей книге. Никаких собственных попыток или отметок о чтении.
const lessonGuide=(()=>{
  function goal(u){
    const [aim,ready]=lessonAims[u], source=lessonAnchor[u]
    const link=source&&!bookRoute.preview?'<button type="button" class="link recall-page" onclick="go('+source+',false,\'recall\')">Вспомнить · с. '+source+' · '+esc(title[source])+'</button>':''
    return '<div class="lesson-intent"><p><b>Цель урока</b> '+esc(aim)+'</p><p><b>'+(u===1?'Для начала':'Перед занятием')+'</b> '+esc(ready)+'</p>'+link+'</div>'
  }
  function backToBook(n){
    const u=unit(n), due=dueList()
    const status=tasks.includes(n)||n===23||n===52?exerciseStatus2111(n):''
    return '<section class="pro-mark" aria-label="Закладка"><div><small>Ваша закладка · Глава '+chap(n).no+' · Урок '+u+' · Шаг '+(n-starts[u]+1)+' из '+(starts[u+1]-starts[u])+'</small>'+
      '<b>'+esc(title[n])+'</b><p>'+esc(lessonAims[u][0])+'</p>'+(status?'<small>'+esc(status)+'</small>':'')+'</div>'+
      '<div class="return-actions"><button class="btn" onclick="resumeBookmark()">Продолжить · с. '+n+' <span aria-hidden="true">→</span></button>'+
      (due.length?'<button class="link" onclick="go(\'review\')">Повторить сегодня · '+due.length+'</button>':'')+'</div></section>'
  }
  function practice(){
    const due=dueList()
    if(due.length)return '<button class="link review-now" onclick="go(\'review\')">Повторить сегодня · '+due.length+' →</button>'
    if(availableII().length)return '<button class="link review-now" onclick="go(\'review\')">Повторить пройденное по урокам →</button>'
    return ''
  }
  function sample(view,n){
    const q=s=>view.querySelector(s)
    if(n===1){
      const grid=q('.alphabet')
      // Оставляем все 26 букв, а три первых образца можно услышать без поиска по сетке.
      const row=document.createElement('div')
      row.className='first-sounds'
      row.innerHTML=[0,12,8].map(i=>aud(alphabet[i],alphabet[i]+' '+alphabet[i].toLowerCase())).join('')
      for(const [i,b] of Array.from(row.children).entries()){
        const index=[0,12,8][i]
        b.setAttribute('aria-label','Слушать название буквы '+alphabet[index])
        b.onclick=()=>{pickLetter(index);play(alphabet[index],b)}
      }
      const intro=grid.parentElement.querySelector('.options + p + p')
      intro.innerHTML='Для первого слова понадобятся три буквы. Послушайте их названия по очереди и повторите вслух. Затем найдите эти буквы в алфавите.'
      intro.after(row)
      for(const i of [0,12,8])grid.children[i].classList.add('first-letter')
    }
    if(n===3){
      const row=q('.options + p + .actions')
      row.firstElementChild.insertAdjacentHTML('afterend',aud('m','Звук /m/'))
      row.previousElementSibling.insertAdjacentHTML('beforeend',' Повторите каждую запись. Когда смыкаются губы?')
    }
    if(n===4){
      const p=q('.options + p')
      p.insertAdjacentHTML('beforeend',' Прежде чем выбрать ответ, протяните этот звук отдельно. Что делают губы?')
      const note=q('.paper .note.wrong')
      if(note)note.insertAdjacentHTML('afterend','<div class="actions compare-m"><b>Сравните на слух</b>'+aud('M','Имя M')+aud('m','Звук /m/')+'</div>')
    }
    if(n===5){
      const art=q('.pro-scene'), facts=q('.facts')
      facts.children[1].querySelector('b').className='phon'
      facts.children[1].querySelector('b').lang='fr-fonipa'
      if(art)q('.paper').after(art)
      facts.insertAdjacentHTML('afterend','<p class="read-key">В письме нужны три буквы. Между косыми чертами мы записали, что слышим. «Друг» передаёт смысл слова. Закройте ладонью среднюю часть и произнесите слово слитно, глядя только на буквы.</p>')
    }
    if([10,13,17].includes(n))observe(view,n)
    if(n===14)q('.grid2').insertAdjacentHTML('afterend','<p class="listen-for">Послушайте имя отдельно и в составе фразы ниже. На каком слоге голос задержался во второй раз?</p>')
    if(n===15||n===20||n===22){
      const prop=q('.options')
      // Темп нужен при сверке с записью. До неё ставим само задание первым.
      q('#written').closest('.board').after(prop)
      prop.querySelector('.kind-name').textContent='Звук для сверки'
      prop.querySelector('span').textContent='Темп'
      prop.classList.add('writing-options')
    }
    if(n===56)columnPractice(q('.table24'))
    if(n===386){
      const [,word,phrase]=view.querySelectorAll('.part24 > .example24')
      word.classList.add('pair-start')
      word.querySelector('.reader-label').textContent='Слово'
      phrase.classList.add('pair-end')
      phrase.insertAdjacentHTML('afterbegin','<div class="reader-label">То же действие с предметом</div>')
    }
  }
  // Ученик уже умеет соединять звуки и наблюдать за артикуляцией.
  // Сохраняем иллюстрации и полный разбор, отделяем от вопроса готовый вывод.
  function observe(view,n){
    const pair=view.querySelector('.grid2')
    const task=view.querySelector('.choice').closest('.paper')
    const explanation=document.createElement('div')
    explanation.className='after-choice'
    const before=state.first[n]===undefined&&!state.aid[n]
    if(n===10){
      explanation.append(pair.nextElementSibling)
      pair.before(hint('Сравните два порядка. На /l/ кончик языка касается бугорков за верхними зубами. Скажите каждый пример медленно и заметьте момент касания.'))
    }
    if(n===13){
      const sound=pair.querySelectorAll('.phon')[1]
      if(before)sound.remove()
      explanation.append(pair.nextElementSibling,view.querySelector('.pro-scene'))
      pair.before(hint('Вспомните, как Вы читали слог li. Теперь послушайте ta и lit. Отметьте пальцем каждый звук. Число букв и число звуков могут различаться.'))
    }
    if(n===17){
      const start=pair.previousElementSibling
      explanation.append(start,task.previousElementSibling)
      pair.before(hint('Подготовьтесь произнести знакомый /m/. Теперь на мгновение задержите воздух без голоса и выпустите его через рот, переходя к /a/. Получится pa. Послушайте оба слога и повторите перед зеркалом. Сравните движение губ и начало голоса.'))
      const labels=pair.querySelectorAll('.cell b')
      if(before){
        labels[0].textContent='Знакомый слог'
        labels[1].textContent='Новый слог'
      }
    }
    if(before){
      const help=document.createElement('button')
      help.className='link observe-help'
      help.type='button'
      help.textContent='Открыть разбор с подсказкой'
      help.onclick=()=>{
        aidPageBook(n);render(false)
        const block=root.querySelector('.after-choice')
        if(block){block.tabIndex=-1;block.focus()}
      }
      task.after(help)
    }else task.after(explanation)
    function hint(text){const p=document.createElement('p');p.textContent=text;return p}
  }
  // Самопроверка на знакомой таблице. Скрытый текст также убирается из дерева доступности.
  function columnPractice(box){
    const table=box.querySelector('table')
    const before=box.previousElementSibling.previousElementSibling
    before.classList.add('table-intro')
    before.previousElementSibling.classList.add('table-instruction')
    box.nextElementSibling.classList.add('table-rule')
    table.setAttribute('aria-label','Настоящее время · parler и lire')
    const cells=Array.from(table.tBodies[0].rows,row=>row.cells[2])
    const control=document.createElement('button')
    control.type='button'
    control.className='link hide-column'
    control.setAttribute('aria-controls','recall-lire')
    table.id='recall-lire'
    const label='Закрыть формы lire и вспомнить'
    control.textContent=label
    const examples=cells.map(td=>{
      const form=document.createElement('span'), reveal=document.createElement('button')
      form.append(...td.childNodes)
      form.lang='fr'
      reveal.type='button'; reveal.textContent='Сверить'; reveal.hidden=true
      reveal.setAttribute('aria-label','Сверить форму для «'+td.parentElement.cells[0].textContent+'»')
      td.append(form,reveal)
      reveal.onclick=()=>{
        reveal.hidden=true;form.hidden=false
        form.tabIndex=-1;form.focus()
        if(examples.every(x=>!x.form.hidden))control.textContent=label
      }
      return {form,reveal}
    })
    control.onclick=()=>{
      const hide=examples.every(x=>!x.form.hidden)
      for(const {form,reveal} of examples){form.hidden=hide;reveal.hidden=!hide}
      control.textContent=hide?'Открыть все формы lire':label
    }
    const tools=document.createElement('div')
    tools.className='table-recall'
    tools.append(control)
    box.before(tools)
    const parent=box.nextElementSibling
    const wrap=document.createElement('details')
    wrap.className='explain-forms'
    wrap.innerHTML='<summary>Почему у двух глаголов разные окончания?</summary>'
    parent.before(wrap);wrap.append(parent)
  }
  // Не отрываем косую черту от короткой транскрипции внутри строки.
  // Оставляем целыми исходный текст и интерактивные элементы вокруг него.
  function inlineSounds(view){
    const walker=document.createTreeWalker(view,NodeFilter.SHOW_TEXT)
    const parts=[]
    while(walker.nextNode()){
      const node=walker.currentNode
      if(!node.data.includes('/')||!node.parentElement.closest('.why24,p')||
         node.parentElement.closest('button,textarea,script,style'))continue
      const bits=node.data.split(/(\/[a-zA-ZÀ-žɐ-ʯ̃.ː]{1,12}\/)/u)
      if(bits.length>1)parts.push([node,bits])
    }
    for(const [node,bits] of parts){
      node.replaceWith(...bits.map((text,i)=>{
        if(i%2===0)return text
        const span=document.createElement('span')
        span.lang='fr-fonipa'
        span.className='inline-ipa'
        span.textContent=text
        return span
      }))
    }
  }
  function closeLesson(view,n){
    inlineSounds(view)
    const u=unit(n), ac=view.querySelector('.ac-practice')
    if(!ac)return
    const after=document.createElement('p')
    after.className='lesson-tomorrow'
    after.innerHTML='<b>Завтра по памяти</b> '+esc(lessonAims[u][2])
    ac.after(after)
    // Условие другой пробы иногда содержит ту же ситуацию или транскрипцию.
    // Не показываем его автоматически на экране с незавершённым аудированием.
    const ear=itemsII[n]?.some((t,i)=>t.audio&&!state.rounds[n]?.rows[i]?.ok)
      || (listen[n]&&state.done[n]!==true) || view.querySelector('.ear210 [data-listen-action="play"]')
    if(ear){
      const extra=document.createElement('details')
      extra.className='separate-task'
      extra.innerHTML='<summary>Самостоятельная проба после аудирования<small>Если открыть сейчас, условие может подсказать ответ.</small></summary>'
      ac.before(extra);extra.append(ac,after)
      // На этих страницах даже условие пробы совпадает с частью диктанта.
      // Ограничиваем именно его до первой попытки на слух.
      if([387,502].includes(n)&&itemsII[n].some((t,i)=>{
        const e=state.rounds[n].rows[i]
        return t.audio&&!e.ok&&e.first===undefined
      })){
        extra.hidden=true
        extra.insertAdjacentHTML('beforebegin','<p class="waiting-ear">После ответа на слуховые задания здесь появится самостоятельная проба. Пока её условие может подсказать ответ.</p>')
      }
    }
  }
  return {goal,backToBook,practice,sample,closeLesson}
})()
