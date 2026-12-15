// БАЗА. FRANÇAIS | 01. У гостиницы. Тексты, сцены и подписи к местным записям.
// hidden: только в закрывающем разборе / проверке, не индексировать для практики.
export const audioCatalog = {
  seekAny:  {fr:'Je cherche une pharmacie.', ru:'Я ищу аптеку. Подойдёт одна из ближайших.'},
  seekKnown:{fr:'Je cherche la pharmacie.', ru:'Я ищу ту самую аптеку.'},
  which:    {fr:'Laquelle ?', ru:'Какую именно?'},
  near:     {fr:'Il y en a une tout près.', ru:'Тут совсем рядом есть одна.'},
  point:    {fr:'Celle que je vous ai montrée ?', ru:'Ту, которую я вам показал?'},
  bakeryAny:{fr:'Je cherche une boulangerie.', ru:'Я ищу булочную. Место не выбрано.'},
  bakeryKnown:{fr:'Je cherche la boulangerie.', ru:'Я ищу ту самую булочную.'},
  shopAny:  {fr:'Je cherche une librairie.', ru:'Я ищу книжный магазин. Место не выбрано.', hidden:true},
  shopKnown:{fr:'Je cherche la librairie.', ru:'Я ищу тот самый книжный магазин.', hidden:true},
  look:     {fr:'Je cherche.', ru:'Я ищу.'},
  pharmacy: {fr:'La pharmacie.', ru:'Аптека.'},
  bakery:   {fr:'La boulangerie.', ru:'Булочная.'},
  bookshop: {fr:'La librairie.', ru:'Книжный магазин.'},
  no:       {fr:'Non, merci.', ru:'Нет, спасибо.'},
  yes:      {fr:'Oui, merci.', ru:'Да, спасибо.'},
  please:   {fr:'S’il vous plaît.', ru:'Пожалуйста. Так просят о чём-то.'},
  articleUne:{fr:'Une.', ru:'Неопределённый артикль женского рода в нашем примере.'},
  articleLa: {fr:'La.', ru:'Определённый артикль женского рода в нашем примере.'},
  dayAfter:{fr:'Excusez-moi, je cherche la boulangerie.', ru:'Простите, я ищу ту самую булочную.', hidden:true}
};
export const practiceAudio = ['seekAny','seekKnown','bakeryAny','bakeryKnown','which','near','point'];
export const vocab = [
  {id:'look',fr:'Je cherche…',ru:'Я ищу…',clue:'Ты у карты. Что ты делаешь?',example:'Je cherche une pharmacie.'},
  {id:'pharmacy',fr:'la pharmacie',ru:'аптека',clue:'На вывеске крест. Здесь можно купить пластырь.',example:'Je cherche la pharmacie.'},
  {id:'bakery',fr:'la boulangerie',ru:'булочная',clue:'За витриной румяные багеты. Возьмём хлеб к завтраку?',example:'Je cherche une boulangerie.'},
  {id:'bookshop',fr:'la librairie',ru:'книжный магазин',clue:'Здесь роман можно купить, а не взять на время.',example:'La librairie est ouverte.'},
  {id:'which',fr:'Laquelle ?',ru:'Какую именно?',clue:'Собеседник говорит о той самой аптеке. Но ты не знаешь, о какой.',example:'Je cherche la pharmacie. — Laquelle ?'},
  {id:'please',fr:'S’il vous plaît.',ru:'Пожалуйста (при просьбе).',clue:'Ты хочешь вежливо попросить о помощи.',example:'Une pharmacie, s’il vous plaît.'},
  {id:'yes',fr:'Oui, merci.',ru:'Да, спасибо.',clue:'Сотрудник предлагает показать дорогу. Ты согласен.',example:'Celle que je vous ai montrée ? — Oui, merci.'}
].map(v=>({...v,audio:v.id}));

export const lessonSteps = ['Первая попытка','На слух','Что меняет артикль','Собери фразу','В разговоре','Две новые ситуации','Итог'];
export const minutes = [1,3,4,4,3,4,1];
export const nouns = {
  pharmacy:{word:'pharmacie',ru:'аптеку',place:'аптека',any:'seekAny',known:'seekKnown',typos:['farmacie','pharmaci','pharmasy','pharmaciee','pharamcie','pharmasie','pharmacieé','parmacy','pharmacy','pharmcie']},
  bakery:{word:'boulangerie',ru:'булочную',place:'булочная',any:'bakeryAny',known:'bakeryKnown',typos:['boulangeri','boullangerie','boulangérie','boulangere','boulengérie','boulangerrie','boulangeriee']},
  bookshop:{word:'librairie',ru:'книжный магазин',place:'книжный магазин',any:'shopAny',known:'shopKnown',typos:['librairi','libairie','librarie','librairrie','librairiee','librairé','librairy']}
};
export const scenes = {
  diagnostic:{
    role:'diagnostic',family:'hotel-counter',version:1,noun:'pharmacy',intent:'any',
    title:'Как попросить о помощи?',
    task:'Ты в гостинице. Нужен пластырь, адреса нет. Скажи сотруднику по-французски, что ищешь аптеку.'
  },
  practice:{
    role:'practice',family:'bread-reservation',version:1,noun:'bakery',intent:'known',pointing:true,
    title:'Хлеб уже заказан',
    task:'Знакомый заказал для тебя хлеб и показал булочную на плане. Вы оба смотрите на план. Скажи ему, что ищешь эту булочную.'
  },
  talk:{
    role:'dialogue',family:'new-receptionist',version:1,noun:'pharmacy',intent:'any',
    title:'У стойки другой сотрудник',
    task:'Всё ещё нужен пластырь. В округе много аптек. Ты не выбирал адрес, а новый сотрудник не видел карту. Скажи ему, что ищешь.'
  },
  transferA:{
    role:'transfer',family:'author-meeting',version:1,noun:'bookshop',intent:'known',pointing:true,
    title:'Встреча с автором',
    task:'На фестивале тебя отправляют к сцене, но встреча с писателем пройдёт в книжном магазине. Ты показываешь волонтёру фотографию магазина в программе. Объясни, что ищешь.'
  },
  transferB:{
    role:'transfer',family:'paperback',version:1,noun:'bookshop',intent:'any',
    title:'В дорогу',
    task:'До поезда полчаса. Хочется купить книгу в дорогу. В квартале несколько книжных магазинов, ты ещё не решил, куда зайти. Скажи прохожему, что ищешь.'
  },
  tomorrow:{
    role:'delayed',family:'parcel-pickup',version:1,noun:'pharmacy',intent:'known',
    title:'Заказ ждёт',
    task:'Вы с другом договорились забрать заказ в аптеке. В этом районе их несколько. Друг знает, где лежит заказ, и звонит узнать, почему ты задерживаешься. Скажи ему, что ищешь аптеку.'
  }
};

// Реплики сотрудника показываются как возможные реакции, не логические следствия.
export const contrasts = {
  any:{article:'une',label:'Место не выбрано',audio:'seekAny',response:'near',
    scene:'Нужен пластырь. Где его купить, тебе неважно. Сотрудник может предложить удобный адрес.',
    nuance:'Неопределённый артикль. В этой просьбе ты вводишь новое место, не просишь узнать его среди других.',
    map:'map',alt:'Две аптеки рядом с гостиницей, ни одна не отмечена.'},
  known:{article:'la',label:'Адрес уже на карте',audio:'seekKnown',response:'point',
    scene:'Сотрудник только что обвёл одну аптеку. Вы оба видите отметку. Нужен путь именно туда.',
    nuance:'Определённый артикль. Ты рассчитываешь, что сотрудник поймёт, о какой аптеке речь.',
    map:'map-known',alt:'Те же две аптеки. Одну из них сотрудник обвёл на общей карте.'}
};
export const listening = {
  place:{title:'Что ищет гость?',intro:'В холле гость просит о помощи. Определи место по звучанию. Можно начать со слов под записью.',clips:['seekAny'],
    options:[['bakery','Булочную'],['pharmacy','Аптеку'],['skip','Не разобрал']],correct:'pharmacy',
    why:'Гость ищет аптеку. В конце звучит pharmacie. Первые две буквы ph дают звук [f].'},
  detail:{title:'В какой реплике слышно la?',intro:'Теперь послушай обе реплики. Лови короткое слово прямо перед названием места.',clips:['seekAny','seekKnown'],
    options:[['first','В первой'],['second','Во второй'],['skip','Пока не различаю']],correct:'second',
    why:'В первой перед pharmacie звучит une, во второй слышно la. Обе фразы можно перевести «Я ищу аптеку».'},
  delayedEar:{title:'Теперь ты за стойкой',intro:'Гость просит о помощи. Какой ответ лучше согласуется с его репликой?',clips:['dayAfter'],
    options:[['random','Предложить на выбор несколько булочных'],['target','Подсказать дорогу к знакомой вам обоим булочной'],['other','Показать, где аптека'],['skip','Не удалось разобрать']],correct:'target',
    why:'Гость ищет булочную. Слово la подсказывает, что он рассчитывает на общий ориентир. Если неясно, какая именно, стоит переспросить.'}
};
export const wordPreview = [
  {audio:'look',fr:'Je cherche…',ru:'Я ищу…',why:'Je обозначает говорящего. Cherche сообщает, что он делает.'},
  {audio:'bakery',fr:'la boulangerie',ru:'булочная',why:'Представь прилавок с тёплыми багетами.'},
  {audio:'bookshop',fr:'la librairie',ru:'книжный магазин',why:'Представь книги с ценниками. Здесь их покупают, а не берут на время.'}
];
export const appLabels = {
  hint:'Как решить, какой артикль нужен?',
  question:'Поймёт ли собеседник, какое именно место ты имеешь в виду?',
  hook:'По-русски в обеих сценах можно сказать «Я ищу аптеку». Выбери короткое слово перед названием места и посмотри, как изменится возможный ответ.',
  idea:'Было ли слово раньше, не так важно. Единственную дверь в комнате оба видят сразу: la porte. А в рассказе о встрече можно сказать une femme («женщину»), хотя для рассказчика это вполне конкретная женщина. Он только знакомит с ней слушателя.'
};
