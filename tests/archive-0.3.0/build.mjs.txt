import {readdir,readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const docs=new URL('../docs/',import.meta.url);
async function walk(dir=''){
 const entries=await readdir(new URL(dir,docs),{withFileTypes:true});
 const all=[];
 for (const e of entries) {
   if (e.name.startsWith('.') || /^(?:thumbs\.db|desktop\.ini|node_modules)$/i.test(e.name) || /(?:\.tmp|\.log|~)$/i.test(e.name)) continue;
   const rel=dir+e.name;
   if(e.isDirectory())all.push(...await walk(rel+'/'));
   else if(e.isFile()&&rel!=='sw.js')all.push(rel);
 }
 return all;
}
const files=(await walk()).sort();
for(const expected of ['index.html','manifest.webmanifest','js/app.js','js/clock.js','js/state.js','js/lesson.js','js/content.js','js/surfaces.js','js/day.js','js/day-content.js','css/base.css','css/surfaces.css','css/day.css','js/book.js','js/book-content.js','css/book.css','art/quartier.svg']){
 if(!files.includes(expected))throw Error('Missing: '+expected);
}
const {audioCatalog}=await import(new URL('js/content.js',docs));
for(const clip of Object.keys(audioCatalog)){
 if(!/^[\w-]+$/.test(clip))throw Error('Invalid audio id '+clip);
 const file='audio/'+clip+'.mp3';
 if(!files.includes(file)||(await stat(new URL(file,docs))).size<512)throw Error('Missing or empty audio: '+file);
}
const rawTemplate=await readFile(new URL('sw-template.txt',import.meta.url),'utf8');
const template=rawTemplate.replace(/\r\n/g,'\n');
const digest=createHash('sha256').update(template);
// Git may check out text as CRLF on Windows; cache identity describes the same source.
const isText=/\.(?:html|js|css|svg|json|webmanifest|txt)$/i;
for(const f of files){const v=await readFile(new URL(f,docs));digest.update(f+'\0').update(isText.test(f)?v.toString('utf8').replace(/\r\n/g,'\n'):v);}
const version=digest.digest('hex').slice(0,16);
const output=template.replace('__ASSETS__',JSON.stringify(files,null,2)).replace('__DIGEST__',version);
await writeFile(new URL('sw.js',docs),rawTemplate.includes('\r\n')?output.replace(/\n/g,'\r\n'):output);
console.log('0.3.0 · '+files.length+' offline assets · '+Object.keys(audioCatalog).length+' audios · '+version);
