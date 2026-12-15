// Общий слой отображения. Результат и наличие опоры приходят из занятия:
// выделения ничего не решают и никогда не участвуют в проверке ответа.
const icons = {correct:'✓', incorrect:'✕', nuance:'≈', self:'?', skip:'–'};
const esc = x => String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Подчёркиваем только названные слова (или позиции в конструкторе).
// Текст из ответа или импортированной истории всегда выводим как текст.
function marked(text, marks) {
  if (!marks?.length) return esc(text);
  let i=0;
  const remaining=new Set(marks);
  return String(text).split(/([\p{L}\p{M}]+)/gu).map((part,n)=>{
    if (!(n%2)) return esc(part);
    const pos=i++;
    const word=part.normalize('NFC').toLocaleLowerCase('fr');
    // В «la librairie sur la photo» цель — только первый артикль.
    return remaining.delete(pos)||remaining.delete(word) ? '<b class="answer-change">'+esc(part)+'</b>' : esc(part);
  }).join('');
}

export function answerRows({answer,model,marks=[],modelMarks=[],lang='fr',modelLang=lang,
  answerLabel='Твой ответ',modelLabel='Подходящий вариант'}={}) {
  const row=(kind,label,text,language,emphasis)=>!text?'':`
    <div class="answer-${kind}">
      <p class="answer-label">${esc(label)}</p>
      <p class="answer-text" lang="${language==='fr'?'fr':'ru'}" dir="auto">${marked(text,emphasis)}</p>
    </div>`;
  return row('own',answerLabel,answer,lang,marks)+row('model',modelLabel,model,modelLang,modelMarks);
}

export function verdictTitle({state,title,qualifier,assisted=false}, compact=false) {
  const tone=Object.hasOwn(icons,state)?state:'self';
  const text=`<span class="verdict-icon" aria-hidden="true">${assisted&&tone==='nuance'?icons.correct:icons[tone]}</span>
    <span>${esc(title)}${qualifier?` <span class="verdict-help">· ${esc(qualifier)}</span>`:''}</span>`;
  return compact ? `<span class="verdict-stamp" data-result="${tone}">${text}</span>`
    : `<h3 class="verdict-title" tabindex="-1">${text}</h3>`;
}

export function verdict(data) {
  const {state,note}=data;
  const tone=Object.hasOwn(icons,state)?state:'self';
  return `<div class="feedback verdict" data-result="${tone}" data-sx-feedback>
    ${verdictTitle(data)}
    ${answerRows(data)}
    ${note?`<p class="verdict-note">${esc(note)}</p>`:''}
  </div>`;
}

// Фокус даёт заголовок даже после полной перерисовки. В постоянную
// live-область выносим пояснение, не озвучивая второй раз тот же заголовок.
// Для длинного ответа держим в поле зрения начало, а не низ карточки.
export function focusVerdict(target) {
  const card=target?.closest('.verdict');
  const heading=card?.querySelector('.verdict-title');
  if (!heading) return false;
  heading.focus({preventScroll:true});
  const status=document.getElementById('announce');
  if (status) {
    const detail=card.querySelector('.verdict-note')?.textContent||'';
    status.textContent=document.activeElement===heading?detail:heading.lastElementChild.textContent+' '+detail;
  }
  const box=card.getBoundingClientRect();
  const height=window.visualViewport?.height||window.innerHeight;
  if (box.top<8 || box.top>height*.42 || box.bottom>height-40)
    card.scrollIntoView({block:'start'});
  return true;
}
