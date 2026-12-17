const skillId=new URLSearchParams(location.search).get("id");
function saveSkills(fn){const d=readSkills();fn(d.skills);db.write(d)}
const skillSlug=x=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x)&&x.length<=64;
const skillSave='<button class="btn primary" type="submit">'+saveIcon+'Save changes</button>';
const roleFields=s=>'<fieldset class="skill-role-fields"><legend>Applicable roles</legend><label class="skill-role-option"><input type="checkbox" data-all-roles '+(!skillRoles(s).length?"checked":"")+'>All roles</label><div class="skill-role-grid">'+roles.map(r=>'<label class="skill-role-option"><input type="checkbox" name="skill-role" value="'+r+'" '+(skillRoles(s).includes(r)?"checked":"")+'>'+roleLabel(r)+'</label>').join("")+'</div></fieldset>';
function wireRoles(host){const all=host.querySelector("[data-all-roles]"),choices=[...host.querySelectorAll('[name="skill-role"]')];function sync(){choices.forEach(c=>c.disabled=all.checked)}all.onchange=()=>{if(all.checked)choices.forEach(c=>c.checked=false);sync()};sync();return ()=>all.checked?[]:choices.filter(c=>c.checked).map(c=>c.value)}
function renameSkillReferences(data,oldName,newName){
 if(oldName===newName)return;
 // Skill IDs remain stable. Migrate only older name-based selections and grants.
 for(const a of data.agents||[]){
   const legacy=a.config?.Skills;
   if(legacy){const names=splitItems(legacy["Available skills"]);if(names.includes(oldName))legacy["Available skills"]=[...new Set(names.map(x=>x===oldName?newName:x))].join(", ")}
 }
 for(const employee of data.employees||[]){
   const grants=employee.agent?.grants;
   if(Array.isArray(grants?.Skills))grants.Skills=[...new Set(grants.Skills.map(x=>x===oldName?newName:x))];
 }
}
function skillDialog(s,done){
 const dialog=document.querySelector("#skill-dialog");
 dialog.innerHTML='<form class="studio-form"><div class="studio-dialog-heading"><h2 id="skill-dialog-title">'+(s?"Edit skill":"Add skill")+'</h2></div><div class="studio-field"><label for="skill-name">Name</label><input id="skill-name" required maxlength="64" pattern="[a-z0-9]+(-[a-z0-9]+)*" value="'+esc(s?.name||"")+'"><small>Lowercase letters, numbers and hyphens.</small></div><div class="studio-field"><label for="skill-desc">Description</label><textarea id="skill-desc" required maxlength="1024" rows="3">'+esc(s?.description||"")+'</textarea>'+(s?'<small>Profile description. Edit SKILL.md content in Versions.</small>':"")+'</div>'+roleFields({roles:s?.roles||[]})+'<div class="studio-footer"><button type="button" class="btn" id="cancel-skill">Cancel</button>'+skillSave.replace("Save changes",s?"Save changes":"Add skill")+'</div><p role="status" id="skill-error"></p></form>';
 const getRoles=wireRoles(dialog);
 dialog.querySelector("#cancel-skill").onclick=()=>dialog.close();
 dialog.querySelector("form").onsubmit=e=>{
   e.preventDefault();
   const name=dialog.querySelector("#skill-name").value.trim(),description=dialog.querySelector("#skill-desc").value.trim(),error=dialog.querySelector("#skill-error");
   if(!skillSlug(name)||!description){error.textContent="Enter a valid name and description.";return}
   const chosen=getRoles();
   if(!chosen.length&&!dialog.querySelector("[data-all-roles]").checked){error.textContent="Select at least one role or All roles.";return}
   const d=readSkills();
   if(d.skills.some(x=>x.id!==s?.id&&x.name===name)){error.textContent="Name already exists.";return}
   if(s){
     const item=d.skills.find(x=>x.id===s.id);
     if(!item){error.textContent="Skill no longer exists.";return}
     renameSkillReferences(d,item.name,name);
     Object.assign(item,{name,description,roles:chosen});
   }else d.skills.push({id:crypto.randomUUID(),name,description,roles:chosen,enabled:true,versions:[{number:1,status:"Draft",description,instructions:"",resources:[]}]});
   db.write(d);dialog.close();done();
 };
 dialog.showModal();
}
function roster(){const data=readSkills().skills;render("Skills","Reusable agent expertise",'<section class="studio-roster" aria-labelledby="skill-roster-heading"><div class="studio-group-heading skill-toolbar"><h2 id="skill-roster-heading">Workspace Skills</h2><div class="studio-roster-controls"><input id="skill-search" class="roster-search" type="search" placeholder="Search skills…" aria-label="Search skills"><select id="skill-role-filter" class="studio-role-filter" aria-label="Filter skills by role"><option value="">All roles</option>'+roles.map(r=>'<option value="'+r+'">'+roleLabel(r)+'</option>').join("")+'</select></div></div><ul class="studio-card-grid" id="skill-list" role="list"></ul></section><dialog class="studio-profile-dialog" id="skill-dialog" aria-labelledby="skill-dialog-title"></dialog>');document.querySelector(".studio-roster-header .panelhead").insertAdjacentHTML("beforeend",'<button class="btn primary studio-icon-button" id="add-skill" title="Add skill" aria-label="Add skill">'+icon("plus")+'</button>');const draw=()=>{const q=document.querySelector("#skill-search").value.trim().toLowerCase(),role=document.querySelector("#skill-role-filter").value;document.querySelector("#skill-list").innerHTML=data.filter(s=>(!role||skillApplies(s,role))&&(s.name+" "+s.description+" "+skillRoleLabel(s)).toLowerCase().includes(q)).map(s=>{const id=encodeURIComponent(s.id),status=s.enabled?"Active":"Disabled",v=activeSkill(s);return '<li class="panel studio-agent-card"><div class="studio-person"><span class="studio-icon">'+icon("memory")+'</span><div><h3><a href="skill-profile.html?id='+id+'">'+esc(s.name)+'</a></h3><p class="studio-card-role skill-card-roles" title="'+esc(skillRoleLabel(s))+'">'+esc(skillRoleLabel(s))+'</p></div></div><span class="studio-pill" data-status="'+status+'">'+status+'</span><div class="studio-card-footer"><span class="studio-model-badge">'+s.versions.length+' version'+(s.versions.length===1?"":"s")+'</span><div class="studio-card-actions"><a class="btn studio-version-button" href="skill-profile.html?id='+id+'&section=Versions" aria-label="Manage versions" title="Manage versions">'+icon("versions")+'<span>'+(v?"v"+v.number:"Draft")+'</span></a><a class="btn studio-icon-button" href="skill-profile.html?id='+id+'" aria-label="View skill" title="View skill">'+icon("eye")+'</a></div></div></li>'}).join("")||'<li class="panel studio-empty">No skills found.</li>'};document.querySelector("#skill-search").oninput=draw;document.querySelector("#skill-role-filter").onchange=draw;document.querySelector("#add-skill").onclick=()=>skillDialog(null,roster);draw()}

const params=new URLSearchParams(location.search);
const sections=["Overview","Skill","Resources","Versions","Settings"];
const folders=["references","scripts","assets"];
let section=sections.includes(params.get("section"))?params.get("section"):"Overview";
let selected=null,versionTab="Skill",versionOpen=false,resourcePath=null,addingResource=false,notice="";
const badge=v=>'<span class="studio-pill" data-status="'+esc(v.status==="Active"?"Active":v.status)+'">'+esc(v.status)+'</span>';
const yaml=(s,v)=>"---\nname: "+s.name+"\ndescription: "+JSON.stringify(v.description??s.description)+"\n---\n\n"+v.instructions;
function profile(){
 const s=readSkills().skills.find(x=>x.id===skillId);
 if(!s){render("Skill profile","Skill not found.",link("skills"));return}
 const active=activeSkill(s),v=s.versions.find(x=>x.number===selected)||active||s.versions[0],visible=active||s.versions[0];
 selected=v.number;
 const update=fn=>{saveSkills(all=>fn(all.find(x=>x.id===skillId)));profile()};
 function navigate(k){section=k;versionOpen=false;resourcePath=null;addingResource=false;notice="";profile()}
 function openVersion(n){selected=n;versionOpen=true;versionTab="Skill";resourcePath=null;addingResource=false;notice="";profile()}
 function makeDraft(source){update(item=>{
   const n=Math.max(item.nextVersion||1,Math.max(0,...item.versions.map(x=>x.number))+1);
   item.nextVersion=n+1;
   item.versions.push({number:n,status:"Draft",description:source?(source.description??item.description):"",instructions:source?.instructions??"",resources:structuredClone(source?.resources??[]),basedOn:source?.number??null});
   selected=n;versionOpen=true;versionTab="Skill";resourcePath=null;addingResource=false;notice="";
 })}
 function activate(target){
   if(!s.enabled||!target.instructions.trim()||!(target.description??s.description).trim()){alert("Enable the skill and complete its description and instructions before activation.");return}
   if(confirm("Activate version "+target.number+"?"))update(item=>{
     item.versions.forEach(x=>{if(x.status==="Active")x.status="Archived";if(x.number===target.number)x.status="Active"});
     selected=target.number;notice="Version activated.";
   })
 }
 function remove(target){
   if(s.versions.length===1){alert("Keep at least one version.");return}
   if(confirm("Delete draft v"+target.number+"?"))update(item=>{item.nextVersion=Math.max(item.nextVersion||1,Math.max(...item.versions.map(x=>x.number))+1);item.versions=item.versions.filter(x=>x.number!==target.number||x.status!=="Draft");versionOpen=false;selected=null;notice="Draft deleted."})
 }
 main.innerHTML='<section class="agent-studio studio-profile skill-profile" aria-labelledby="skill-title"><div class="panel"><div class="panelhead studio-profile-hero"><div class="studio-profile-identity"><span class="studio-icon">'+icon("memory")+'</span><div><h1 id="skill-title">'+esc(s.name)+'</h1><div class="studio-profile-labels"><span>'+esc(skillRoleLabel(s))+'</span><span class="studio-pill" data-status="'+(s.enabled?"Active":"Disabled")+'">'+(s.enabled?"Enabled":"Disabled")+'</span></div></div></div><div class="studio-row-actions"><span class="studio-pill" '+(active?'data-status="Active"':'')+'>'+(active?"v"+active.number:"Draft")+'</span><button type="button" class="btn studio-icon-button" id="edit-skill" aria-label="Edit skill" title="Edit skill">'+icon("edit")+'</button></div></div></div><div class="definition-workspace skill-workspace"><nav class="panel definition-nav" aria-label="Skill profile">'+sections.map((k,i)=>'<button class="skill-nav" data-section="'+k+'" aria-current="'+(section===k?"page":"false")+'">'+icon(["overview","memory","tools","versions","edit"][i])+k+'</button>').join("")+'</nav><div class="definition-content" id="skill-content"></div></div><dialog class="studio-profile-dialog" id="skill-dialog" aria-labelledby="skill-dialog-title"></dialog></section>';
 const host=document.querySelector("#skill-content");
 document.querySelector("#edit-skill").onclick=()=>skillDialog(s,profile);
 let dirty=false;
 main.querySelector(".skill-profile").addEventListener("input",e=>{if(e.target.closest(".skill-editor-form"))dirty=true});
 main.querySelector(".skill-profile").addEventListener("click",e=>{const b=e.target.closest("button");if(dirty&&b&&!(b.type==="submit"&&b.form)&&!confirm("Discard unsaved changes?")){e.preventDefault();e.stopImmediatePropagation()}},true);
 document.querySelectorAll("[data-section]").forEach(b=>b.onclick=()=>navigate(b.dataset.section));
 const heading=(title,actions="")=>'<div class="skill-panel-heading"><h2>'+title+'</h2><div class="studio-row-actions">'+actions+'</div></div>';
 const panel=(html)=>'<section class="panel studio-profile-panel skill-panel">'+html+'</section>';
 const feedback=()=>notice?'<p class="skill-feedback" role="status">'+esc(notice)+'</p>':"";
 if(section==="Overview"){
   host.innerHTML=panel(heading("Overview")+'<div class="skill-about"><h3>Description</h3><p>'+esc(s.description||"No description added.")+'</p></div><dl class="skill-summary"><div><dt>Publication</dt><dd>'+(active?"Published":"Not published")+'</dd></div><div><dt>Versions</dt><dd>'+s.versions.length+'</dd></div><div><dt>Resources</dt><dd>'+(visible.resources||[]).length+'</dd></div></dl><div class="skill-about"><h3>Applicable roles</h3><p>'+esc(skillRoleLabel(s))+'</p></div><div class="skill-overview-links"><button class="btn" data-go="Skill">View skill</button><button class="btn" data-go="Resources">View resources</button><button class="btn" data-go="Versions">Manage versions</button></div>');
   host.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>navigate(b.dataset.go));return
 }
 if(section==="Skill"){
   host.innerHTML=panel(heading("SKILL.md")+'<div class="skill-file-body">'+(!active?'<p class="sub">No published version. This is the current draft.</p>':"")+'<pre class="skill-code">'+esc(yaml(s,visible))+'</pre></div>');return
 }
 if(section==="Resources"){
   renderResources(host,visible,false,heading("Resources"));return
 }
 if(section==="Settings"){
   host.innerHTML=panel(heading("Settings")+'<form id="skill-role-form">'+roleFields(s)+'<div class="studio-footer">'+skillSave+'</div><p id="skill-role-status" role="status"></p></form>'+feedback()+'<div class="skill-setting"><div><h3>Skill availability</h3><p class="sub">'+(s.enabled?"Available for agents to use.":"Unavailable for agents to use.")+'</p></div><button class="btn" id="toggle-skill">'+(s.enabled?"Disable skill":"Enable skill")+'</button></div>');
   const getRoles=wireRoles(host);host.querySelector("#skill-role-form").onsubmit=e=>{e.preventDefault();const chosen=getRoles();if(!chosen.length&&!host.querySelector("[data-all-roles]").checked){host.querySelector("#skill-role-status").textContent="Select at least one role or All roles.";return}update(item=>{item.roles=chosen;notice="Applicable roles saved."})};host.querySelector("#toggle-skill").onclick=()=>update(item=>item.enabled=!item.enabled);return
 }
 if(!versionOpen){
   host.innerHTML=panel(heading("Versions",'<button class="btn primary" id="new-draft">'+icon("plus")+'New version</button>')+feedback()+'<div class="skill-table-wrap"><table class="skill-version-table"><thead><tr><th>Version</th><th>Status</th><th>Source</th><th>Resources</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>'+[...s.versions].reverse().map(x=>'<tr><td><button class="skill-version-link" data-select="'+x.number+'">v'+x.number+'</button></td><td>'+badge(x)+'</td><td>'+(x.basedOn?"v"+x.basedOn:"—")+'</td><td>'+(x.resources||[]).length+'</td><td><div class="studio-row-actions"><button class="btn" data-select="'+x.number+'">'+(x.status==="Draft"?"Edit":"View")+'</button><button class="btn" data-copy="'+x.number+'">Duplicate</button></div></td></tr>').join("")+'</tbody></table></div>');
   host.querySelector("#new-draft").onclick=()=>makeDraft(null);
   host.querySelectorAll("[data-select]").forEach(b=>b.onclick=()=>openVersion(Number(b.dataset.select)));
   host.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>makeDraft(s.versions.find(x=>x.number===Number(b.dataset.copy))));return
 }
 const edit=v.status==="Draft";
 const actions='<button class="btn" id="duplicate-version">Duplicate</button>'+(v.status!=="Active"?'<button class="btn primary" id="activate-version">'+(v.status==="Archived"?"Restore":"Activate")+'</button>':"")+(edit?'<button class="btn studio-danger-link" id="delete-version">Delete draft</button>':"");
 host.innerHTML=panel('<div class="skill-editor-top"><button class="skill-back" id="back-versions">← All versions</button>'+heading('Version '+v.number+' '+badge(v),actions)+'</div>'+feedback()+'<div class="instruction-tabs skill-editor-tabs">'+["Skill","Resources","Preview"].map(k=>'<button data-tab="'+k+'" aria-current="'+(versionTab===k?"page":"false")+'">'+k+'</button>').join("")+'</div><div id="version-editor"></div>');
 host.querySelector("#back-versions").onclick=()=>{versionOpen=false;notice="";profile()};
 host.querySelector("#duplicate-version").onclick=()=>makeDraft(v);
 host.querySelector("#activate-version")?.addEventListener("click",()=>activate(v));
 host.querySelector("#delete-version")?.addEventListener("click",()=>remove(v));
 host.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{versionTab=b.dataset.tab;notice="";resourcePath=null;addingResource=false;profile()});
 const body=host.querySelector("#version-editor");
 if(versionTab==="Preview"){body.innerHTML='<pre class="skill-code">'+esc(yaml(s,v))+'</pre>';return}
 if(versionTab==="Resources"){renderResources(body,v,edit);return}
 if(!edit){body.innerHTML='<div class="skill-file-body"><pre class="skill-code">'+esc(yaml(s,v))+'</pre></div>';return}
 body.innerHTML='<form class="skill-editor-form"><div class="studio-field"><label for="version-description">Description</label><textarea id="version-description" rows="3" maxlength="1024">'+esc(v.description??s.description)+'</textarea></div><div class="studio-field"><label for="version-instructions">Instructions</label><textarea id="version-instructions" rows="14">'+esc(v.instructions)+'</textarea></div><div class="studio-footer">'+skillSave+'</div></form>';
 const form=body.querySelector("form");
 form.onsubmit=e=>{e.preventDefault();const description=form.querySelector("#version-description").value,instructions=form.querySelector("#version-instructions").value;update(item=>{Object.assign(item.versions.find(x=>x.number===selected),{description,instructions});notice="Draft saved."})};
 function renderResources(target,ver,editable,top=""){
   const files=ver.resources||[];
   if(!addingResource&&!files.some(r=>r.path===resourcePath))resourcePath=files[0]?.path??null;
   const file=files.find(r=>r.path===resourcePath);
   const tree='<aside class="skill-resource-tree" aria-label="Resource files">'+folders.map(folder=>'<div class="skill-folder"><h3>'+folder+'</h3>'+files.filter(r=>r.path.startsWith(folder+"/")).map(r=>'<button class="skill-file-link" data-index="'+files.indexOf(r)+'" aria-current="'+(r.path===resourcePath&&!addingResource?"page":"false")+'" title="'+esc(r.path)+'">'+esc(r.path.slice(folder.length+1))+'</button>').join("")+(!files.some(r=>r.path.startsWith(folder+"/"))?'<span class="skill-folder-empty">Empty</span>':"")+'</div>').join("")+'</aside>';
   let content;
   if(addingResource&&editable){content='<form id="resource-add" class="skill-editor-form"><div class="studio-field"><label for="resource-new-path">Relative path</label><input id="resource-new-path" required placeholder="references/checklist.md"></div><div class="studio-field"><label for="resource-new-content">Content</label><textarea id="resource-new-content" rows="12"></textarea></div><p id="resource-error" role="status"></p><div class="studio-footer"><button type="button" class="btn" id="cancel-resource">Cancel</button><button class="btn primary" type="submit">Add resource</button></div></form>'}
   else if(file){content='<div class="skill-resource-title">'+esc(file.path)+'</div>'+(editable?'<form id="resource-edit" class="skill-editor-form"><div class="studio-field"><label class="sr-only" for="resource-content">File content</label><textarea rows="14" id="resource-content">'+esc(file.content)+'</textarea></div><div class="studio-footer"><button type="button" class="btn studio-danger-link" id="remove-resource">Remove</button>'+skillSave+'</div></form>':'<pre class="skill-code">'+esc(file.content)+'</pre>')}
   else content='<div class="skill-empty"><h3>No resources</h3><p class="sub">'+(editable?"Add a reference, script or asset to this draft.":"This skill has no resource files.")+'</p></div>';
   const html=top+(editable?'<div class="skill-resource-actions"><button class="btn" id="add-resource">'+icon("plus")+'Add resource</button></div>':"")+'<div class="skill-resource-layout">'+tree+'<div class="skill-resource-content">'+content+'</div></div>';
   target.innerHTML=top?panel(html):html;
   target.querySelectorAll("[data-index]").forEach(b=>b.onclick=()=>{resourcePath=files[Number(b.dataset.index)].path;addingResource=false;notice="";profile()});
   target.querySelector("#add-resource")?.addEventListener("click",()=>{addingResource=true;profile()});
   target.querySelector("#cancel-resource")?.addEventListener("click",()=>{addingResource=false;profile()});
   const add=target.querySelector("#resource-add");
   if(add)add.onsubmit=e=>{e.preventDefault();const path=add.querySelector("input").value.trim(),content=add.querySelector("textarea").value,parts=path.split("/");if(!folders.includes(parts[0])||parts.length<2||parts.some(x=>!x||x==="."||x===".."||!/^[a-zA-Z0-9_.-]+$/.test(x))||files.some(r=>r.path===path)){add.querySelector("#resource-error").textContent="Enter a unique relative path in references, scripts or assets.";return}update(item=>{const version=item.versions.find(x=>x.number===selected);(version.resources??=[]).push({path,content});resourcePath=path;addingResource=false;notice="Resource added."})};
   const editForm=target.querySelector("#resource-edit");
   if(editForm){editForm.onsubmit=e=>{e.preventDefault();const content=editForm.querySelector("textarea").value;update(item=>{item.versions.find(x=>x.number===selected).resources.find(r=>r.path===file.path).content=content;notice="Resource saved."})};target.querySelector("#remove-resource").onclick=()=>{if(confirm("Remove "+file.path+"?"))update(item=>{const version=item.versions.find(x=>x.number===selected);version.resources=version.resources.filter(r=>r.path!==file.path);resourcePath=null;notice="Resource removed."})}}
 }
}
if(page==="skill-profile")profile();else roster();
