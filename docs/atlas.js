// Артикуляция. Контуры адаптированы из схем S02. Цифры описывают
// условную геометрию рисунка, а не измеренные положения органов речи.
const atlasSets = {
  height: [
    ['fa','a','низко','разомкнуты',
      'Опустите нижнюю челюсть. Положите язык плоско. Кончик языка держите у нижних зубов. Губы не округляйте.'],
    ['fè','ɛ','выше, чем для /a/','слегка растянуты',
      'Начните с /a/. Слегка поднимите нижнюю челюсть и переднюю часть языка. Оставьте кончик языка у нижних зубов.'],
    ['fé','e','ближе к нёбу','растянуты',
      'Поднимите переднюю часть языка ближе к нёбу, чем для /ɛ/. Рот приоткрыт совсем немного. Губы по-прежнему не округляйте.']
  ],
  round: [
    ['li','i','высоко, спереди','растянуты',
      'Произнесите /i/. Кончик языка опустите к нижним зубам, а переднюю часть спинки поднимите к нёбу. Запомните положение языка.'],
    ['lu','y','высоко, спереди','округлены',
      'Начните с положения для /i/. Округлите губы и слегка вытяните их вперёд. Удерживайте язык впереди. Получится один гласный /y/.'],
    ['lou','u','высоко, сзади','округлены',
      'Сохраните округление губ, как для /y/. Сдвиньте язык назад так, чтобы к нёбу поднялась задняя часть его спинки. В слоге lou две буквы ou передают один звук /u/.']
  ]
}

function atlasShape(v) {
  // Вырез в профиль. Для /i/ и /y/ контур языка совпадает.
  const [jaw,back,lip,opening] = {
    a: [57,'C175 304 212 290 251 290 C329 290 376 319 351 362',
      'M25 85 C41 48 75 30 100 40 C125 30 159 48 175 85 C164 115 141 132 100 132 C59 132 36 115 25 85 Z',
      'M34 85 C47 65 73 54 100 54 C127 54 153 65 166 85 C151 105 127 115 100 115 C73 115 49 105 34 85 Z'],
    ɛ: [31,'C175 262 205 236 249 236 C328 236 365 266 356 335',
      'M26 84 C47 58 77 44 100 53 C123 44 153 58 174 84 C159 109 133 121 100 121 C67 121 41 109 26 84 Z',
      'M36 84 C58 74 73 68 100 68 C127 68 142 74 164 84 C145 95 125 102 100 102 C75 102 55 95 36 84 Z'],
    e: [13,'C178 220 208 207 246 207 C329 207 363 242 358 316',
      'M21 83 C50 64 81 51 100 61 C119 51 150 64 179 83 C166 100 134 112 100 112 C66 112 34 100 21 83 Z',
      'M32 83 C56 79 79 74 100 74 C121 74 144 79 168 83 C146 89 124 95 100 95 C76 95 54 89 32 83 Z'],
    i: [0,'C166 205 194 186 242 186 C326 186 358 224 358 289',
      'M16 82 C58 71 78 55 100 65 C122 55 142 71 184 82 C164 96 140 108 100 108 C60 108 36 96 16 82 Z',
      'M29 82 C57 82 80 78 100 78 C120 78 143 82 171 82 C153 84 130 91 100 91 C70 91 47 84 29 82 Z'],
    y: [0,'C166 205 194 186 242 186 C326 186 358 224 358 289',
      'M60 85 C60 60 80 41 100 47 C120 41 140 60 140 85 C140 106 127 125 100 125 C73 125 60 106 60 85 Z',
      'M78 85 C78 72 88 62 100 62 C112 62 122 72 122 85 C122 98 112 108 100 108 C88 108 78 98 78 85 Z']
  }[v==='u'?'y':v]
  const surface = v==='u'?'C201 258 251 181 331 181 C375 181 370 235 365 289':back
  const x = v==='u'||v==='y'?67:86
  return {
    chin:'M'+(x+14)+' '+(263+jaw)+' Q82 '+(296+jaw)+' 129 '+(309+jaw)+' L236 '+(348+jaw*0.6)+' Q275 '+(358+jaw*0.6)+' 298 392',
    lower:'M120 '+(247+jaw)+' h17 l5 25 h-24 Z',
    side:'M117 202 Q'+x+' 200 '+x+' 217 Q'+x+' 228 117 225Z M117 '+(245+jaw)+' Q'+x+' '+(243+jaw)+' '+x+' '+(256+jaw)+' Q'+x+' '+(270+jaw)+' 117 '+(265+jaw)+'Z',
    tongue:'M144 '+(259+jaw)+' '+surface+' Q354 368 340 392 L310 392 Q275 '+(342+jaw*0.43)+' 196 '+(315+jaw*.69)+' Q142 '+(299+jaw)+' 144 '+(259+jaw)+'Z',
    lip, opening
  }
}

function atlasView(row,prev) {
  const [,v,tongue,lips,guide] = row
  const shapes = atlasShape(v), older = prev && !matchMedia('(prefers-reduced-motion: reduce)').matches && atlasShape(prev)
  const curve=(k,style)=>'<path class="atlas-'+style+'" d="'+shapes[k]+'">'+(older && older[k]!==shapes[k]?'<animate attributeName="d" from="'+older[k]+'" to="'+shapes[k]+'" dur="0.25s" begin="0s" fill="freeze"/>':'')+'</path>'
  return `<div class="atlas-draw">
    <div class="atlas-part"><div>Язык сбоку</div>
      <svg viewBox="25 75 425 338" aria-hidden="true">
        <g class="atlas-stroke">
          <path class="atlas-face" d="M136 91 Q126 118 94 145 L59 169 Q48 184 68 189 L84 188 M104 184 L110 203 M430 392 L430 142 Q426 92 348 92 L197 92"/>
          ${curve('chin','face')}
          <path class="atlas-nose" d="M85 187 Q154 100 249 107 L353 110 Q390 111 409 143 L351 153 L308 155 Q209 128 149 180 L111 181"/>
          <path class="atlas-roof" d="M118 198 Q164 121 310 151 L310 166 Q182 146 144 207Z M310 151 Q367 135 430 144 L430 162 Q362 154 310 166Z"/>
          <path class="atlas-teeth" d="M117 196 L143 200 L136 224 L120 224Z"/>
          ${curve('lower','teeth')}${curve('side','skin')}${curve('tongue','tongue')}
        </g>
      </svg>
      <strong>${tongue}</strong>
    </div>
    <div class="atlas-part"><div>Губы спереди</div>
      <svg viewBox="0 0 200 170" aria-hidden="true">
        <g class="atlas-stroke">${curve('lip','skin')}${curve('opening','opening')}</g>
      </svg>
      <strong>${lips}</strong>
    </div>
  </div>
  <div class="atlas-guide"><b lang="fr-fonipa">/${v}/</b><span>${guide}</span></div>`
}

function atlasSelect(b,i) {
  const el=b.closest('.atlas-pane'), row=atlasSets[el.dataset.atlas][i]
  const before=el.querySelector('[aria-pressed=true]')
  if(before!==b){
    before.setAttribute('aria-pressed','false')
    b.setAttribute('aria-pressed','true')
    el.querySelector('.atlas-scene').innerHTML=atlasView(row,before.dataset.vowel)
  }
  play(row[0],b)
}

function atlas(kind) {
  const rows = atlasSets[kind]
  return `<section class="atlas-pane" data-atlas="${kind}" aria-label="Сравнение артикуляции гласных">
    <div class="atlas-lead">Нажмите на слог, чтобы услышать его. На схемах показан только гласный.</div>
    <div class="atlas-controls" role="group" aria-label="Слоги">
    ${rows.map(([s,v],i)=>`<button type="button" aria-pressed="${i===0}" onclick="atlasSelect(this,${i})" data-vowel="${v}">
       <span lang="fr"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2 14 8 4 14Z" fill="currentColor"/></svg>${s}</span><em lang="fr-fonipa">/${s[0]}${v}/</em>
      </button>`).join('')}
    </div>
    <div class="atlas-scene" aria-live="polite" aria-atomic="true">${atlasView(rows[0])}</div>
    <small>Схемы условные. ${kind==='height'?'Сравните, как меняется расстояние от языка до нёба.':'Сравните сначала li и lu, затем lu и lou. Что меняется в каждой паре?'}</small>
  </section>`
}
