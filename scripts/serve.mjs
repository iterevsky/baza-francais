import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';
const root=fileURLToPath(new URL('../docs/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.txt':'text/plain; charset=utf-8','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.m4a':'audio/mp4'};
const port=Number(process.env.PORT??process.argv[2]??4173);
createServer(async(req,res)=>{
  if (!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
  try{
    let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (path.startsWith('/baza-francais/'))path=path.slice('/baza-francais'.length);
    if(path==='/') path='/index.html';
    const target=resolve(root,'.'+path);
    if(!target.startsWith(resolve(root)+sep)||target.includes(String.fromCharCode(0))){res.writeHead(403).end();return;}
    const s=await stat(target);
    if(!s.isFile()) throw Error('not a file');
    res.writeHead(200,{'Content-Type':types[extname(target)]??'application/octet-stream','Content-Length':s.size,'Cache-Control':'no-cache','Permissions-Policy':'microphone=(), camera=(), geolocation=()','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();else createReadStream(target).pipe(res);
  }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Файл не найден.');}
}).listen(port,'127.0.0.1',()=>console.log('БАЗА. FRANÇAIS · http://localhost:'+port+'/baza-francais/'));
