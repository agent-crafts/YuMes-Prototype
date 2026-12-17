/* Local prototype platform configuration. No secrets or network connections are stored. */
const platformSeed={
 providers:[{id:"openai",name:"OpenAI",type:"OpenAI",endpoint:"",enabled:true}],
 models:[{id:"gpt-4.1",providerId:"openai",label:"GPT-4.1",sampling:true,enabled:true},{id:"gpt-4.1-mini",providerId:"openai",label:"GPT-4.1 mini",sampling:true,enabled:true},{id:"o3",providerId:"openai",label:"o3",sampling:false,enabled:true}],
 defaultModel:"gpt-4.1",
 integrations:[],
 general:{workspaceName:"Engineering HQ",language:"English",timezone:"Africa/Cairo"}
};
function platformSettings(data=db.read()){
 data.platformSettings??=structuredClone(platformSeed);
 const p=data.platformSettings;
 for(const key of Object.keys(platformSeed))p[key]??=structuredClone(platformSeed[key]);
 p.general={...platformSeed.general,...p.general};
 return p;
}
function platformModels(data=db.read(),enabledOnly=true){
 const p=platformSettings(data);
 return p.models.map(m=>{const provider=p.providers.find(x=>x.id===m.providerId);return {...m,provider:provider?.name||"Unknown provider",available:m.enabled!==false&&!!provider&&provider.enabled!==false}}).filter(m=>!enabledOnly||m.available);
}
function platformModelAvailable(id,data=db.read()){return platformModels(data).some(m=>m.id===id)}
function updatePlatform(fn){
 const data=db.read(),p=platformSettings(data);fn(p,data);
 if(p.defaultModel&&!platformModelAvailable(p.defaultModel,data))p.defaultModel="";
 db.write(data);return p;
}
const platformModelOptions=(selected,data=db.read(),allowExisting=false)=>{
 const models=platformModels(data);const legacy=selected&&!models.some(m=>m.id===selected)?'<option value="'+esc(selected)+'" selected disabled>'+esc(selected)+' · Unavailable</option>':"";
 return '<option value="">Select model</option>'+legacy+models.map(m=>'<option value="'+esc(m.id)+'" '+(m.id===selected?"selected":"")+'>'+esc(m.label+" · "+m.provider)+'</option>').join("");
};
