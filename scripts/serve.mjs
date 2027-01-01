import http from "node:http";
import {readFile,stat} from "node:fs/promises";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import path from "node:path";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."),dist=path.join(root,"dist"),port=Number(process.env.PORT||4179);
const result=spawnSync(process.execPath,[path.join(root,"scripts/build.mjs")],{stdio:"inherit"});
if(result.status!==0)process.exit(result.status||1);
const type={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml"};
const csp="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
http.createServer(async(req,res)=>{try{
 if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405).end();return;}
 let target=path.resolve(dist,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
 if(target!==dist&&!target.startsWith(dist+path.sep)){res.writeHead(403).end();return;}
 if((await stat(target)).isDirectory())target=path.join(target,"index.html");
 const data=await readFile(target);res.writeHead(200,{"Content-Type":type[path.extname(target)]||"application/octet-stream","Content-Security-Policy":csp,"X-Content-Type-Options":"nosniff"}).end(req.method==="HEAD"?undefined:data);
}catch{res.writeHead(404,{"Content-Type":"text/plain; charset=utf-8","Content-Security-Policy":csp}).end("Not found");}}).listen(port,"127.0.0.1",()=>console.log("API Explorer preview: http://127.0.0.1:"+port));
