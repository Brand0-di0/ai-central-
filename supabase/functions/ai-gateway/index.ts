import { createClient } from "npm:@supabase/supabase-js@2";
const ORIGIN="https://brand0-di0.github.io";
const cors={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
const providers=["openai","anthropic","gemini","openrouter"] as const;
type Provider=typeof providers[number];
type Msg={role:"user"|"assistant";content:string};
const validProvider=(p:any):p is Provider=>providers.includes(p);
async function identify(req:Request){
 const url=Deno.env.get("SUPABASE_URL")||"",anon=Deno.env.get("SUPABASE_ANON_KEY")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 const authHeader=req.headers.get("authorization")||""; const token=authHeader.toLowerCase().startsWith("bearer ")?authHeader.slice(7):authHeader;
 if(!url||!anon||!service||!token)return {error:"unauthorized" as const};
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.getUser(token); if(error||!data.user)return {error:"unauthorized" as const};
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:ownerIdentity,error:ownerIdentityError}=await admin.from("aic_owner_identity").select("owner_user_id").eq("singleton",true).maybeSingle();
 let allowed=!ownerIdentityError&&typeof ownerIdentity?.owner_user_id==="string"&&data.user.id===ownerIdentity.owner_user_id;
 if(!allowed){const {data:g,error:e}=await admin.from("beta_access").select("user_id,expires_at,revoked_at").eq("user_id",data.user.id).maybeSingle();allowed=!e&&!!g&&!g.revoked_at&&(!g.expires_at||new Date(g.expires_at).getTime()>Date.now());}
 if(!allowed)return {error:"beta_access_required" as const};
 return {admin,userId:data.user.id};
}
const envName=(p:Provider)=>({openai:"OPENAI_API_KEY",anthropic:"ANTHROPIC_API_KEY",gemini:"GEMINI_API_KEY",openrouter:"OPENROUTER_API_KEY"}[p]);
async function keyFor(admin:any,userId:string,p:Provider,source:string){
 if(!["auto","user","platform"].includes(source))throw new Error("invalid_credential_source");
 if(source!=="platform"){const {data,error}=await admin.rpc("aic_get_user_provider_secret",{p_user_id:userId,p_provider:p});if(error)throw new Error("credential_lookup_failed");if(typeof data==="string"&&data)return {key:data,source:"user"};if(source==="user")throw new Error("user_connection_not_configured");}
 const key=Deno.env.get(envName(p))||"";if(key)return {key,source:"platform"};throw new Error("provider_not_configured");
}
async function models(p:Provider,key:string){
 let url="",headers:Record<string,string>={};
 if(p==="openai"){url="https://api.openai.com/v1/models";headers.Authorization="Bearer "+key;}
 if(p==="anthropic"){url="https://api.anthropic.com/v1/models?limit=100";headers={"x-api-key":key,"anthropic-version":"2023-06-01"};}
 if(p==="gemini"){url="https://generativelanguage.googleapis.com/v1beta/models";headers["x-goog-api-key"]=key;}
 if(p==="openrouter"){url="https://openrouter.ai/api/v1/models";headers.Authorization="Bearer "+key;}
 const r=await fetch(url,{headers,signal:AbortSignal.timeout(20000)}),d=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error("provider_auth_or_catalog_error");
 if(p==="openai")return (d.data||[]).filter((m:any)=>/^(gpt-|o[1-9]|chatgpt-)/i.test(m.id||"")).slice(0,120).map((m:any)=>({id:m.id,name:m.id,provider:p}));
 if(p==="anthropic")return (d.data||[]).slice(0,100).map((m:any)=>({id:m.id,name:m.display_name||m.id,provider:p}));
 if(p==="gemini")return (d.models||[]).filter((m:any)=>(m.supportedGenerationMethods||[]).includes("generateContent")).slice(0,120).map((m:any)=>({id:(String(m.name||"").startsWith("models/")?String(m.name).slice(7):String(m.name||"")),name:m.displayName||m.name,provider:p}));
 return (d.data||[]).filter((m:any)=>Number(m?.pricing?.prompt)===0&&Number(m?.pricing?.completion)===0).slice(0,120).map((m:any)=>({id:m.id,name:m.name||m.id,provider:p}));
}
async function runModel(p:Provider,key:string,model:string,msgs:Msg[]){
 const system="You are an independent AI assistant inside AI Central. Reply in the user's language. Be accurate, age-appropriate, and honest about uncertainty. Do not claim to be another model.";
 let url="",headers:Record<string,string>={"Content-Type":"application/json"},body:any;
 if(p==="openai"||p==="openrouter"){
  url=p==="openai"?"https://api.openai.com/v1/chat/completions":"https://openrouter.ai/api/v1/chat/completions";
  headers.Authorization="Bearer "+key;if(p==="openrouter"){headers["HTTP-Referer"]=ORIGIN;headers["X-OpenRouter-Title"]="AI Central";}
  body={model,messages:[{role:"system",content:system},...msgs],max_tokens:1200,temperature:0.7};
 }else if(p==="anthropic"){
  url="https://api.anthropic.com/v1/messages";headers["x-api-key"]=key;headers["anthropic-version"]="2023-06-01";
  body={model,max_tokens:1200,system,messages:msgs};
 }else{
  url="https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent";headers["x-goog-api-key"]=key;
  body={systemInstruction:{parts:[{text:system}]},contents:msgs.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]})),generationConfig:{maxOutputTokens:1200,temperature:0.7}};
 }
 const r=await fetch(url,{method:"POST",headers,body:JSON.stringify(body),signal:AbortSignal.timeout(45000)}),d=await r.json().catch(()=>({}));
 if(!r.ok)return {ok:false,error:r.status===429?"provider_rate_limit":"provider_request_failed"};
 let answer="";
 if(p==="anthropic")answer=(d.content||[]).filter((x:any)=>x.type==="text").map((x:any)=>x.text).join("\n");
 else if(p==="gemini")answer=(d.candidates?.[0]?.content?.parts||[]).map((x:any)=>x.text||"").join("\n");
 else answer=d.choices?.[0]?.message?.content||"";
 if(typeof answer!=="string"||!answer.trim())return {ok:false,error:"empty_provider_response"};
 return {ok:true,answer:answer.slice(0,12000),usage:d.usage||d.usageMetadata||null};
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS"){const o=req.headers.get("origin");if(o&&o!==ORIGIN)return new Response(null,{status:403,headers:cors});return new Response("ok",{headers:cors});}
 if(req.method!=="POST")return reply({error:"method_not_allowed"},405);
 const origin=req.headers.get("origin");if(origin&&origin!==ORIGIN)return reply({error:"origin_not_allowed"},403);
 const identity=await identify(req);if("error" in identity)return reply({error:identity.error},identity.error==="unauthorized"?401:403);
 let b:any;try{const raw=await req.text();if(raw.length>30000)return reply({error:"request_too_large"},413);b=JSON.parse(raw);}catch{return reply({error:"invalid_json"},400);}
 if(b.action==="connections.list"){
  const {data,error}=await identity.admin.from("aic_user_provider_connections").select("provider,label,created_at,updated_at").eq("user_id",identity.userId).order("provider");
  return error?reply({error:"connection_list_failed"},500):reply({ok:true,connections:data||[]});
 }
 if(b.action==="connections.save"){
  if(!validProvider(b.provider)||typeof b.apiKey!=="string"||b.apiKey.trim().length<20||b.apiKey.length>1000)return reply({error:"invalid_provider_connection"},400);
  try{await models(b.provider,b.apiKey.trim());const {error}=await identity.admin.rpc("aic_store_user_provider_secret",{p_user_id:identity.userId,p_provider:b.provider,p_secret:b.apiKey.trim(),p_label:typeof b.label==="string"?b.label.slice(0,60):"My API connection"});if(error)return reply({error:"connection_save_failed"},500);return reply({ok:true,saved:true,provider:b.provider});}
  catch(e){return reply({error:e instanceof Error?e.message:"connection_validation_failed"},400);}
 }
 if(b.action==="connections.delete"){
  if(!validProvider(b.provider))return reply({error:"unsupported_provider"},400);
  const {data,error}=await identity.admin.rpc("aic_delete_user_provider_secret",{p_user_id:identity.userId,p_provider:b.provider});
  return error?reply({error:"connection_delete_failed"},500):reply({ok:true,deleted:data===true});
 }
 if(!validProvider(b.provider))return reply({error:"unsupported_provider"},400);
 const source=typeof b.source==="string"?b.source:"auto";
 let cred:any;try{cred=await keyFor(identity.admin,identity.userId,b.provider,source);}catch(e){const code=e instanceof Error?e.message:"provider_not_configured";return reply({error:code},code==="provider_not_configured"?503:code==="user_connection_not_configured"?404:400);}
 if(b.action==="models"){try{return reply({ok:true,provider:b.provider,source:cred.source,models:await models(b.provider,cred.key)});}catch{return reply({error:"model_catalog_unavailable"},502);}}
 const parallel=b.action==="parallel";if(b.action!=="chat"&&!parallel)return reply({error:"unsupported_action"},400);
 const selected=parallel?(Array.isArray(b.models)?b.models:[]):[{provider:b.provider,model:b.model,source}];
 if(selected.length<1||selected.length>3||(parallel&&selected.length<2)||selected.some((m:any)=>!m||!validProvider(m.provider||b.provider)||typeof m.model!=="string"||!/^[a-z0-9._:/-]{2,180}$/i.test(m.model)))return reply({error:"invalid_chat_request"},400);
 if(!Array.isArray(b.messages)||b.messages.length<1||b.messages.length>12)return reply({error:"invalid_messages"},400);
 const msgs:Msg[]=[];for(const m of b.messages){if(!m||!["user","assistant"].includes(m.role)||typeof m.content!=="string"||!m.content.length||m.content.length>6000)return reply({error:"invalid_message"},400);msgs.push({role:m.role,content:m.content});}
 if(msgs[msgs.length-1].role!=="user")return reply({error:"last_message_must_be_user"},400);
 const {data:reserved,error:reserveError}=await identity.admin.rpc("reserve_aic_ai_usage",{p_user_id:identity.userId,p_count:selected.length});
 if(reserveError)return reply({error:"usage_reservation_failed"},500);if(reserved!==true)return reply({error:"rate_limit"},429);
 const results=await Promise.all(selected.map(async(m:any)=>{const p=(m.provider||b.provider) as Provider;try{const c=await keyFor(identity.admin,identity.userId,p,m.source||source);return {...await runModel(p,c.key,m.model,msgs),provider:p,model:m.model,source:c.source};}catch(e){return {ok:false,provider:p,model:m.model,error:e instanceof Error?e.message:"provider_unreachable"};}}));
 const successful=results.filter((x:any)=>x.ok).length;if(!successful)return reply({error:"all_models_failed",results},502);
 if(parallel)return reply({ok:true,mode:"parallel",results,successful,failed:results.length-successful});
 const first:any=results[0];return first.ok?reply({ok:true,answer:first.answer,provider:first.provider,source:first.source,model:first.model,usage:first.usage}):reply({error:first.error,provider:first.provider,model:first.model},502);
});