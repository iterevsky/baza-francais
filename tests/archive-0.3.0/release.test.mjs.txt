import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {readFile,readdir,stat} from 'node:fs/promises';
import {audioCatalog,practiceAudio,lessonSteps,vocab} from '../docs/js/content.js';
const path=(part)=>new URL('../docs/'+part,import.meta.url);
const text=part=>readFile(path(part),'utf8');
test('Набор материалов точной версии самодостаточен и кэшируется целиком',async()=>{
 const sw=await text('sw.js');
 const manifest=JSON.parse(await text('manifest.webmanifest'));
 assert.equal(manifest.id,'/baza-francais/');
 assert.equal(manifest.start_url,'./');
 assert.equal(manifest.scope,'./');
 assert.ok((await stat(path('.nojekyll'))).isFile());
 const files=JSON.parse(sw.match(/const staticFiles = (\[[\s\S]*?\]);/)[1]);
 assert.equal(new Set(files).size,files.length);
 for(const f of files){assert.ok((await stat(path(f))).size>0,f);assert.doesNotMatch(f,/^\//);}
 for(const id of Object.keys(audioCatalog))assert.ok(files.includes('audio/'+id+'.mp3'),id);
 for(const id of practiceAudio)assert.ok(audioCatalog[id]&&!audioCatalog[id].hidden,id);
 assert.ok(lessonSteps.length>=7);
 assert.ok(vocab.length>=5);
 assert.ok(files.includes('audio/CREDITS.txt'));
});
test('В опубликованном коде нет захвата голоса, распознавания или внешних клиентов',async()=>{
 const corpus=await Promise.all((await readdir(path('js/'))).filter(x=>x.endsWith('.js')).map(x=>text('js/'+x)));
 corpus.push(await text('index.html'));
 for(const s of corpus){
   assert.doesNotMatch(s,/getUserMedia|webkitSpeechRecognition|\bSpeechRecognition\b|\bMediaRecorder\b|sendBeacon|new WebSocket|RTCPeerConnection|https?:\/\/(?:api|analytics)\./i);
   assert.doesNotMatch(s,/<(?:script|iframe)\b[^>]*(?:src|href)=['"](?:https?:)?\/\//i);
 }
});
