const id=new URLSearchParams(location.search).get("id"),data=db.read(),a=data.agents.find(x=>x.id===id),draft={...a,...a?.builderDraft},primary=a?.modelDraft?.primary||draft.model||platformSettings(data).defaultModel;
render("Agent builder","Configure a reusable definition.",'<form class="panel prototype-form" id="builder">'+["name","description","model","instructions","tools"].map(k=>k==="model"?'<label>Model<select name="model" required>'+platformModelOptions(primary,data)+'</select></label>':'<label>'+k+'<textarea name="'+k+'" '+(k==="name"||k==="instructions"?"required":"")+'>'+esc(draft[k]||"")+'</textarea></label>').join("")+'<p class="sub" id="builder-error" role="status"></p><div class="prototype-actions"><button class="btn" value="Draft">Save draft</button><button class="btn primary" value="Published">Publish demo version</button></div></form>');
document.querySelector("#builder").onsubmit=e=>{
 e.preventDefault();const d=db.read(),v=Object.fromEntries(new FormData(e.target)),old=d.agents.find(x=>x.id===id),publish=e.submitter.value==="Published",error=document.querySelector("#builder-error");
 if(!platformModelAvailable(v.model,d)){error.textContent="Select an enabled model from Settings → Models.";return}
 const config={...old?.modelConfiguration,...old?.modelDraft,primary:v.model};
 if(Array.isArray(config.fallback))config.fallback=config.fallback.filter(x=>x!==v.model);if(Array.isArray(config.alternatives))config.alternatives=config.alternatives.filter(x=>x!==v.model);if(platformModels(d).find(x=>x.id===v.model)?.sampling===false)config.temperature="";
 const available=id=>platformModelAvailable(id,d);
 if(publish&&((config.fallback||[]).some(x=>!available(x))||(config.alternatives||[]).some(x=>!available(x)))){error.textContent="Remove unavailable fallback or personalization models in the agent draft before publishing.";return}
 const item={...old,id:old?.id||crypto.randomUUID()};
 if(publish){
   Object.assign(item,v,{version:(Number(old?.version)||0)+1,status:"Published",modelConfiguration:config});
   item.skillIds=selectedSkillIds(item,d,true);delete item.skillDraftIds;delete item.modelDraft;delete item.builderDraft;
 }else if(old?.status==="Published"){
   item.builderDraft=v;item.modelDraft=config;
 }else{
   Object.assign(item,v,{version:Number(old?.version)||0,status:"Draft",modelDraft:config});delete item.builderDraft;
 }
 d.agents=d.agents.filter(x=>x.id!==item.id).concat(item);db.write(d);location.href="agent-profile.html?id="+encodeURIComponent(item.id)
};
