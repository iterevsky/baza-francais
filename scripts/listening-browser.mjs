// Требуется установленный Playwright. Только localhost и чистый профиль.
// Для целевых страниц используется книжная функция go(). Кнопки, звук,
// окончание и остановка записи настоящие. Никакого ввода через микрофон.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.URL||'http://127.0.0.1:4173/baza-francais/'
assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname))
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true})
try{
  const context=await browser.newContext({serviceWorkers:'block'})
  const page=await context.newPage()
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000})
  await page.locator('main h1').waitFor()
  console.log(browser.version(),await page.locator('footer').evaluate(el=>el.firstChild.textContent))
  await page.evaluate(()=>{
    globalThis.plays=0
    audioTag.addEventListener('ended',()=>{if(audioTag.played.length&&audioTag.currentTime>0)globalThis.plays++})
  })
  const loc=s=>page.locator(s)
  const go=async n=>{
    await page.evaluate(n=>go(n),n)
    assert.equal(await page.evaluate(()=>screen),n)
  }
  const finish=async selector=>{
    const before=await page.evaluate(()=>globalThis.plays)
    await loc(selector).click()
    await page.waitForFunction(k=>globalThis.plays>k&&document.querySelector('#dock').hidden,before)
    assert.equal(await page.evaluate(()=>audioTag.error?.message||null),null)
  }
  const interrupt=async selector=>{
    await loc(selector).evaluate(button=>{
      button.click()
      if(document.querySelector('#dock').hidden)throw Error('Проигрывание не началось')
      const stop=[...document.querySelectorAll('#dock button')].find(b=>b.textContent.trim()==='Стоп')
      stop.focus()
      stop.click()
      if(document.activeElement!==button)throw Error('После остановки потерян источник звука')
    })
  }
  for(const n of [12,21]){
    await go(n)
    const button='[onclick="hear('+n+',this)"]'
    assert.ok(await loc('#listentry').isHidden())
    await interrupt(button)
    assert.ok(await loc('#listentry').isHidden())
    assert.equal(await page.evaluate(n=>!!state.heard[n],n),false)
    await finish(button)
    assert.ok(await loc('#listentry').isVisible())
    assert.equal(await page.evaluate(n=>state.heard[n],n),true)
    assert.equal(await page.evaluate(n=>state.done[n],n),undefined)
    await loc('[onclick="another('+n+')"]').click()
    assert.ok(await loc('#listentry').isHidden())
    console.log('PASS',n,'остановка, полная запись, выбор другого примера')
  }

  await go(28)
  assert.ok(await loc('#answerII').isHidden())
  await interrupt('[onclick="showAudioII(this)"]')
  assert.ok(await loc('#answerII').isHidden())
  await finish('[onclick="showAudioII(this)"]')
  assert.ok(await loc('#answerII').isVisible())
  console.log('PASS 28 · варианты скрыты до окончания записи')

  await go(34)
  await loc('details.listenExtra22 summary').click()
  assert.equal(await loc('#picking22').count(),0)
  await finish('#labPlay22')
  assert.equal(await loc('#labKey22').count(),0)
  await loc('#picking22 button').first().click()
  assert.match(await loc('#labKey22').innerText(),/fè/)
  console.log('PASS 34 · три гласных, разбор после ответа')

  const trial=n=>'[data-listen-id="'+n+'"]'
  const control=(n,action)=>trial(n)+' [data-listen-action="'+action+'"]'
  const mode=n=>page.evaluate(n=>state.listen210[n].mode,n)
  const blocked='**/sound-*.js'
  let faults=0
  await page.route(blocked,route=>{faults++;return route.abort()})
  await go(91)
  await loc(control(91,'play')).click()
  await loc('#dock').waitFor({state:'hidden'})
  assert.equal(faults,1)
  assert.equal(await page.evaluate(()=>Boolean(state.listen210[91]?.heard)),false)
  assert.ok(await loc(trial(91)+' textarea').first().isDisabled())
  await page.unroute(blocked)
  console.log('PASS 91 · отказ загрузки не даёт зачёта. Следующая попытка после возврата сети')
  for(const n of [91,108,491]){
    await go(n)
    const fields=loc(trial(n)+' textarea')
    assert.ok(await fields.first().isDisabled())
    assert.equal(await loc('.part24 .talk24,.part24 .story26').count(),0)
    assert.equal(await loc(control(n,'read')).isDisabled(),n>472)
    if(n===108){
      await loc(control(n,'read')).click()
      assert.equal(await mode(n),'text')
      assert.match(await loc(trial(n)).textContent(),/без слухового зачёта/)
      console.log('PASS 108 · явное чтение с опорой')
      continue
    }
    await interrupt(control(n,'play'))
    assert.ok(await fields.first().isDisabled())
    await finish(control(n,'play'))
    assert.ok(await fields.first().isEnabled())
    assert.equal(await loc('.part24 .talk24,.part24 .story26').count(),0)
    assert.ok(await loc(control(n,'read')).isEnabled())
    if(n===491){
      await loc(control(n,'read')).click()
      assert.equal(await mode(n),'text')
      assert.match(await loc(trial(n)).textContent(),/без слухового зачёта/)
      console.log('PASS 491 · чтение только после записи, без слухового зачёта')
      continue
    }
    await fields.first().fill('Книга')
    await loc(control(n,'answer')).click()
    assert.equal(await mode(n),'')
    assert.equal(await loc('.part24 .talk24,.part24 .story26').count(),0)
    await fields.nth(1).fill('У подруги')
    await loc(control(n,'answer')).click()
    assert.equal(await mode(n),'ear')
    assert.match(await loc(trial(n)).textContent(),/Программа не оценивает/)
    assert.equal(await loc('.part24 .talk24,.part24 .story26').count(),1)
    console.log('PASS 91 · первая гипотеза, незаполненная деталь, самопроверка')
  }

  await go(392)
  await loc('details.listenExtra22 summary').click()
  assert.equal(await loc('#labDraft22').count(),0)
  await finish('#labPlay22')
  await loc('#labDraft22').fill('Перенос встречи')
  await loc('#labMore22 button.btn').click()
  assert.equal(await loc('#labDraft22').count(),0)
  assert.equal(await loc('#labKey22').count(),0)
  await interrupt('#labPlay22')
  assert.equal(await loc('#labDraft22').count(),0)
  await finish('#labPlay22')
  await loc('#labDraft22').fill('Воскресенье')
  await loc('#labMore22 button.btn').click()
  assert.match(await loc('#labKey22').innerText(),/Воскресенье/)
  assert.equal(await page.evaluate(()=>!!state.lab22[392].help),false)
  console.log('PASS 392 · общий смысл, повторное прослушивание, детали, разбор')
  await go(91)
  assert.equal(await mode(91),'ear')
  assert.equal(await mode(108),'text')
  assert.deepEqual(errors,[])
  console.log('Число полных воспроизведений фрагментов',await page.evaluate(()=>globalThis.plays))
}finally{
  await browser.close()
}
