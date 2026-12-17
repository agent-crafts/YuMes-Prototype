const settingsPage=document.body.dataset.page;
let modelTab="Catalog",search="",message="";
const setupTypes=["OpenAI","Azure OpenAI","Anthropic","Google","Other"];
const integrationTypes=["GitHub","Jira","Azure DevOps","MCP","Other"];
const safeEndpoint=v=>{if(!v)return true;try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password&&!u.search&&!u.hash}catch{return false}};
const statuses=enabled=>'<span class="studio-pill" data-status="'+(enabled?"Active":"Disabled")+'">'+(enabled?"Enabled":"Disabled")+'</span>';
const heading=(title,actions="")=>'<div class="studio-profile-panel-heading"><h2>'+title+'</h2><div class="studio-row-actions">'+actions+'</div></div>';
const action=(id,label)=>'<button class="btn primary" id="'+id+'">'+icon("plus")+label+'</button>';
const panel=x=>'<section class="panel studio-profile-panel settings-panel">'+x+'</section>';
const table=(headers,rows)=>'<div class="settings-table-wrap"><table class="skill-version-table"><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join("")+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
const empty=(n,msg)=>'<tr><td colspan="'+n+'" class="sub">'+msg+'</td></tr>';
const field=(label,name,value="",opts="")=>'<div class="studio-field"><label for="setting-'+name+'">'+label+'</label><input id="setting-'+name+'" name="'+name+'" value="'+esc(value)+'" '+opts+'></div>';
const select=(label,name,items,value)=>'<div class="studio-field"><label for="setting-'+name+'">'+label+'</label><select id="setting-'+name+'" name="'+name+'">'+items.map(x=>'<option value="'+esc(x.value)+'" '+(x.value===value?"selected":"")+'>'+esc(x.label)+'</option>').join("")+'</select></div>';
const check=(name,label,value)=>'<label class="settings-check"><input type="checkbox" name="'+name+'" '+(value?"checked":"")+'>'+label+'</label>';
const listOptions=xs=>xs.map(x=>({value:x,label:x}));
const feedback=()=>'<p class="skill-feedback" role="status" id="settings-feedback">'+esc(message)+'</p>';
const dialogHTML='<dialog class="studio-profile-dialog" id="settings-dialog" aria-labelledby="settings-dialog-title"></dialog>';
function editDialog(title,fields,onSave){
 const dialog=document.querySelector("#settings-dialog");
 dialog.innerHTML='<form class="studio-form"><div class="studio-dialog-heading"><h2 id="settings-dialog-title">'+title+'</h2></div><div class="settings-form">'+fields+'</div><p class="sub" role="status" id="settings-error"></p><div class="studio-footer"><button type="button" id="cancel-setting" class="btn">Cancel</button>'+saveButton("Save changes")+'</div></form>';
 dialog.querySelector("#cancel-setting").onclick=()=>dialog.close();
 dialog.querySelector("form").onsubmit=e=>{e.preventDefault();const form=e.target,values=Object.fromEntries(new FormData(form)),error=onSave(values);if(error){dialog.querySelector("#settings-error").textContent=error;return}dialog.close();draw()};
 dialog.showModal();
}
function editProvider(provider){
 editDialog(provider?"Edit provider":"Add provider",field("Name","name",provider?.name||"","required maxlength=80")+select("Provider type","type",listOptions(setupTypes),provider?.type||"OpenAI")+field("Endpoint (optional)","endpoint",provider?.endpoint||"","type=url placeholder=https://api.example.com")+check("enabled","Enabled",provider?.enabled!==false)+'<p class="sub">Configuration only. API credentials and live connectivity are not stored in the prototype.</p>',v=>{
 const name=v.name.trim(),endpoint=v.endpoint.trim(),p=platformSettings();if(!name)return "Enter a provider name.";if(p.providers.some(x=>x.id!==provider?.id&&x.name.toLowerCase()===name.toLowerCase()))return "Provider name already exists.";if(!safeEndpoint(endpoint))return "Enter an HTTP(S) endpoint without credentials, query or fragment.";updatePlatform(state=>{const item={id:provider?.id||crypto.randomUUID(),name,type:v.type,endpoint,enabled:!!v.enabled};if(provider)Object.assign(state.providers.find(x=>x.id===provider.id),item);else state.providers.push(item)});message="Provider saved.";return null})
}
function editModel(model){
 const p=platformSettings();if(!p.providers.length){message="Add a provider first.";draw();return}
 editDialog(model?"Edit model":"Add model",field("Model ID","id",model?.id||"","required maxlength=120 "+(model?"readonly":"placeholder=provider-model-id"))+field("Display name","label",model?.label||"","required maxlength=100")+select("Provider","providerId",p.providers.map(x=>({value:x.id,label:x.name+(x.enabled?"":" · Disabled")})),model?.providerId||p.providers[0].id)+check("sampling","Supports configurable temperature",model?.sampling!==false)+check("enabled","Enabled",model?.enabled!==false),v=>{
 const id=v.id.trim(),label=v.label.trim(),p=platformSettings();if(!id||!label)return "Enter a model ID and display name.";if(!/^[a-zA-Z0-9._:/-]+$/.test(id))return "Use letters, numbers, dots, slashes, colons, underscores or hyphens.";if(p.models.some(x=>x.id===id&&x.id!==model?.id))return "Model ID already exists.";if(!p.providers.some(x=>x.id===v.providerId))return "Select a provider.";updatePlatform(state=>{const item={id,label,providerId:v.providerId,sampling:!!v.sampling,enabled:!!v.enabled};if(model)Object.assign(state.models.find(x=>x.id===model.id),item);else state.models.push(item)});message="Model saved.";return null})
}
function drawModels(){
 const data=db.read(),p=platformSettings(data);
 render("Models","Manage providers and models available to agents.",'<div class="agent-studio settings-workspace">'+panel('<nav class="instruction-tabs settings-tabs" aria-label="Model management">'+["Catalog","Providers"].map(x=>'<button data-settings-tab="'+x+'" aria-current="'+(modelTab===x?"page":"false")+'">'+x+'</button>').join("")+'</nav>'+feedback()+'<div id="model-settings-body"></div>')+dialogHTML+'</div>');
 const host=document.querySelector("#model-settings-body");
 document.querySelectorAll("[data-settings-tab]").forEach(b=>b.onclick=()=>{modelTab=b.dataset.settingsTab;search="";message="";draw()});
 if(modelTab==="Providers"){
   host.innerHTML=heading("Providers",action("add-provider","Add provider"))+table(["Provider","Type","Status","Actions"],p.providers.map((x,i)=>'<tr><td><strong>'+esc(x.name)+'</strong>'+(x.endpoint?'<p class="sub">'+esc(x.endpoint)+'</p>':"")+'</td><td>'+esc(x.type)+'</td><td>'+statuses(x.enabled)+'</td><td><button class="btn" data-provider-index="'+i+'">Edit</button></td></tr>').join("")||empty(4,"No providers configured."));
   host.querySelector("#add-provider").onclick=()=>editProvider(null);host.querySelectorAll("[data-provider-index]").forEach(b=>b.onclick=()=>editProvider(p.providers[Number(b.dataset.providerIndex)]));return
 }
 host.innerHTML=heading("Model catalog",action("add-model","Add model"))+'<div class="settings-toolbar"><form id="default-model-form"><label for="default-model">Default model</label><select id="default-model">'+platformModelOptions(p.defaultModel,data)+'</select><button class="btn" type="submit">Save</button></form><input class="roster-search" id="model-catalog-search" type="search" placeholder="Search models…" aria-label="Search models" value="'+esc(search)+'"></div><div id="model-table"></div>';
 host.querySelector("#add-model").onclick=()=>editModel(null);
 host.querySelector("#default-model-form").onsubmit=e=>{e.preventDefault();const value=host.querySelector("#default-model").value;updatePlatform(state=>state.defaultModel=value);message="Default model saved.";draw()};
 function drawTable(){const all=platformModels(data,false),q=search.trim().toLowerCase(),rows=all.filter(x=>(x.label+" "+x.id+" "+x.provider).toLowerCase().includes(q));host.querySelector("#model-table").innerHTML=table(["Model","Provider","Status","Actions"],rows.map(x=>'<tr><td><strong>'+esc(x.label)+'</strong><p class="sub">'+esc(x.id)+'</p></td><td>'+esc(x.provider)+'</td><td>'+statuses(x.available)+(x.id===p.defaultModel?' <span class="studio-pill">Default</span>':"")+'</td><td><button class="btn" data-model-index="'+p.models.findIndex(y=>y.id===x.id)+'">Edit</button></td></tr>').join("")||empty(4,"No matching models."));host.querySelectorAll("[data-model-index]").forEach(b=>b.onclick=()=>editModel(p.models[Number(b.dataset.modelIndex)]))}
 host.querySelector("#model-catalog-search").oninput=e=>{search=e.target.value;drawTable()};drawTable();
}
function editIntegration(integration){
 editDialog(integration?"Edit integration":"Add integration",field("Name","name",integration?.name||"","required maxlength=80")+select("Type","type",listOptions(integrationTypes),integration?.type||"GitHub")+field("Endpoint (optional)","endpoint",integration?.endpoint||"","type=url placeholder=https://example.com")+check("enabled","Enabled",integration?.enabled!==false)+'<p class="sub">Prototype configuration only. Authentication and connectivity are not implemented.</p>',v=>{
 const name=v.name.trim(),endpoint=v.endpoint.trim(),p=platformSettings();if(!name)return "Enter an integration name.";if(p.integrations.some(x=>x.id!==integration?.id&&x.name.toLowerCase()===name.toLowerCase()))return "Integration name already exists.";if(!safeEndpoint(endpoint))return "Enter an HTTP(S) endpoint without credentials, query or fragment.";updatePlatform(state=>{const item={id:integration?.id||crypto.randomUUID(),name,type:v.type,endpoint,enabled:!!v.enabled};if(integration)Object.assign(state.integrations.find(x=>x.id===integration.id),item);else state.integrations.push(item)});message="Integration saved.";return null})
}
function drawIntegrations(){
 const p=platformSettings();render("Integrations","Manage external system configurations.",'<div class="agent-studio settings-workspace">'+panel(heading("Connections",action("add-integration","Add integration"))+feedback()+table(["Integration","Type","Status","Actions"],p.integrations.map((x,i)=>'<tr><td><strong>'+esc(x.name)+'</strong>'+(x.endpoint?'<p class="sub">'+esc(x.endpoint)+'</p>':"")+'</td><td>'+esc(x.type)+'</td><td>'+statuses(x.enabled)+' <span class="sub">Not connected</span></td><td><button class="btn" data-integration-index="'+i+'">Edit</button></td></tr>').join("")||empty(4,"No integrations configured.")))+dialogHTML+'</div>');
 document.querySelector("#add-integration").onclick=()=>editIntegration(null);document.querySelectorAll("[data-integration-index]").forEach(b=>b.onclick=()=>editIntegration(p.integrations[Number(b.dataset.integrationIndex)]))
}
function drawGeneral(){
 const p=platformSettings(),g=p.general;
 render("General","Manage workspace identity and preferences.",'<div class="agent-studio settings-workspace">'+panel(heading("Workspace")+feedback()+'<form id="general-settings" class="settings-form">'+field("Workspace name","workspaceName",g.workspaceName,"required maxlength=100")+select("Default language","language",listOptions(["English","Arabic"]),g.language)+field("Time zone","timezone",g.timezone,"required placeholder=Africa/Cairo")+'<div class="studio-footer">'+saveButton("Save changes")+'</div><p class="sub" id="general-error" role="status"></p></form>')+'</div>');
 document.querySelector("#general-settings").onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),workspaceName=v.workspaceName.trim(),timezone=v.timezone.trim();if(!workspaceName)return;try{new Intl.DateTimeFormat("en",{timeZone:timezone})}catch{document.querySelector("#general-error").textContent="Enter a valid IANA time zone.";return}updatePlatform(state=>state.general={workspaceName,language:v.language,timezone});document.querySelector(".header-date").textContent=workspaceName.toUpperCase();message="Workspace settings saved.";draw()};
}
function draw(){if(settingsPage==="settings-models")drawModels();else if(settingsPage==="settings-integrations")drawIntegrations();else drawGeneral()}
draw();
