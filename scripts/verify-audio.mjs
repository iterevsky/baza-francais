// Проверка уже поставленной озвучки. Не запускает синтез и не обращается к сети.
import {readFileSync, readdirSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {docs, sha} from './build.mjs'

export function checkClip(base64,flac,id){
  const data=Buffer.from(base64,'base64')
  assert.ok(data.length>512&&data.toString('base64')===base64,id+' · содержимое')
  if(flac){
    assert.equal(data.toString('ascii',0,4),'fLaC',id)
    assert.equal(data[4]&127,0,id+' · STREAMINFO')
    assert.equal(data.readUIntBE(5,3),34,id)
    const stream=data.readBigUInt64BE(18)
    assert.equal(stream>>44n,22050n,id+' · частота')
    assert.equal((stream>>41n)&7n,0n,id+' · моно')
    assert.equal((stream>>36n)&31n,15n,id+' · 16 бит')
    assert.ok((stream&0xfffffffffn)>0n,id+' · длина')
  }else{
    assert.equal(data.toString('ascii',0,4),'RIFF',id)
    assert.equal(data.toString('ascii',8,16),'WAVEfmt ',id)
    assert.equal(data.readUInt32LE(4)+8,data.length,id)
    assert.equal(data.readUInt16LE(20),1,id+' · PCM')
    assert.equal(data.readUInt16LE(22),1,id+' · моно')
    assert.equal(data.readUInt32LE(24),22050,id+' · частота')
    assert.equal(data.readUInt16LE(34),16,id+' · 16 бит')
    assert.equal(data.toString('ascii',36,40),'data',id)
    assert.equal(data.readUInt32LE(40)+44,data.length,id+' · длина')
  }
}

export function checkAudio(root=docs){
  const read=path=>readFileSync(join(root,path))
  const canon=JSON.parse(readFileSync(new URL('../tests/canon.json',import.meta.url))).files
  const release=JSON.parse(read('release.json'))
  const pilot=readdirSync(join(root,'media')).filter(p=>p.endsWith('.mp3'))
  assert.equal(pilot.length,15)
  for(const file of [...pilot.map(p=>'media/'+p),'voice4.js'])assert.equal(sha(read(file)),canon[file],file)
  const sizes={'voice.js':53,'voice2.js':78,'voice3.js':46,...release.audioBanks}
  assert.equal(Object.keys(sizes).length,31)
  let wav=0,flac=0
  const keys=new Set()
  for(const [file,expected] of Object.entries(sizes)){
    const raw=read(file), packed=file.startsWith('sound-')
    assert.equal(sha(raw),canon[file],file)
    const code=raw.toString().trim()
    const values=JSON.parse(packed?code.slice(code.indexOf(',')+1,-2):code.slice(code.indexOf('=')+1,-1))
    assert.equal(Object.keys(values).length,expected,file)
    for(const [key,clip] of Object.entries(values)){
      const id=file+' · '+key
      checkClip(clip,packed,id)
      if(packed){
        assert.ok(!keys.has(key),'Дублирующееся имя: '+key)
        keys.add(key);flac++
      }else wav++
    }
  }
  assert.equal(wav+flac,release.clips)
  return {wav,flac,mp3:pilot.length}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(checkAudio())
