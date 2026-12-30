import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, mkdtempSync, rmSync, copyFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Script} from 'node:vm'
import {build,docs,sha,verifyLinks} from '../scripts/build.mjs'
import {checkAudio,checkClip} from '../scripts/verify-audio.mjs'

const read=path=>readFileSync(join(docs,path),'utf8')
const parse=path=>JSON.parse(read(path))
const book=parse('release.json')
const manifest=parse('manifest.webmanifest')
const files=build()
const index=read('index.html')
const canon=parse('../tests/canon.json')

test('Версия сайта, PWA, пакета и импорта согласована',()=>{
  assert.equal(book.baseCommit,canon.commit)
  assert.equal(book.upgradeFrom,'2.14.2')
  assert.equal(book.appVersion,'2.15.0')
  assert.equal(book.progress,'baza.fr.book.v3')
  assert.equal(book.migrateFrom,'baza.fr.book.v2')
  const code=read('chapter.js')+read('progress.js')
  for(const key of [book.progress,book.migrateFrom]) assert.ok(code.includes(key),key)
  const lock=parse('../package-lock.json')
  for(const v of [parse('../package.json').version,lock.version,lock.packages[''].version])assert.equal(v,book.appVersion)
  assert.ok(read('chapter.js').includes("edition='v"+book.appVersion+"'"))
  assert.ok(read('AUDIO-ATTRIBUTION.html').includes('Основной курс '+book.appVersion))
  assert.ok(index.includes('v'+book.appVersion))
  assert.ok(files.current.startsWith("const BUILD='v"+book.appVersion+"'"))
  assert.equal(manifest.start_url,'./')
  assert.equal(manifest.scope,'./')
  assert.equal(manifest.id,'/baza-francais/')
  assert.equal(manifest.display,'standalone')
})

test('Офлайн-копия содержит все локальные ресурсы, их действующие хеши и все подключаемые модули',()=>{
  assert.ok(files.output===files.current,'Нужно сверить изменения и выполнить npm run build.')
  const declared=JSON.parse(files.current.split('FILES=')[1].split(';')[0])
  assert.deepEqual(declared,files.files)
  for(const path of ['reader.js','reader.css','tour.js','companions.js','companions.css','route.js','route.css','progress.js','progress.css','alpha6.html','media/ami.webp','media/lit.webp','media/campagne.webp']){
    assert.ok(Object.hasOwn(declared,path),path)
    if(!path.startsWith('media/'))assert.ok(index.includes('"'+path+'"'),path)
  }
  for(const path of Object.keys(declared))if(path.endsWith('.js'))new Script(read(path),{filename:path})
  new Script(files.current,{filename:'sw.js'})
  assert.equal(Object.keys(declared).filter(s=>s.startsWith('sound-')).length,28)
})

test('Контроль защищённых материалов по исходному commit сохраняет тексты, голос, схемы, персонажей и пилот',()=>{
  assert.equal(Object.keys(canon.files).length,83)
  for(const [path,expected] of Object.entries(canon.files))assert.equal(files.files[path],expected,path)
})

test('Технический состав всех WAV, FLAC и принятых MP3 проверен без нового синтеза',()=>{
  assert.deepEqual(checkAudio(),{wav:177,flac:2270,mp3:15})
})

test('Проверка отвергает изменённое аудио и повреждённую ссылку на введение во временной копии',()=>{
  const dir=mkdtempSync(join(tmpdir(),'baza-fr-test-'))
  try{
    const path=join(dir,'index.html')
    copyFileSync(join(docs,'index.html'),path)
    const broken=readFileSync(path,'utf8').replace('src="introduction.js"','src="missing-introduction.js"')
    writeFileSync(path,broken)
    assert.throws(()=>verifyLinks(readFileSync(path,'utf8'),files.files,manifest),/missing-introduction/)
    assert.notEqual(sha(readFileSync(path)),files.files['index.html'])
    assert.throws(()=>verifyLinks(index.replace('<script src="introduction.js"></script>',''),files.files,manifest),/Не подключено: introduction/)
    const clip=JSON.parse(read('voice.js').trim().slice('const N01_AUDIO='.length,-1))[0]
    const data=Buffer.from(clip,'base64')
    data.writeUInt32LE(22051,24)
    assert.throws(()=>checkClip(data.toString('base64'),false,'голос'),/частота/)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('Основная книга работает без внешней отправки ответов и доступа к микрофону',()=>{
  assert.match(index,/connect-src 'self'/)
  assert.match(index,/form-action 'self'/)
  for(const [,file] of index.matchAll(/<script src="([^"]+)"/g)){
    if(/^(voice|sound-)/.test(file))continue
    assert.doesNotMatch(read(file),/\b(?:getUserMedia|MediaRecorder|SpeechRecognition|webkitSpeechRecognition|sendBeacon|XMLHttpRequest|WebSocket|fetch)\s*\(/,file)
  }
})
