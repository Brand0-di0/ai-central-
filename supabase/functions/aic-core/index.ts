import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = "https://brand0-di0.github.io";
const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
});
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const capabilities = new Set(["moderation","announcements","spam_detection","profanity_filter","faq","welcome_messages"]);

async function identify(req: Request) {
  const url = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!url || !anon || !service || !token) return { error: "unauthorized" as const };
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user) return { error: "unauthorized" as const };
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: owner, error: ownerError } = await admin.from("aic_owner_identity")
    .select("owner_user_id").eq("singleton", true).maybeSingle();
  const isOwner = !ownerError && owner?.owner_user_id === data.user.id;
  let beta = isOwner;
  if (!beta) {
    const { data: grant, error: grantError } = await admin.from("beta_access")
      .select("user_id,expires_at,revoked_at").eq("user_id", data.user.id).maybeSingle();
    beta = !grantError && !!grant && !grant.revoked_at &&
      (!grant.expires_at || new Date(grant.expires_at).getTime() > Date.now());
  }
  if (!beta) return { error: "beta_access_required" as const };
  return { admin, userId: data.user.id, isOwner };
}

async function audit(admin: any, actor: string, event: string, summary: string, targetType?: string, targetId?: string, metadata: Record<string, unknown> = {}) {
  await admin.from("aic_audit_events").insert({
    actor_id: actor, event_type: event, summary: summary.slice(0, 240),
    target_type: targetType || null, target_id: targetId || null, metadata,
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && origin !== ORIGIN) return new Response(null, { status: 403, headers: cors });
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  if (origin && origin !== ORIGIN) return reply({ error: "origin_not_allowed" }, 403);
  const identity = await identify(req);
  if ("error" in identity) return reply({ error: identity.error }, identity.error === "unauthorized" ? 401 : 403);
  const { admin, userId, isOwner } = identity;
  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 12000) return reply({ error: "request_too_large" }, 413);
    body = JSON.parse(raw);
  } catch { return reply({ error: "invalid_json" }, 400); }
  const action = String(body.action || "");

  if (action === "memory.settings.get") {
    const { data, error } = await admin.from("aic_memory_settings").select("enabled,updated_at")
      .eq("user_id", userId).maybeSingle();
    if (error) return reply({ error: "memory_settings_read_failed" }, 500);
    return reply({ ok: true, settings: data || { enabled: false } });
  }
  if (action === "memory.settings.update") {
    if (typeof body.enabled !== "boolean") return reply({ error: "enabled_boolean_required" }, 400);
    const { data, error } = await admin.from("aic_memory_settings")
      .upsert({ user_id: userId, enabled: body.enabled, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
      .select("enabled,updated_at").single();
    if (error) return reply({ error: "memory_settings_update_failed" }, 500);
    await audit(admin, userId, "memory.settings.updated", "AIC memory consent setting changed.", "memory_settings", userId, { enabled: body.enabled });
    return reply({ ok: true, settings: data });
  }
  if (action === "memory.list") {
    const { data: settings } = await admin.from("aic_memory_settings").select("enabled").eq("user_id", userId).maybeSingle();
    const { data, error } = await admin.from("aic_memory_items")
      .select("id,memory_type,content,importance,source,created_at,updated_at")
      .eq("user_id", userId).order("importance", { ascending: false }).order("updated_at", { ascending: false }).limit(100);
    if (error) return reply({ error: "memory_list_failed" }, 500);
    return reply({ ok: true, enabled: !!settings?.enabled, memories: data || [] });
  }
  if (action === "memory.save") {
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const kind = String(body.memory_type || "preference");
    const importance = Number(body.importance ?? 3);
    const looksLikeSecret = /(api[_ -]?key|password|passwd|secret|token|bearer)\s*[:=]/i.test(content) ||
      /\b(sk-[A-Za-z0-9_-]{12,}|sb_secret_[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9]{12,}|AIza[A-Za-z0-9_-]{20,})\b/.test(content);
    if (looksLikeSecret) return reply({ error: "sensitive_secret_not_allowed" }, 400);
    if (content.length < 3 || content.length > 1200 || !["preference","project","workflow","context"].includes(kind) || !Number.isInteger(importance) || importance < 1 || importance > 5) {
      return reply({ error: "invalid_memory" }, 400);
    }
    const { data: settings } = await admin.from("aic_memory_settings").select("enabled").eq("user_id", userId).maybeSingle();
    if (!settings?.enabled) return reply({ error: "memory_disabled_enable_first" }, 409);
    const { count } = await admin.from("aic_memory_items").select("id", { count: "exact", head: true }).eq("user_id", userId);
    if ((count || 0) >= 100) return reply({ error: "memory_limit_reached" }, 409);
    const { data, error } = await admin.from("aic_memory_items")
      .insert({ user_id: userId, memory_type: kind, content, importance, source: "user_saved" })
      .select("id,memory_type,content,importance,created_at").single();
    if (error) return reply({ error: "memory_save_failed" }, 500);
    await audit(admin, userId, "memory.saved", "User saved an AIC memory.", "memory", data.id, { memory_type: kind });
    return reply({ ok: true, memory: data });
  }
  if (action === "memory.clear") {
    const { error } = await admin.from("aic_memory_items").delete().eq("user_id", userId);
    if (error) return reply({ error: "memory_clear_failed" }, 500);
    await audit(admin, userId, "memory.cleared", "User cleared all AIC memories.", "memory", userId);
    return reply({ ok: true, cleared: true });
  }
  if (action === "memory.delete") {
    const id = String(body.id || "");
    if (!uuid.test(id)) return reply({ error: "valid_memory_id_required" }, 400);
    const { data, error } = await admin.from("aic_memory_items").delete().eq("id", id).eq("user_id", userId).select("id").maybeSingle();
    if (error) return reply({ error: "memory_delete_failed" }, 500);
    if (!data) return reply({ error: "memory_not_found" }, 404);
    await audit(admin, userId, "memory.deleted", "User deleted an AIC memory.", "memory", id);
    return reply({ ok: true, deleted: true });
  }

  if (action === "tasks.list") {
    const { data, error } = await admin.from("aic_tasks")
      .select("id,title,description,agent_slug,status,priority,plan,result_summary,created_at,updated_at,completed_at")
      .eq("user_id", userId).order("updated_at", { ascending: false }).limit(50);
    if (error) return reply({ error: "tasks_read_failed" }, 500);
    return reply({ ok: true, tasks: data || [] });
  }
  if (action === "tasks.create") {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const priority = String(body.priority || "normal");
    const agent = typeof body.agent_slug === "string" ? body.agent_slug : null;
    const plan = Array.isArray(body.plan) ? body.plan.slice(0, 12) : [];
    if (title.length < 2 || title.length > 120 || description.length > 4000 || !["low","normal","high"].includes(priority)) return reply({ error: "invalid_task" }, 400);
    if (agent) {
      const { data: profile } = await admin.from("aic_agent_profiles").select("slug,status").eq("slug", agent).maybeSingle();
      if (!profile || profile.status === "disabled") return reply({ error: "agent_unavailable" }, 400);
    }
    const safePlan = plan.map((x: unknown) => String(x).slice(0, 300));
    const { data, error } = await admin.from("aic_tasks")
      .insert({ user_id: userId, title, description, priority, agent_slug: agent, plan: safePlan })
      .select("id,title,description,agent_slug,status,priority,plan,created_at").single();
    if (error) return reply({ error: "task_create_failed" }, 500);
    await audit(admin, userId, "task.created", "AIC task plan created.", "task", data.id);
    return reply({ ok: true, task: data });
  }
  if (action === "tasks.update") {
    const id = String(body.id || ""), status = String(body.status || "");
    if (!uuid.test(id) || !["planned","in_progress","waiting_approval","blocked","completed","cancelled"].includes(status)) return reply({ error: "invalid_task_update" }, 400);
    const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
    if (typeof body.result_summary === "string") patch.result_summary = body.result_summary.slice(0, 1200);
    if (status === "completed") patch.completed_at = new Date().toISOString();
    const { data, error } = await admin.from("aic_tasks").update(patch).eq("id", id).eq("user_id", userId)
      .select("id,title,status,result_summary,updated_at,completed_at").maybeSingle();
    if (error) return reply({ error: "task_update_failed" }, 500);
    if (!data) return reply({ error: "task_not_found" }, 404);
    await audit(admin, userId, "task.updated", "AIC task status updated.", "task", id, { status });
    return reply({ ok: true, task: data });
  }

  if (action === "automation.list") {
    const { data, error } = await admin.from("aic_automation_blueprints")
      .select("id,name,description,trigger_type,steps,status,enabled,requires_approval,schedule_minutes,next_run_at,last_run_at,model_provider,model_id,created_at,updated_at")
      .eq("user_id", userId).order("updated_at", { ascending: false }).limit(50);
    if (error) return reply({ error: "automation_list_failed" }, 500);
    return reply({ ok: true, automations: data || [] });
  }
  if (action === "automation.create") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const trigger = String(body.trigger_type || "manual");
    const steps = Array.isArray(body.steps) ? body.steps.slice(0, 12).map((x: unknown) => String(x).trim().slice(0, 300)).filter(Boolean) : [];
    const scheduleMinutes = Number(body.schedule_minutes || 60);
    const provider = typeof body.model_provider === "string" ? body.model_provider : "";
    const modelId = typeof body.model_id === "string" ? body.model_id : "";
    if (name.length < 2 || name.length > 80 || description.length > 1200 ||
      !["manual","schedule","event"].includes(trigger) || !steps.length ||
      (trigger === "schedule" && (!([60,360,720,1440].includes(scheduleMinutes)) || !["openai","anthropic","gemini","openrouter"].includes(provider) || !/^[a-z0-9._:/-]{2,180}$/i.test(modelId)))) return reply({ error: "invalid_automation_blueprint" }, 400);
    const { data, error } = await admin.from("aic_automation_blueprints")
      .insert({ user_id: userId, name, description, trigger_type: trigger, steps, status: "draft", enabled: false, requires_approval: true,
        schedule_minutes: trigger === "schedule" ? scheduleMinutes : null,
        model_provider: trigger === "schedule" ? provider : null, model_id: trigger === "schedule" ? modelId : null })
      .select("id,name,description,trigger_type,steps,status,enabled,requires_approval,schedule_minutes,model_provider,model_id,created_at").single();
    if (error) return reply({ error: "automation_create_failed" }, 500);
    await audit(admin, userId, "automation.blueprint.created", "AIC automation blueprint created.", "automation", data.id);
    return reply({ ok: true, automation: data, note: trigger === "schedule" ? "Schedule draft saved disabled. A server manager/user must validate and explicitly enable it." : "Draft only. No automation runner was activated." });
  }
  if (action === "automation.set_enabled") {
    const id = String(body.id || "");
    const enabled = body.enabled === true;
    if (!uuid.test(id) || typeof body.enabled !== "boolean" || body.confirmed !== true) return reply({ error: "explicit_confirmation_required" }, 400);
    const { data: blueprint, error: readError } = await admin.from("aic_automation_blueprints")
      .select("id,name,trigger_type,status,schedule_minutes,model_provider,model_id").eq("id", id).eq("user_id", userId).maybeSingle();
    if (readError || !blueprint) return reply({ error: "automation_not_found" }, 404);
    if (enabled && (blueprint.trigger_type !== "schedule" || blueprint.status !== "validated" || !blueprint.schedule_minutes || !blueprint.model_provider || !blueprint.model_id)) {
      return reply({ error: "scheduled_automation_not_ready" }, 409);
    }
    const nextRun = enabled ? new Date(Date.now() + Number(blueprint.schedule_minutes) * 60000).toISOString() : null;
    const { data, error } = await admin.from("aic_automation_blueprints")
      .update({ enabled, requires_approval: !enabled, next_run_at: nextRun, updated_at: new Date().toISOString() })
      .eq("id", id).eq("user_id", userId)
      .select("id,name,enabled,next_run_at,schedule_minutes").single();
    if (error) return reply({ error: "automation_toggle_failed" }, 500);
    await audit(admin, userId, enabled ? "automation.schedule.enabled" : "automation.schedule.disabled",
      enabled ? "User explicitly enabled a scheduled AIC report workflow." : "User disabled a scheduled AIC workflow.", "automation", id);
    return reply({ ok: true, automation: data, note: enabled ? "Scheduled report workflow enabled. It only generates private reports using the selected user-owned provider key; no external actions are performed." : "Scheduled workflow disabled." });
  }

  if (action === "automation.runs.list") {
    const automationId = String(body.automation_id || "");
    if (!uuid.test(automationId)) return reply({ error: "valid_automation_id_required" }, 400);
    const { data: owned, error: ownedError } = await admin.from("aic_automation_blueprints")
      .select("id").eq("id", automationId).eq("user_id", userId).maybeSingle();
    if (ownedError || !owned) return reply({ error: "automation_not_found" }, 404);
    const { data, error } = await admin.from("aic_automation_runs")
      .select("id,status,output,model_provider,model_id,created_at")
      .eq("automation_id", automationId).eq("user_id", userId)
      .order("created_at", { ascending: false }).limit(10);
    if (error) return reply({ error: "automation_runs_read_failed" }, 500);
    return reply({ ok: true, runs: data || [] });
  }
  if (action === "automation.run.record") {
    const automationId = String(body.automation_id || "");
    const output = typeof body.output === "string" ? body.output.trim().slice(0, 12000) : "";
    const status = String(body.status || "completed");
    if (!uuid.test(automationId) || !output || !["completed","failed"].includes(status)) return reply({ error: "invalid_automation_run" }, 400);
    const { data: blueprint, error: blueprintError } = await admin.from("aic_automation_blueprints")
      .select("id,name,trigger_type,status,enabled").eq("id", automationId).eq("user_id", userId).maybeSingle();
    if (blueprintError || !blueprint) return reply({ error: "automation_not_found" }, 404);
    if (blueprint.trigger_type !== "manual" || blueprint.status !== "validated" || blueprint.enabled) {
      return reply({ error: "automation_not_ready_for_manual_run" }, 409);
    }
    const { data, error } = await admin.from("aic_automation_runs").insert({
      automation_id: automationId, user_id: userId, status, output,
      model_provider: typeof body.model_provider === "string" ? body.model_provider.slice(0,40) : null,
      model_id: typeof body.model_id === "string" ? body.model_id.slice(0,180) : null
    }).select("id,status,output,model_provider,model_id,created_at").single();
    if (error) return reply({ error: "automation_run_save_failed" }, 500);
    await audit(admin, userId, "automation.manual_run.completed", "AIC manually generated an automation report; no external actions were executed.", "automation", automationId, { run_id: data.id, status });
    return reply({ ok: true, run: data, note: "This run generated a report only. It did not send messages, publish content, modify external systems, or schedule future runs." });
  }

  if (action === "automation.validate") {
    const id = String(body.id || "");
    if (!uuid.test(id)) return reply({ error: "valid_automation_id_required" }, 400);
    const { data, error } = await admin.from("aic_automation_blueprints")
      .select("id,steps,trigger_type,schedule_minutes,model_provider,model_id")
      .eq("id", id).eq("user_id", userId).maybeSingle();
    if (error) return reply({ error: "automation_validation_failed" }, 500);
    if (!data) return reply({ error: "automation_not_found" }, 404);
    const valid = Array.isArray(data.steps) && data.steps.length > 0 && data.steps.length <= 12 &&
      data.steps.every((x: unknown) => typeof x === "string" && x.length > 0 && x.length <= 300) &&
      (data.trigger_type === "manual" || (data.trigger_type === "schedule" && [60,360,720,1440].includes(Number(data.schedule_minutes)) && !!data.model_provider && !!data.model_id));
    const { error: updateError } = await admin.from("aic_automation_blueprints")
      .update({ status: valid ? "validated" : "draft", updated_at: new Date().toISOString() })
      .eq("id", id).eq("user_id", userId);
    if (updateError) return reply({ error: "automation_validation_save_failed" }, 500);
    return reply({ ok: true, valid, status: valid ? "validated" : "draft", note: valid ? "Workflow structure validated. Manual runs generate reports; scheduled runs require explicit enablement." : "Check steps and schedule/model settings. Event triggers are not supported in this release." });
  }
  if (action === "change.records.list") {
    if (!isOwner) return reply({ error: "owner_only" }, 403);
    const { data, error } = await admin.from("aic_change_records")
      .select("id,created_by,change_kind,summary,repository,base_commit,proposed_commit,test_status,test_report,approval_id,rollback_reference,status,created_at,updated_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) return reply({ error: "change_records_read_failed" }, 500);
    return reply({ ok: true, records: data || [] });
  }

  if (action === "agents.list") {
    const { data, error } = await admin.from("aic_agent_profiles")
      .select("slug,name,description,capabilities,status").order("name");
    if (error) return reply({ error: "agents_read_failed" }, 500);
    return reply({ ok: true, agents: data || [] });
  }
  if (action === "tools.list") {
    const { data, error } = await admin.from("aic_tool_catalog")
      .select("slug,category,label,description,status,requires_approval,notes").order("category");
    if (error) return reply({ error: "tools_read_failed" }, 500);
    return reply({ ok: true, tools: data || [] });
  }

  if (action === "approvals.list") {
    let query = admin.from("aic_action_approvals")
      .select("id,requested_by,scope,action_type,summary,details,risk_level,status,requested_at,expires_at,decided_by,decided_at,decision_note")
      .order("requested_at", { ascending: false }).limit(100);
    if (!isOwner) query = query.eq("requested_by", userId);
    const { data, error } = await query;
    if (error) return reply({ error: "approvals_read_failed" }, 500);
    return reply({ ok: true, approvals: data || [] });
  }
  if (action === "approvals.create") {
    const summary = typeof body.summary === "string" ? body.summary.trim() : "";
    const actionType = typeof body.action_type === "string" ? body.action_type.trim() : "";
    const scope = String(body.scope || "user");
    const risk = String(body.risk_level || "medium");
    if (summary.length < 4 || summary.length > 240 || actionType.length < 2 || actionType.length > 80 ||
      !["user","platform","community"].includes(scope) || !["low","medium","high","critical"].includes(risk)) return reply({ error: "invalid_approval_request" }, 400);
    const details = body.details && typeof body.details === "object" && !Array.isArray(body.details) ? body.details : {};
    const { data, error } = await admin.from("aic_action_approvals")
      .insert({ requested_by: userId, scope, action_type: actionType, summary, details, risk_level: risk })
      .select("id,scope,action_type,summary,risk_level,status,requested_at,expires_at").single();
    if (error) return reply({ error: "approval_request_failed" }, 500);
    await audit(admin, userId, "approval.requested", "AIC action approval requested.", "approval", data.id, { scope, action_type: actionType, risk_level: risk });
    return reply({ ok: true, approval: data, note: "An approval record is not an execution; the requested action remains unapplied." });
  }
  if (action === "approvals.decide") {
    if (!isOwner) return reply({ error: "owner_only" }, 403);
    const id = String(body.id || ""), decision = String(body.decision || "");
    if (!uuid.test(id) || !["approved","rejected"].includes(decision)) return reply({ error: "valid_approval_and_decision_required" }, 400);
    const { data, error } = await admin.from("aic_action_approvals")
      .update({ status: decision, decided_by: userId, decided_at: new Date().toISOString(),
        decision_note: typeof body.note === "string" ? body.note.slice(0, 500) : null })
      .eq("id", id).eq("status", "pending").gt("expires_at", new Date().toISOString())
      .select("id,status,decided_at").maybeSingle();
    if (error) return reply({ error: "approval_decision_failed" }, 500);
    if (!data) return reply({ error: "approval_not_pending_or_expired" }, 409);
    await audit(admin, userId, "approval.decided", "Owner reviewed an AIC approval request.", "approval", id, { decision });
    return reply({ ok: true, approval: data, note: "Decision recorded. No production action was executed." });
  }

  if (action === "audit.list") {
    if (!isOwner) return reply({ error: "owner_only" }, 403);
    const { data, error } = await admin.from("aic_audit_events")
      .select("id,actor_id,event_type,target_type,target_id,summary,metadata,created_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) return reply({ error: "audit_read_failed" }, 500);
    return reply({ ok: true, events: data || [] });
  }

  if (action === "bots.active") {
    const serverId = String(body.server_id || "");
    if (!uuid.test(serverId)) return reply({ error: "valid_server_id_required" }, 400);
    const { data: membership, error: memberError } = await admin.from("aic_server_members")
      .select("role").eq("server_id", serverId).eq("user_id", userId).maybeSingle();
    if (memberError || !membership) return reply({ error: "server_membership_required" }, 403);
    const { data, error } = await admin.from("aic_server_bot_configs")
      .select("id,name,purpose,capabilities,created_by")
      .eq("server_id", serverId).eq("enabled", true).limit(10);
    if (error) return reply({ error: "active_bots_read_failed" }, 500);
    return reply({ ok: true, bots: data || [] });
  }
  if (action === "bots.set_enabled") {
    const id = String(body.id || "");
    const enabled = body.enabled === true;
    if (!uuid.test(id) || typeof body.enabled !== "boolean" || body.confirmed !== true) return reply({ error: "explicit_confirmation_required" }, 400);
    const { data: bot, error: botError } = await admin.from("aic_server_bot_configs")
      .select("id,server_id,name,created_by,enabled").eq("id", id).maybeSingle();
    if (botError || !bot) return reply({ error: "bot_not_found" }, 404);
    const { data: membership, error: memberError } = await admin.from("aic_server_members")
      .select("role").eq("server_id", bot.server_id).eq("user_id", userId).maybeSingle();
    if (memberError || !membership || !["owner","admin"].includes(membership.role)) return reply({ error: "server_manager_required" }, 403);
    const { data, error } = await admin.from("aic_server_bot_configs")
      .update({ enabled, requires_owner_approval: !enabled, updated_at: new Date().toISOString() })
      .eq("id", id).select("id,name,enabled,requires_owner_approval,updated_at").single();
    if (error) return reply({ error: "bot_update_failed" }, 500);
    await audit(admin, userId, enabled ? "bot.enabled" : "bot.disabled", enabled ? "In-app server bot enabled by a server manager." : "In-app server bot disabled by a server manager.", "server_bot", id, { server_id: bot.server_id });
    return reply({ ok: true, bot: data, note: enabled ? "Bot only replies when directly mentioned. It cannot delete messages, mute members, or take moderation actions." : "Bot disabled." });
  }

  if (action === "bots.list" || action === "bots.create") {
    const serverId = String(body.server_id || "");
    if (!uuid.test(serverId)) return reply({ error: "valid_server_id_required" }, 400);
    const { data: membership, error: memberError } = await admin.from("aic_server_members")
      .select("role").eq("server_id", serverId).eq("user_id", userId).maybeSingle();
    if (memberError || !membership || !["owner","admin"].includes(membership.role)) return reply({ error: "server_manager_required" }, 403);
    if (action === "bots.list") {
      const { data, error } = await admin.from("aic_server_bot_configs")
        .select("id,name,purpose,capabilities,enabled,requires_owner_approval,created_at,updated_at")
        .eq("server_id", serverId).order("created_at", { ascending: false }).limit(50);
      if (error) return reply({ error: "bot_blueprints_read_failed" }, 500);
      return reply({ ok: true, blueprints: data || [], note: "In-app bots can be enabled by a server manager. They respond only to direct mentions and do not perform enforcement actions." });
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const purpose = typeof body.purpose === "string" ? body.purpose.trim() : "";
    const requested = Array.isArray(body.capabilities) ? body.capabilities : [];
    const selected = [...new Set(requested.map(String))].filter((x: string) => capabilities.has(x));
    if (name.length < 2 || name.length > 64 || purpose.length < 4 || purpose.length > 600 || !selected.length) return reply({ error: "invalid_bot_blueprint" }, 400);
    const { data, error } = await admin.from("aic_server_bot_configs")
      .insert({ server_id: serverId, created_by: userId, name, purpose, capabilities: selected, enabled: false, requires_owner_approval: true })
      .select("id,name,purpose,capabilities,enabled,requires_owner_approval,created_at").single();
    if (error) return reply({ error: "bot_blueprint_create_failed" }, 500);
    await audit(admin, userId, "bot.blueprint.created", "Server bot blueprint created.", "server_bot", data.id, { server_id: serverId });
    return reply({ ok: true, blueprint: data, note: "Blueprint saved disabled. A server manager must explicitly enable it before it can respond to direct mentions." });
  }

  return reply({ error: "unsupported_action" }, 400);
});
