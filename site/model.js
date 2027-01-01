(()=>{
"use strict";
function resolve(spec,item){if(!item?.$ref)return item;const value=item.$ref;if(!value.startsWith("#/"))throw Error("External references are not permitted");return value.slice(2).split("/").reduce((obj,key)=>obj?.[key.replace(/~1/g,"/").replace(/~0/g,"~")],spec);}
function expand(spec,item,seen=new Set()){
 if(Array.isArray(item))return item.map(x=>expand(spec,x,seen));
 if(item&&typeof item==="object"){
  if(item.$ref){if(seen.has(item.$ref))return item;return expand(spec,resolve(spec,item),new Set([...seen,item.$ref]));}
  return Object.fromEntries(Object.entries(item).map(([key,value])=>[key,expand(spec,value,seen)]));
 }
 return item;
}
function operations(spec){return Object.entries(spec.paths).flatMap(([path,methods])=>Object.entries(methods).filter(([method])=>["get","post"].includes(method)).map(([method,op])=>({path,method:method.toUpperCase(),op,tag:op.tags[0],auth:(op.security??spec.security).length?"scoped":"public"})));}
function filterOperations(rows,{query="",method="",auth=""}={}){
 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 return rows.filter(r=>(!method||r.method===method)&&(!auth||r.auth===auth)&&words.every(w=>[r.method,r.path,r.op.summary,r.op.description,r.tag,r.op.operationId,r.op["x-cli-command"],r.op["x-sdk-method"]].join(" ").toLowerCase().includes(w)));
}
function displayRequest(spec,row){
 const params=(row.op.parameters||[]).map(p=>resolve(spec,p));
 let route="/api"+row.path.replace(/\{([^}]+)\}/g,(_,n)=>String(params.find(p=>p.in==="path"&&p.name===n)?.example??"{"+n+"}"));
 const query=params.filter(p=>p.in==="query"&&p.example!==undefined).map(p=>encodeURIComponent(p.name)+"="+encodeURIComponent(p.example)).join("&");if(query)route+="?"+query;
 const lines=[row.method+" "+route+" HTTP/1.1","Host: genzcloud.site","Accept: application/json"];
 if(row.auth==="scoped")lines.push("Authorization: Bearer <AUTHORIZED_SCOPED_SESSION>");
 if(row.method==="POST")lines.push("Origin: https://genzcloud.site");
 const body=row.op.requestBody?.content;if(body){const [media,definition]=Object.entries(body)[0];lines.push("Content-Type: "+media+(media==="multipart/form-data"?"; boundary=<generated-boundary>":""));lines.push("");const value=row.op["x-display-request"]??definition.example;if(media==="multipart/form-data")lines.push("Field: file","Filename: my-site.zip","[ZIP binary omitted]");else if(value!==undefined)lines.push(JSON.stringify(value,null,2));}
 return lines.join("\n");
}
function success(row){const status=Object.keys(row.op.responses).find(v=>/^2\d\d$/.test(v)),resp=row.op.responses[status],media=resp.content?.["application/json"];return {status,description:resp.description,schema:media?.schema,example:row.op["x-display-response"]??media?.example,redacted:!!row.op["x-example-redacted"]};}
window.GenzApiModel={resolve,expand,operations,filterOperations,displayRequest,success};
})();
