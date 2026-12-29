import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = "https://brand0-di0.github.io";
const cors = {"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type, x-aic-guardian-secret","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
type Provider="openai"|"anthropic"|"gemini"|"openrouter";

async function generate(provider:Provider,key:string,model:string,prompt:string):Promise<string>{
  let url="",headers:Record<string,string>={"Content-Type":"application/json"},body:any;
  if(provider==="openai"||provider==="openrouter"){
    url=provider==="openai"?"https://api.openai.com/v1/chat/completions":"https://openrouter.ai/api/v1/chat/completions";
    headers.Authorization="Bearer "+key;
    if(provider==="openrouter"){headers["HTTP-Referer"]=ORIGIN;headers["X-OpenRouter-Title"]="AI Central";}
    body={model,messages:[{role:"system",content:"You are AIC, AI Central's report-only workflow assistant. Never claim to perform external actions. Produce a concise, practical Turkish report, state unknowns, and protect private data."},{role:"user",content:prompt}],max_tokens:1500,temperature:0.35};
  }else if(provider==="anthropic"){
    url="https://api.anthropic.com/v1/messages";headers["x-api-key"]=key;headers["anthropic-version"]="2023-06-01";
    body={model,max_tokens:1500,system:"You are AIC, AI Central's report-only workflow assistant. Never claim to perform external actions. Produce a concise, practical Turkish report, state unknowns, and protect private data.",messages:[{role:"user",content:prompt}]};
  }else{
    url="https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent";headers["x-goog-api-key"]=key;
    body={systemInstruction:{parts:[{text:"You are AIC, AI Central's report-only workflow assistant. Never claim to perform external actions. Produce a concise, practical Turkish report, state unknowns, and protect private data."}]},contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:1500,temperature:0.35}};
  }
  const response=await fetch(url,{method:"POST",headers,body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(response.status===429?"provider_rate_limit":response.status===402?"provider_payment_required":"provider_request_failed");
  const answer=provider==="anthropic"?(data.content||[]).filter((x:any)=>x.type==="text").map((x:any)=>x.text).join("\n")
    :provider==="gemini"?(data.candidates?.[0]?.content?.parts||[]).map((x:any)=>x.text||"").join("\n")
    :(data.choices?.[0]?.message?.content||"");
  if(typeof answer!=="string"||!answer.trim())throw new Error("empty_provider_response");
  return answer.slice(0,12000);
}

Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin");
  if(req.method==="OPTIONS"){if(origin&&origin!==ORIGIN)return new Response(null,{status:403,headers:cors});return new Response("ok",{headers:cors});}
  if(req.method!=="POST")return reply({error:"method_not_allowed"},405);
  if(origin&&origin!==ORIGIN)return reply({error:"origin_not_allowed"},403);
  const url=Deno.env.get("SUPABASE_URL")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!url||!service)return reply({error:"server_not_configured"},503);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const secret=req.headers.get("x-aic-guardian-secret")||"";
  const {data:valid,error:secretError}=await admin.rpc("aic_validate_guardian_cron_secret",{p_secret:secret});
  if(secretError||valid!==true)return reply({error:"scheduled_worker_unauthorized"},401);
  const now=new Date().toISOString();
  const {data:jobs,error}=await admin.from("aic_automation_blueprints")
    .select("id,user_id,name,description,steps,schedule_minutes,model_provider,model_id,next_run_at")
    .eq("enabled",true).eq("status","validated").eq("trigger_type","schedule").lte("next_run_at",now)
    .order("next_run_at",{ascending:true}).limit(8);
  if(error)return reply({error:"scheduled_jobs_read_failed"},500);
  const results=[];
  for(const job of jobs||[]){
    // Claim the due row with compare-and-swap. Only one worker can replace the
    // original due timestamp; a short lease lets a later invocation recover
    // jobs if this worker exits unexpectedly.
    const claimedAt=Date.now();
    const leaseUntil=new Date(claimedAt+5*60*1000+Math.floor(Math.random()*60000)).toISOString();
    const {data:claim,error:claimError}=await admin.from("aic_automation_blueprints")
      .update({next_run_at:leaseUntil,updated_at:new Date(claimedAt).toISOString()})
      .eq("id",job.id).eq("enabled",true).eq("status","validated")
      .eq("trigger_type","schedule").eq("next_run_at",job.next_run_at)
      .lte("next_run_at",now).select("id").maybeSingle();
    if(claimError||!claim){
      results.push({automation_id:job.id,status:"skipped",reason:claimError?"claim_failed":"already_claimed"});
      continue;
    }
    let status:"completed"|"failed"="failed",output="";
    try{
      const provider=job.model_provider as Provider;
      if(!["openai","anthropic","gemini","openrouter"].includes(provider))throw new Error("provider_not_supported");
      const {data:reserved,error:reserveError}=await admin.rpc("reserve_aic_ai_usage",{p_user_id:job.user_id,p_count:1});
      if(reserveError||reserved!==true)throw new Error("ai_usage_limit_or_reservation_error");
      const {data:key,error:keyError}=await admin.rpc("aic_get_user_provider_secret",{p_user_id:job.user_id,p_provider:provider});
      if(keyError||typeof key!=="string"||!key)throw new Error("user_provider_connection_missing");
      const steps=Array.isArray(job.steps)?job.steps:[];
      const prompt="Run this scheduled workflow as a private report only. Do not send messages, publish, delete, modify external accounts, or perform any side effects. Analyze each step, produce findings and next steps, and clearly identify missing information.\n\nWorkflow: "+job.name+"\nDescription: "+job.description+"\nSteps:\n"+steps.map((x:any,i)=>(i+1)+". "+String(x)).join("\n");
      output=await generate(provider,key,String(job.model_id),prompt);status="completed";
    }catch(e){output="Çalıştırma tamamlanamadı: "+(e instanceof Error?e.message:"unknown_error");}
    const {error:insertError}=await admin.from("aic_automation_runs").insert({
      automation_id:job.id,user_id:job.user_id,status,output,
      model_provider:job.model_provider,model_id:job.model_id
    });
    const finishedAt=new Date().toISOString();
    const next=new Date(Date.now()+Math.max(60,Number(job.schedule_minutes)||60)*60000).toISOString();
    const {error:updateError}=await admin.from("aic_automation_blueprints").update({
      last_run_at:finishedAt,next_run_at:next,updated_at:finishedAt
    }).eq("id",job.id).eq("enabled",true).eq("next_run_at",leaseUntil);
    await admin.from("aic_audit_events").insert({
      actor_id:job.user_id,event_type:status==="completed"?"automation.schedule.run.completed":"automation.schedule.run.failed",
      target_type:"automation",target_id:job.id,
      summary:status==="completed"?"Scheduled AIC report generated.":"Scheduled AIC report failed.",
      metadata:{run_saved:!insertError,schedule_updated:!updateError}
    });
    results.push({automation_id:job.id,status,saved:!insertError,rescheduled:!updateError});
  }
  return reply({ok:true,processed:results.length,results});
});
