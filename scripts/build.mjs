import {readdir,readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const docs=new URL('../docs/',import.meta.url);
async function walk(dir=''){
 const entries=await readdir(new URL(dir,docs),{withFileTypes:true});
 const all=[];
 for(const e of entries){const rel=dir+e.name;if(e.isDirectory())all.push(...await walk(rel+'/'));else if(e.isFile()&&rel!=='sw.js'&&rel!=='.nojekyll')all.push(rel);}
 return all;
}
const files=(await walk()).sort();
for(const expected of ['index.html','manifest.webmanifest','js/app.js','js/clock.js','js/state.js','js/lesson.js','js/content.js','js/surfaces.js','css/base.css','css/surfaces.css','art/quartier.svg']){
 if(!files.includes(expected))throw Error('Missing: '+expected);
}
const {audioCatalog}=await import(new URL('js/content.js',docs));
for(const clip of Object.keys(audioCatalog)){
 if(!/^[\w-]+$/.test(clip))throw Error('Invalid audio id '+clip);
 const file='audio/'+clip+'.mp3';
 if(!files.includes(file)||(await stat(new URL(file,docs))).size<512)throw Error('Missing or empty audio: '+file);
}
const template=await readFile(new URL('sw-template.txt',import.meta.url),'utf8');
const digest=createHash('sha256').update(template);
for(const f of files){const v=await readFile(new URL(f,docs));digest.update(f+'\0').update(v);}
const version=digest.digest('hex').slice(0,16);
await writeFile(new URL('sw.js',docs),template.replace('__ASSETS__',JSON.stringify(files,null,2)).replace('__DIGEST__',version));
console.log('0.1.0 · '+files.length+' offline assets · '+Object.keys(audioCatalog).length+' audios · '+version);
