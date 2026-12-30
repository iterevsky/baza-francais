"""2.15.0. Новые действия. Локальный сервер. Каждый профиль временный."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import os,sys,json
url=os.getenv('URL','http://127.0.0.1:4173/baza-francais/')
assert __debug__ and urlsplit(url).hostname in ['127.0.0.1','localhost','::1']
path=Path(sys.argv[1] if len(sys.argv)>1 else '../experience')
path.mkdir(exist_ok=True, parents=True)
with sync_playwright() as driver:
 b=driver.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 errors=[]
 for w,h,t in ((568,320,'dark'),(390,844,'light'),(320,568,'dark'),(1440,900,'light')):
  p=b.new_page(viewport={'width':w,'height':h},color_scheme=t,service_workers='block',reduced_motion='reduce',permissions=['clipboard-read','clipboard-write'])
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url,timeout=180000)
  ev=p.evaluate;L=p.locator; key=p.keyboard.press
  def enter(s): L(s).first.press('Enter')
  def foto(tag):
   if w in (390,568):p.screenshot(path=path/f'{w}-{tag}.png')
  def go(n):ev('n=>go(n,true)',n)
  def saved():
   ev("progressBookStore.waiting()")
   return ev("[JSON.stringify(state),localStorage.getItem(key),location.href,history.length]")
  print(w,h,t,b.version,L('footer').inner_text().splitlines()[0],flush=True)
  def visible(tag):
   p.wait_for_timeout(80)
   box=ev("""()=>{let a=document.activeElement.getBoundingClientRect(),c=document.querySelector('.tour-card').getBoundingClientRect(),r=document.querySelector('.tour-ring').getBoundingClientRect()
   return [document.activeElement.innerText,a.y,a.bottom,c.y,c.bottom,r.top,r.bottom,document.documentElement.scrollWidth-innerWidth]}""")
   name,y,z,top,end,rt,rb,over=box
   assert y>=top-1 and z<=end+1 and over<=1 and (rb<=top or rt>=end) and rt>=-3 and rb<=h+3,(w,tag,box)
  before=saved()
  enter('.tour-invite')
  for i in range(6):
   visible(i)
   if i!=5:key('Enter')
   if i==3:foto('steps')
  foto('branch')
  enter('[data-demo]');visible('путь через разбор')
  assert 'вернуться' in L('#tourTitle').inner_text()
  foto('rule')
  key('Enter');visible('учиться');key('Escape')
  assert saved()==before
  print('Показ с развилкой, 8 остановок, активная кнопка видна. Профиль без изменений.')
  if w==568:p.close();continue
  enter('.pro-shortcut button')
  for i,letter,ipa in [(1,'A','/a/'),(2,'M','/ɛm/'),(3,'I','/i/')]:
   enter(f'.first-sounds button:nth-child({i})')
   p.wait_for_function('()=>audioTag.ended&&audioTag.played.length>0')
   assert ipa in L('#abcFocus').inner_text() and L('.alphabet [aria-pressed=true]').inner_text()[0]==letter
  enter('.compareOn')
  assert ev("""Array.from(root.querySelectorAll('.alphabet button')).filter(b=>getComputedStyle(b).textDecorationLine.includes('underline')).map(b=>b.innerText[0]).join('')""")=='AEIOUY'
  go(3)
  for i in range(1,4):
   enter(f'.options + p + .actions button:nth-child({i})')
   p.wait_for_function('()=>audioTag.ended&&audioTag.played.length>0')
  print('A M I · имя и положение в алфавите, 6 гласных, M /m/ ami · завершены 6 запусков')
  go(4);enter('.choice')
  assert L('.compare-m button').count()==2 and ev('state.first[4]===0')
  enter('.compare-m button:last-child');p.wait_for_function('()=>audioTag.ended&&audioTag.played.length>0')
  enter('.choice:nth-of-type(2)')
  assert ev('state.first[4]===0 && state.done[4]===1')
  go('home')
  assert 'Шаг 4 из 8' in L('.pro-mark').inner_text()
  foto('repeat')
  enter('.pro-mark .link')
  assert ev("screen==='review'&&state.step===4")
  enter('#studyLink')
  assert ev('screen===4')
  print('Ошибка → сверка на слух → исправление → повторение сегодня → возврат к закладке')
  for n,phrase in [(10,'сначала работает кончик языка'),(13,'конечная t не произносится'),(17,'Губы сомкнуты, голос звучит')]:
   go(n)
   assert phrase not in L('main').inner_text() and not L('.after-choice').count()
   assert ev('state.first[screen]===undefined && !state.aid[screen]')
   if n==13:assert '/li/' not in L('main').inner_text()
   if n==13:foto('try13')
   if w==320:
    enter('.observe-help')
    assert ev('state.first[screen]===undefined && state.aid[screen]')
   else:
    enter('.paper .choice')
    assert ev('state.first[screen]===0 && !state.aid[screen]')
   assert phrase in L('main').inner_text()
   if n==13:foto('check13')
  print('С. 10, 13, 17 · разбор появился после действия, ветка', 'помощь' if w==320 else 'попытка')
  go(15);L('#written').fill('Lila li.')
  enter('.step-menu summary');foto('aim')
  enter('.step-menu .recall-page')
  assert ev("screen===9&&state.step===15&&bookRoute.preview==='recall'")
  enter('.recall-view button')
  assert ev('screen===15&&!bookRoute.preview') and L('#written').input_value()=='Lila li.'
  p.reload(timeout=180000)
  assert 'Черновик' in L('.pro-mark').inner_text()
  enter('.pro-mark .btn');enter('main form .btn')
  assert ev("state.first[15]===false")
  L('#written').fill('Lila lit.');enter('main form .btn')
  assert ev("state.first[15]===false && state.done[15]===true")
  print('С. 15 → 9 → 15, черновик после reload, ошибка и исправление')
  go(56)
  assert ev("document.documentElement.scrollWidth<=innerWidth+1")
  before=saved()
  enter('.hide-column')
  assert L('#recall-lire td button:visible').count()==3
  assert not any(f in L('#recall-lire').inner_text() for f in ['je lis','tu lis','elle lit'])
  enter('#recall-lire td button:visible')
  assert 'je lis' in L('#recall-lire').inner_text() and L('#recall-lire td button:visible').count()==2
  foto('recall')
  enter('.hide-column')
  assert L('#recall-lire td button:visible').count()==0 and before==saved()
  enter('.companions summary');enter('.companions button.link')
  enter('.book-ai .actions .soft')
  prompt=ev('navigator.clipboard.readText()')
  assert prompt==L('#prompt').input_value() and all(x in prompt for x in ['Базье','урок 10','Дождитесь моей попытки','Не давайте готового ответа','похожую задачу'])
  print('С. 56 · закрыть, сверить по строкам, открыть все. Данные те же. Копирование вопроса Базье в локальный буфер')
  go(57);L('#responseII').fill('Je parles.');enter('#answerII form .btn')
  assert L('.companions').count()==1 and ev('queryII().e.first===false')
  L('#responseII').fill('Je parle.');enter('#answerII form .btn')
  assert ev('queryII().e.ok && queryII().e.first===false')
  for n,target in [(387,'можно ли Вам войти'),(502,'/sɛ.ta.mi/')]:
   go(n)
   assert target not in L('main').inner_text() and not L('.ac-practice').is_visible()
   assert not L('#answerII').is_visible() and L('.waiting-ear').is_visible()
   if n==502:foto('ear')
  go(386)
  assert 'montrer' in L('.pair-start').inner_text() and 'la carte' in L('.pair-end').inner_text()
  enter('.companions summary');enter('.companions button.link')
  assert L('#prompt').input_value().startswith('Базье')
  print('С. 57 · письмо и исправление, с. 387 и 502 · защита слуха, с. 386 · от слова к сочетанию')
  assert not errors,errors
  p.close()
 b.close()
 print('PASS')
