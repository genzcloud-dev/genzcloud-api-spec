(()=>{
"use strict";
const spec=window.GENZCLOUD_OPENAPI,model=window.GenzApiModel;
const $=sel=>document.querySelector(sel),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const list=$("#op-nav"),filter=$("#filter"),method=$("#method-filter"),auth=$("#auth-filter"),opRoot=$("#operation"),theme=$("#theme-toggle");
const rows=model.operations(spec);
$("#total-ops").textContent=String(rows.length);
let active=rows.find(r=>"#"+r.op.operationId===location.hash)||rows[0];
function setTheme(dark){document.documentElement.dataset.theme=dark?"dark":"light";theme.textContent=dark?"☀":"◐";theme.setAttribute("aria-label",dark?"Switch to light color theme":"Switch to dark color theme");try{localStorage.setItem("genz-api-theme",dark?"dark":"light");}catch{}}
theme.textContent=document.documentElement.dataset.theme==="dark"?"☀":"◐";theme.addEventListener("click",()=>setTheme(document.documentElement.dataset.theme!=="dark"));
async function copy(text,b){
 let ok=false;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);ok=true;}else{const a=el("textarea","sr-only");a.value=text;document.body.append(a);a.select();ok=document.execCommand("copy");a.remove();}}catch{}
 const old=b.textContent;b.textContent=ok?"Copied!":"Copy failed";setTimeout(()=>b.textContent=old,1300);
}
function copyButton(text){const b=el("button","copy-button","Copy");b.type="button";b.setAttribute("aria-label","Copy example");b.addEventListener("click",()=>copy(text,b));return b;}
function codeBlock(label,text){const box=el("div","code-block"),top=el("div","code-top"),pre=el("pre"),code=el("code",null,text);top.append(el("span",null,label),copyButton(text));pre.append(code);box.append(top,pre);return box;}
function heading(text){return el("h3","subheading",text);}
function schemaBlock(title,schema){const d=el("details","schema-panel"),s=el("summary",null,title),pre=el("pre",null,JSON.stringify(model.expand(spec,schema),null,2));d.append(s,pre);return d;}
function verb(row){return el("span","verb"+(row.method==="POST"?" post":""),row.method);}
function clearHash(){if(location.hash)history.replaceState(null,"",location.pathname+location.search);}
function drawOperation(row){
 opRoot.replaceChildren();
 if(!row){opRoot.append(el("div","empty-op","No endpoints match these filters."));return;}
 const head=el("div","op-heading");head.append(verb(row));const title=el("h2",null,row.op.summary);title.id="op-title";head.append(title,el("span","auth-pill",row.auth==="public"?"Public / no bearer":"Scoped bearer"));opRoot.append(el("div","caps",row.tag),head);
 const path=el("div","pathbar"),pathText="/api"+row.path;path.append(el("code",null,row.method+" "+pathText),copyButton(row.method+" "+pathText));opRoot.append(path,el("p",null,row.op.description));
 const tools=el("div","client-tools");let cli=el("span");cli.append(el("b",null,"CLI: "),document.createTextNode(row.op["x-cli-command"]));tools.append(cli);
 if(row.op["x-sdk-method"]){const sdk=el("span");sdk.append(el("b",null,"SDK: "),document.createTextNode(row.op["x-sdk-method"]));tools.append(sdk);}opRoot.append(tools);
 const grid=el("div","detail-grid"),left=el("div","details-column"),right=el("div","details-column");
 left.append(heading("Parameters"));
 const parameters=(row.op.parameters||[]).map(p=>model.resolve(spec,p));
 if(parameters.length){const wrap=el("div","table-wrap"),table=el("table","params"),thead=el("thead"),tr=el("tr"),tbody=el("tbody");["Name","Location","Required","Type"].forEach(x=>tr.append(el("th",null,x)));thead.append(tr);
 for(const p of parameters){const line=el("tr");[p.name,p.in,p.required?"Yes":"No",p.schema?.format||p.schema?.type||"value"].forEach(x=>line.append(el("td",null,x)));tbody.append(line);}table.append(thead,tbody);wrap.append(table);left.append(wrap);}else left.append(el("p",null,"No documented parameters."));
 if(row.op.requestBody){const [media,def]=Object.entries(row.op.requestBody.content)[0];left.append(heading("Request body"),el("p",null,media),schemaBlock("View request schema",def.schema));}
 const result=model.success(row),successHeader=heading("Success response"),status=el("div");status.append(el("span","status-ok",result.status),document.createTextNode(result.description));left.append(successHeader,status,schemaBlock("View response schema",result.schema));
 left.append(heading("Other responses"));const errors=el("div","table-wrap"),table=el("table","params"),body=el("tbody");Object.entries(row.op.responses).filter(([key])=>key!==result.status).forEach(([key,value])=>{const tr=el("tr");tr.append(el("td",null,key),el("td",null,value.description));body.append(tr);});table.append(body);errors.append(table);left.append(errors);
 right.append(heading("Example request"),codeBlock("HTTP · DOCUMENTATION ONLY",model.displayRequest(spec,row)),el("p","response-note","Illustrative HTTP format. The placeholder IDs, codes and bearer are not real credentials. Nothing executes here."));
 right.append(heading("Example response"),codeBlock("JSON · "+result.status,JSON.stringify(result.example??{},null,2)));
 if(result.redacted)right.append(el("p","response-note","Sensitive login data is deliberately redacted. The displayed placeholder is not a valid code or credential."));
 else right.append(el("p","response-note","Synthetic example, not a live response. The actual server may include additional fields."));
 grid.append(left,right);opRoot.append(grid);
}
function drawNav(initial=false){
 const matching=model.filterOperations(rows,{query:filter.value,method:method.value,auth:auth.value});
 $("#route-count").textContent=String(matching.length);
 $("#filter-status").textContent=matching.length+" matching operations.";
 if(!matching.includes(active)){active=matching[0];if(!active)clearHash();}
 list.replaceChildren();
 if(!matching.length){list.append(el("p","empty","No matching endpoints."));drawOperation(null);return;}
 for(const tag of [...new Set(matching.map(r=>r.tag))]){const group=el("section","nav-group");group.append(el("h3",null,tag));for(const row of matching.filter(r=>r.tag===tag)){const b=el("button","nav-op");b.type="button";b.setAttribute("aria-current",String(row===active));b.append(verb(row),el("span",null,row.op.summary));b.addEventListener("click",()=>{active=row;history.replaceState(null,"","#"+row.op.operationId);drawNav();if(window.matchMedia("(max-width: 710px)").matches)opRoot.scrollIntoView({block:"start"});});group.append(b);}list.append(group);}
 drawOperation(active);
}
[filter,method,auth].forEach(x=>x.addEventListener(x===filter?"input":"change",drawNav));document.addEventListener("keydown",e=>{if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();filter.focus();}});
 window.addEventListener("hashchange",()=>{const row=rows.find(r=>"#"+r.op.operationId===location.hash);if(row){filter.value="";method.value="";auth.value="";active=row;drawNav();}});
 drawNav(true);
})();
