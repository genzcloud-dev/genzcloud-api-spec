import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import vm from "node:vm";
import net from "node:net";
import {spawn,spawnSync} from "node:child_process";
import Ajv from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import SwaggerParser from "@apidevtools/swagger-parser";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const spec=JSON.parse(await readFile(path.join(root,"openapi.json"),"utf8"));
const context={window:{}};
vm.runInNewContext(await readFile(path.join(root,"site/model.js"),"utf8"),context);
const model=context.window.GenzApiModel,rows=model.operations(spec);
const expected=[
 "GET /health","POST /cli/device/start","POST /cli/device/poll","GET /auth/me","POST /auth/logout",
 "GET /projects/defaults","GET /projects","POST /projects","GET /projects/{projectId}/deployments",
 "GET /projects/{projectId}/deployments/{deploymentId}","POST /projects/{projectId}/deployments/upload","POST /projects/{projectId}/deployments/github"
].sort();
const ajv=new Ajv({strict:false,allErrors:true});addFormats(ajv);ajv.addFormat("binary",true);
const check=(schema,value,label)=>{const validator=ajv.compile(model.expand(spec,schema));assert.equal(validator(value),true,label+": "+JSON.stringify(validator.errors));};
test("OpenAPI 3.1 structural validation and internal references",async()=>{const checked=await SwaggerParser.validate(structuredClone(spec),{resolve:{file:false,http:false}});assert.equal(checked.openapi,"3.1.0");assert.equal(checked.info.version,"0.1.0");});
test("precise hosted allowlist and security scheme; unsupported endpoints absent",()=>{
 assert.deepEqual(Array.from(rows,r=>r.method+" "+r.path).sort(),expected);
 assert.equal(spec.servers.length,1);assert.equal(spec.servers[0].url,"https://genzcloud.site/api");
 assert.equal(spec.components.securitySchemes.scopedBearer.scheme,"bearer");
 assert.equal(new Set(Array.from(rows,r=>r.op.operationId)).size,12);
 for(const r of rows){const publicExpected=["/health","/cli/device/start","/cli/device/poll"].includes(r.path);assert.equal(r.auth,publicExpected?"public":"scoped");if(r.method==="POST")assert.ok(r.op.parameters.some(p=>model.resolve(spec,p).in==="header"&&model.resolve(spec,p).name==="Origin"&&model.resolve(spec,p).schema.const==="https://genzcloud.site"&&model.resolve(spec,p).required===true));}
});
test("request and response examples validate against resolved JSON Schemas",()=>{
 let validated=0;
 for(const row of rows){
  const bodies=row.op.requestBody?.content||{};
  for(const media of Object.values(bodies))if(media.example!==undefined){check(media.schema,media.example,row.op.operationId+" request");validated++;}
  for(const resp of Object.values(row.op.responses))for(const media of Object.values(resp.content||{}))if(media.example!==undefined){check(media.schema,media.example,row.op.operationId+" response");validated++;}
 }
 assert.ok(validated>=35);
 const create=spec.components.schemas.CreateProject;
 const valid=ajv.compile(create);assert.equal(valid({name:"My site",kind:"react-vite",sourceKind:"zip"}),true);assert.equal(valid({name:"My site",kind:"docker",sourceKind:"zip"}),false);
 const upload=spec.paths["/projects/{projectId}/deployments/upload"].post.requestBody.content["multipart/form-data"];assert.equal(model.expand(spec,upload.schema).properties.file.format,"binary");assert.deepEqual(Array.from(model.expand(spec,upload.schema).required),["file"]);
});
test("device examples are redacted, no sensitive sample credentials, and no bearer sent for public routes",()=>{
 for(const r of rows.filter(r=>r.path.startsWith("/cli/device/"))){
  const rendered=model.success(r);assert.equal(rendered.redacted,true);assert.match(JSON.stringify(rendered.example),/REDACTED/);assert.doesNotMatch(JSON.stringify(r.op.responses),/"(?:deviceCode|userCode|accessToken)"\s*:\s*"(?:[A-Za-z0-9_-]{43}|[A-Z2-9]{5}-[A-Z2-9]{5}|gzc_cli_[^"]+)"/);
  assert.doesNotMatch(model.displayRequest(spec,r),/Authorization:/);
 }
 const poll=rows.find(r=>r.path.endsWith("/poll"));assert.match(model.displayRequest(spec,poll),/REDACTED/);
 for(const r of rows.filter(r=>r.auth==="scoped"))assert.match(model.displayRequest(spec,r),/Authorization: Bearer <AUTHORIZED_SCOPED_SESSION>/);
});
test("offline route filters and rendered request shape",()=>{
 assert.equal(model.filterOperations(rows,{method:"POST",auth:"public"}).length,2);
 assert.equal(model.filterOperations(rows,{query:"ZIP",method:"POST",auth:"scoped"}).length,2); // upload + ZIP-source project
 assert.equal(model.filterOperations(rows,{query:"impossible route"}).length,0);
 const get=rows.find(r=>r.op.operationId==="listProjects");assert.match(model.displayRequest(spec,get),/GET \/api\/projects\?page=1&pageSize=100 HTTP\/1.1/);
 const upload=rows.find(r=>r.op.operationId==="deployZip");assert.match(model.displayRequest(spec,upload),/Field: file/);
 const github=rows.find(r=>r.op.operationId==="deployGitHub");assert.match(model.displayRequest(spec,github),/"repo": "owner\/repo"/);
 const detail=rows.find(r=>r.op.operationId==="getDeployment");assert.match(model.displayRequest(spec,detail),/11111111-1111-4111-8111-111111111111\/deployments\/22222222-2222-4222-8222-222222222222/);
});
test("static explorer is truly read-only and has no credential inputs",async()=>{
 const html=await readFile(path.join(root,"site/index.html"),"utf8");
 assert.match(html,/connect-src 'none'/);assert.match(html,/form-action 'none'/);assert.match(html,/Read-only explorer/);
 assert.doesNotMatch(html,/<form|type="password"|<script[^>]+src="https?:\/\//i);
 for(const rel of ["site/explorer.js","site/model.js","site/theme-init.js"]){
  const code=await readFile(path.join(root,rel),"utf8");new vm.Script(code);
  assert.doesNotMatch(code,/\bfetch\s*\(|XMLHttpRequest|new\s+WebSocket|navigator\.sendBeacon|innerHTML\s*=/);
 }
});
test("actual local static entry point serves bundled API reference and refuses mutations",async()=>{
 const socket=net.createServer();await new Promise(r=>socket.listen(0,"127.0.0.1",r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const child=spawn(process.execPath,[path.join(root,"scripts/serve.mjs")],{cwd:root,env:{...process.env,PORT:String(port)},stdio:["ignore","pipe","pipe"]});
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Local server startup timeout")),15000);child.stdout.on("data",d=>{if(String(d).includes("API Explorer preview:")){clearTimeout(timer);resolve();}});child.on("error",reject);child.on("exit",code=>{clearTimeout(timer);reject(Error("Server exited "+code));});});
  const origin="http://127.0.0.1:"+port,home=await fetch(origin+"/");assert.equal(home.status,200);assert.match(home.headers.get("content-security-policy"),/connect-src 'none'/);assert.match(await home.text(),/Read-only explorer/);
  const json=await fetch(origin+"/openapi.json");assert.equal(json.status,200);assert.deepEqual(await json.json(),spec);
  for(const file of ["explorer.css","model.js","explorer.js","theme-init.js","spec-data.js","favicon.svg"]){const r=await fetch(origin+"/"+file);assert.equal(r.status,200,file);assert.ok((await r.text()).length>50,file);}
  const bundled=await (await fetch(origin+"/spec-data.js")).text(),sandbox={window:{}};vm.runInNewContext(bundled,sandbox);assert.deepEqual(JSON.parse(JSON.stringify(sandbox.window.GENZCLOUD_OPENAPI)),spec);
  assert.equal((await fetch(origin+"/api/projects",{method:"POST"})).status,405);assert.equal((await fetch(origin+"/missing")).status,404);
 }finally{child.kill();}
});
