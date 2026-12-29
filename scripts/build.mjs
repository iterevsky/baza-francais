// Исходный код обработчиков находится в docs/sw.js. Первая строка — результат сборки.
// npm run check ничего не переписывает. Проверяем байты, которые получит браузер.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync, readdirSync, writeFileSync, renameSync, rmSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {fileURLToPath} from 'node:url'

export const docs=fileURLToPath(new URL('../docs/',import.meta.url))
export const sha=data=>createHash('sha256').update(data).digest('hex')

function list(root,prefix=''){
  const paths=[]
  for (const entry of readdirSync(join(root,prefix),{withFileTypes:true})){
    const file=prefix+entry.name
    if (file==='sw.js'||file==='.nojekyll'||/^([.]DS_Store|Thumbs.db|desktop.ini)$/i.test(entry.name))continue
    assert.ok(!entry.isSymbolicLink()&&/^[a-z0-9][a-z0-9_.-]*$/i.test(entry.name),'Недопустимый путь: '+file)
    if (entry.isDirectory()) paths.push(...list(root,file+'/'))
    else {
      assert.ok(entry.isFile()&&/\.(html|webmanifest|js|css|json|png|webp|svg|txt|mp3)$/i.test(file),'Непредусмотренный ресурс: '+file)
      paths.push(file)
    }
  }
  return paths.sort()
}

export function verifyLinks(html,files,manifest){
  const paths=[...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(m=>m[1]).filter(v=>!v.startsWith('#'))
  for(const icon of manifest.icons) paths.push(icon.src)
  for(const path of paths) assert.ok(Object.hasOwn(files,path.replace(/^\.\//,'')),'Нет ресурса: '+path)
  for(const need of ['reader.js','reader.css','tour.js','companions.js','companions.css','chapter.js','chapter.css','introduction.js','introduction.css','start.js','listening.js','manifest.webmanifest','edition.js','atlas.js','core.js','suite.js','course211.js','feedback.js','study.js','recall.js','academy.js','workshops.js','blitz.js','transfer.js','voice.js','voice2.js','voice3.js','voice4.js','banks.js']){
    assert.ok(paths.includes(need),'Не подключено: '+need)
  }
  for(const need of Object.keys(files).filter(name=>/^sound-\d+\.js$/.test(name)))
    assert.equal(paths.filter(v=>v===need).length,0,need+' не должен целиком загружаться при старте')
}

// Отдельный указатель имён. Сами банки всегда остаются в проверяемом кэше.
// Порядок ключей и имена дублей сохраняются как в исходном AUDIO_IV.
export function audioIndex(root=docs){
  const banks={}
  for(const path of list(root).filter(p=>/^sound-\d{2}\.js$/.test(p))){
    const raw=readFileSync(join(root,path),'utf8').trim()
    assert.ok(raw.startsWith('Object.assign(AUDIO_IV,')&&raw.endsWith(');'),path)
    banks[path]=Object.keys(JSON.parse(raw.slice(raw.indexOf(',')+1,-2)))
  }
  return 'const audioBanksFR='+JSON.stringify(banks)+';\n'
}

export function build(root=docs){
  const read=name=>readFileSync(join(root,name),'utf8')
  const files=Object.fromEntries(list(root).map(p=>[p,sha(readFileSync(join(root,p)))]))
  assert.ok(read('banks.js')===audioIndex(root),'Нужно пересобрать указатель записей')
  const release=JSON.parse(read('release.json'))
  const version=release.appVersion
  assert.match(version,/^\d+\.\d+\.\d+$/)
  for(const path of Object.keys(release.audioBanks))assert.ok(Object.hasOwn(files,path),'Нет аудиобанка: '+path)
  verifyLinks(read('index.html'),files,JSON.parse(read('manifest.webmanifest')))
  const worker=read('sw.js')
  assert.match(worker,/^const BUILD=.+FILES=\{.*\};\r?\n/)
  const source=worker.slice(worker.indexOf('\n')+1)
  const digest=sha(JSON.stringify([version,files,source]))
  const header="const BUILD='v"+version+"', DIGEST='"+digest+"', FILES="+JSON.stringify(files)+";\n"
  return {version,files,digest,current:worker,output:header+source}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const check=process.argv.includes('--check')
  if(!check)writeFileSync(join(docs,'banks.js'),audioIndex())
  const {version,files,digest,current,output}=build()
  if(output!==current){
    if(check)throw Error('Список офлайн-файлов или хеши устарели. Сверьте изменения и запустите npm run build.')
    const tmp=join(docs,'sw.js.tmp')
    try{
      writeFileSync(tmp,output,{flag:'wx'})
      renameSync(tmp,join(docs,'sw.js'))
    }catch(e){
      if(e.code!=='EEXIST')rmSync(tmp,{force:true})
      throw e
    }
  }
  console.log(version+' · '+Object.keys(files).length+' ресурсов · '+digest)
}
