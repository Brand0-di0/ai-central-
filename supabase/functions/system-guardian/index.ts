import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://brand0-di0.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-aic-guardian-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });

type Finding = {
  severity: "info" | "warning" | "critical";
  category: string;
  title: string;
  detail: string;
  recommendation: string;
  fingerprint: string;
};

async function scheduledScanGate(admin: any) {
  const { data: settings, error: settingsError } = await admin.from("aic_guardian_settings")
    .select("enabled,interval_minutes,notify_owner").eq("singleton", true).maybeSingle();
  if (settingsError) return { run: false, reason: "settings_unavailable" };
  if (settings && settings.enabled === false) return { run: false, reason: "disabled" };
  const interval = Number(settings?.interval_minutes || 60);
  const { data: last, error: lastError } = await admin.from("aic_guardian_runs")
    .select("started_at").eq("trigger_source", "hourly")
    .in("status", ["completed","warning","failed"])
    .order("started_at", { ascending: false }).limit(1).maybeSingle();
  if (lastError) return { run: false, reason: "schedule_check_failed" };
  if (last?.started_at && Date.now() - new Date(last.started_at).getTime() < interval * 60000) {
    return { run: false, reason: "interval_not_elapsed", interval_minutes: interval, last_scan_at: last.started_at };
  }
  return { run: true, interval_minutes: interval };
}

async function runScan(admin: any, triggerSource: "hourly" | "manual", ownerConfigured: boolean, anonKey: string) {
  const { data: run, error: runError } = await admin
    .from("aic_guardian_runs")
    .insert({ trigger_source: triggerSource, status: "running" })
    .select("id")
    .single();
  if (runError || !run) return json({ error: "guardian_run_create_failed" }, 500);

  const findings: Finding[] = [];
  const add = (finding: Finding) => findings.push(finding);

  try {
    const appResponse = await fetch("https://brand0-di0.github.io/ai-central-/", { redirect: "follow" });
    const appHtml = await appResponse.text();
    if (!appResponse.ok || !appHtml.includes("<title>AI Central")) {
      add({
        severity: "critical",
        category: "frontend",
        title: "AIC web uygulaması kontrolü başarısız",
        detail: "GitHub Pages yanıtı beklenen HTTP durumunu veya uygulama başlığını döndürmedi.",
        recommendation: "GitHub Pages deployment geçmişini ve son başarılı ana dal derlemesini elle incele. Otomatik dosya değişikliği yapılmadı.",
        fingerprint: "frontend-pages-check",
      });
    }
  } catch {
    add({
      severity: "critical",
      category: "frontend",
      title: "AIC web uygulamasına ulaşılamadı",
      detail: "GitHub Pages adresine yapılan sağlık isteği tamamlanamadı.",
      recommendation: "GitHub Pages servis durumunu ve deployment geçmişini kontrol et. Otomatik düzeltme yapılmadı.",
      fingerprint: "frontend-pages-fetch",
    });
  }

  try {
    const authResponse = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/health`, {
      headers: { apikey: anonKey },
    });
    if (!authResponse.ok) {
      add({
        severity: "critical",
        category: "supabase-auth",
        title: "Supabase Auth sağlık kontrolü başarısız",
        detail: `Auth sağlık endpoint'i HTTP ${authResponse.status} yanıtı verdi.`,
        recommendation: "Supabase Auth durumunu ve proje günlüklerini incele. Otomatik yapılandırma değişikliği yapılmadı.",
        fingerprint: "supabase-auth-health",
      });
    }
  } catch {
    add({
      severity: "critical",
      category: "supabase-auth",
      title: "Supabase Auth endpoint'ine ulaşılamadı",
      detail: "Auth sağlık isteği tamamlanamadı.",
      recommendation: "Supabase servis durumunu ve ağ erişimini kontrol et. Otomatik düzeltme yapılmadı.",
      fingerprint: "supabase-auth-fetch",
    });
  }

  const requiredTables = [
    "profiles",
    "posts",
    "post_comments",
    "post_likes",
    "aic_follows",
    "aic_notifications",
    "beta_access",
    "beta_entitlements",
    "beta_feedback",
    "projects",
    "aic_friendships",
    "aic_direct_conversations",
    "aic_direct_messages",
    "aic_direct_message_attachments",
    "aic_servers",
    "aic_server_members",
    "aic_server_channels",
    "aic_server_messages",
    "aic_server_message_attachments",
    "aic_ai_conversations",
    "aic_ai_messages",
    "aic_ai_usage_events",
    "aic_user_provider_connections",
    "aic_owner_identity",
    "aic_guardian_runs",
    "aic_guardian_findings",
    "aic_guardian_proposals",
    "aic_memory_settings",
    "aic_memory_items",
    "aic_tasks",
    "aic_agent_profiles",
    "aic_tool_catalog",
    "aic_action_approvals",
    "aic_audit_events",
    "aic_server_bot_configs",
    "aic_automation_blueprints",
    "aic_automation_runs",
    "aic_change_records",
    "aic_guardian_settings",
    "aic_owner_alerts",
  ];
  for (const table of requiredTables) {
    const { error } = await admin.from(table).select("*", { head: true, count: "exact" }).limit(1);
    if (error) {
      add({
        severity: "critical",
        category: "database",
        title: `Veritabanı tablosu kontrol edilemedi: ${table}`,
        detail: "Beklenen tablo sorgusu başarısız oldu. Ayrıntı güvenlik amacıyla genel tutuldu.",
        recommendation: "Tablonun migration geçmişini ve Supabase API erişimini incele. Guardian şema değişikliği uygulamaz.",
        fingerprint: `table-check-${table}`,
      });
    }
  }

  const { data: rlsStatus, error: rlsStatusError } = await admin.rpc("aic_guardian_rls_status");
  if (rlsStatusError || !Array.isArray(rlsStatus)) {
    add({
      severity: "critical",
      category: "database-security",
      title: "RLS güvenlik duruşu doğrulanamadı",
      detail: "Guardian, beklenen public tabloların Row Level Security durumunu doğrulayamadı.",
      recommendation: "public.aic_guardian_rls_status fonksiyonunun migration durumunu ve yalnızca service_role için EXECUTE yetkisini kontrol et.",
      fingerprint: "database-rls-check-unavailable",
    });
  } else {
    for (const row of rlsStatus as Array<{ table_name: string; rls_enabled: boolean }>) {
      if (!row.rls_enabled) {
        add({
          severity: "critical",
          category: "database-security",
          title: `RLS kapalı: ${row.table_name}`,
          detail: `public.${row.table_name} tablosunda Row Level Security etkin değil.`,
          recommendation: "Tablonun istemci erişim gereksinimini incele; uygun RLS politikalarını hazırlayıp ayrı onayla uygula. Guardian otomatik politika oluşturmaz.",
          fingerprint: `rls-disabled-${row.table_name}`,
        });
      }
    }
  }

  const { data: bucket, error: bucketError } = await admin.storage.getBucket("aic-avatars");
  if (bucketError || !bucket || bucket.public) {
    add({
      severity: "warning",
      category: "storage",
      title: "Profil fotoğrafı deposu beklenen özel ayarda değil",
      detail: "aic-avatars deposu bulunamadı veya özel erişim ayarı doğrulanamadı.",
      recommendation: "Supabase Storage bölümünde aic-avatars deposunun private olduğunu ve RLS politikalarının etkin olduğunu elle kontrol et.",
      fingerprint: "avatar-bucket-private",
    });
  }

  const { data: communityBucket, error: communityBucketError } = await admin.storage.getBucket("community-media");
  if (communityBucketError || !communityBucket || communityBucket.public) {
    add({
      severity: "warning",
      category: "storage",
      title: "Topluluk medya deposu beklenen özel ayarda değil",
      detail: "community-media deposu bulunamadı veya private/50 MB ayarı doğrulanamadı.",
      recommendation: "Supabase Storage bölümünde community-media deposunun private olduğunu, dosya boyutu sınırını ve nesne RLS politikalarını elle kontrol et.",
      fingerprint: "community-media-bucket-private",
    });
  }

  const { data: serverFilesBucket, error: serverFilesBucketError } = await admin.storage.getBucket("aic-server-files");
  const serverFilesMimeTypes = ["image/jpeg","image/png","image/webp","image/gif","application/pdf","text/plain"];
  const serverFilesMimeTypesValid = Array.isArray(serverFilesBucket?.allowed_mime_types)
    && serverFilesMimeTypes.every((mime) => serverFilesBucket.allowed_mime_types.includes(mime));
  if (serverFilesBucketError || !serverFilesBucket || serverFilesBucket.public ||
      Number(serverFilesBucket.file_size_limit) !== 8388608 || !serverFilesMimeTypesValid) {
    add({
      severity: "warning",
      category: "storage",
      title: "Sunucu eki deposu beklenen özel ayarda değil",
      detail: "aic-server-files deposu bulunamadı, public durumda veya 8 MB sınırı doğrulanamadı.",
      recommendation: "Sunucu eki deposunun private olduğunu, 8 MB dosya sınırını ve nesne RLS politikalarını kontrol et.",
      fingerprint: "server-files-bucket-private",
    });
  }

  if (!ownerConfigured) {
    add({
      severity: "warning",
      category: "founder-setup",
      title: "Kurucu kimliği doğrulanamadı",
      detail: "Kilitli aic_owner_identity kaydı okunamadı veya geçerli bir kurucu UUID içermiyor.",
      recommendation: "public.aic_owner_identity tablosundaki tekil kurucu bağını ve service-role erişimini incele. Guardian otomatik olarak kimlik kaydı oluşturmaz veya değiştirmez.",
      fingerprint: "founder-owner-identity",
    });
  }

  const criticalCount = findings.filter((x) => x.severity === "critical").length;
  const warningCount = findings.filter((x) => x.severity === "warning").length;
  const insertedFindings: string[] = [];
  let createdProposals = 0;
  let deduplicatedProposals = 0;
  let proposalLookupFailures = 0;
  for (const finding of findings) {
    const { data, error } = await admin.from("aic_guardian_findings")
      .insert({ run_id: run.id, ...finding })
      .select("id")
      .single();
    if (error || !data) continue;
    insertedFindings.push(data.id);

    // Keep one pending review item per recurring finding fingerprint.
    // Historical findings remain intact; reviewed/rejected proposals may be proposed again.
    const { data: matchingFindings, error: findingLookupError } = await admin
      .from("aic_guardian_findings")
      .select("id")
      .eq("fingerprint", finding.fingerprint)
      .order("created_at", { ascending: false })
      .limit(100);
    if (findingLookupError) {
      proposalLookupFailures++;
      continue;
    }

    const matchingFindingIds = (matchingFindings ?? []).map((row: { id: string }) => row.id);
    let hasPendingProposal = false;
    if (matchingFindingIds.length > 0) {
      const { data: pendingProposal, error: proposalLookupError } = await admin
        .from("aic_guardian_proposals")
        .select("id")
        .in("finding_id", matchingFindingIds)
        .eq("status", "proposed")
        .limit(1)
        .maybeSingle();
      if (proposalLookupError) {
        proposalLookupFailures++;
        continue;
      }
      hasPendingProposal = !!pendingProposal;
    }

    if (hasPendingProposal) {
      deduplicatedProposals++;
      continue;
    }

    const { error: proposalInsertError } = await admin.from("aic_guardian_proposals").insert({
      finding_id: data.id,
      title: `İnceleme: ${finding.title}`,
      description: finding.recommendation,
      proposed_action: { kind: "manual_review", automated_apply: false },
      status: "proposed",
    });
    if (!proposalInsertError) createdProposals++;
  }

  // Automatically close stale review items after a complete scan confirms that their finding is gone.
  // This only updates Guardian bookkeeping; it never applies a production repair.
  let resolvedProposals = 0;
  if (criticalCount === 0) {
    const { data: pendingItems, error: pendingItemsError } = await admin
      .from("aic_guardian_proposals")
      .select("id,finding_id")
      .eq("status", "proposed")
      .limit(500);
    if (!pendingItemsError && pendingItems?.length) {
      const findingIds = [...new Set(pendingItems.map((item: { finding_id: string }) => item.finding_id))];
      const { data: sourceFindings, error: sourceFindingsError } = await admin
        .from("aic_guardian_findings")
        .select("id,fingerprint")
        .in("id", findingIds)
        .limit(500);
      if (!sourceFindingsError) {
        const fingerprintByFinding = new Map(
          (sourceFindings ?? []).map((item: { id: string; fingerprint: string }) => [item.id, item.fingerprint]),
        );
        for (const item of pendingItems as Array<{ id: string; finding_id: string }>) {
          const fingerprint = fingerprintByFinding.get(item.finding_id);
          if (fingerprint && !findings.some((current) => current.fingerprint === fingerprint)) {
            const { error: resolveError } = await admin
              .from("aic_guardian_proposals")
              .update({ status: "resolved", resolved_at: new Date().toISOString() })
              .eq("id", item.id)
              .eq("status", "proposed");
            if (!resolveError) resolvedProposals++;
          }
        }
      }
    }
  }

  const status = criticalCount > 0 ? "failed" : warningCount > 0 ? "warning" : "completed";
  const summary = {
    checked_tables: requiredTables.length,
    checked_rls_tables: Array.isArray(rlsStatus) ? rlsStatus.length : 0,
    finding_count: findings.length,
    critical_count: criticalCount,
    warning_count: warningCount,
    proposal_count: createdProposals,
    resolved_proposal_count: resolvedProposals,
    deduplicated_proposal_count: deduplicatedProposals,
    proposal_lookup_failure_count: proposalLookupFailures,
  };
  const { error: updateError } = await admin.from("aic_guardian_runs")
    .update({ status, summary, completed_at: new Date().toISOString() })
    .eq("id", run.id);
  if (updateError) return json({ error: "guardian_run_finalize_failed", run_id: run.id }, 500);
  if (findings.length > 0) {
    const { data: settings } = await admin.from("aic_guardian_settings")
      .select("notify_owner").eq("singleton", true).maybeSingle();
    const { data: owner } = await admin.from("aic_owner_identity")
      .select("owner_user_id").eq("singleton", true).maybeSingle();
    if (settings?.notify_owner !== false && owner?.owner_user_id) {
      const severity = criticalCount > 0 ? "critical" : warningCount > 0 ? "warning" : "info";
      await admin.from("aic_owner_alerts").upsert({
        run_id: run.id, owner_id: owner.owner_user_id, severity,
        title: criticalCount > 0 ? "AI-Central kritik sistem bulgusu" : "AI-Central sistem tarama özeti",
        message: findings.length + " bulgu bulundu: " + criticalCount + " kritik, " + warningCount + " uyarı. Kurucu panelindeki Guardian raporlarını incele.",
      }, { onConflict: "run_id", ignoreDuplicates: true });
    }
  }
  return json({ ok: true, run_id: run.id, status, summary });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && origin !== allowedOrigin) return new Response(null, { status: 403, headers: corsHeaders });
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (origin && origin !== allowedOrigin) return json({ error: "origin_not_allowed" }, 403);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ error: "server_not_configured" }, 503);
  const rawBody = await req.text();
  if (rawBody.length > 4096) return json({ error: "request_too_large" }, 413);
  let body: Record<string, unknown>;
  try { body = JSON.parse(rawBody) as Record<string, unknown>; }
  catch { return json({ error: "invalid_json" }, 400); }

  const action = body.action;
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Use the same locked owner identity as beta-admin. No mutable Edge Function secret.
  const { data: ownerIdentity, error: ownerIdentityError } = await admin
    .from("aic_owner_identity")
    .select("owner_user_id")
    .eq("singleton", true)
    .maybeSingle();
  const ownerUserId = ownerIdentity?.owner_user_id ?? "";
  const ownerConfigured = !ownerIdentityError &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ownerUserId);

  if (action === "scheduled_scan") {
    const suppliedSecret = req.headers.get("x-aic-guardian-secret") || "";
    const { data: validSecret, error: secretError } = await admin.rpc(
      "aic_validate_guardian_cron_secret",
      { p_secret: suppliedSecret },
    );
    if (secretError || validSecret !== true) {
      return json({ error: "scheduled_scan_unauthorized" }, 401);
    }
    const gate = await scheduledScanGate(admin);
    if (!gate.run) return json({ ok: true, skipped: true, reason: gate.reason, interval_minutes: gate.interval_minutes || null, last_scan_at: gate.last_scan_at || null });
    return await runScan(admin, "hourly", ownerConfigured, anonKey || "");
  }

  if (!["run_scan", "list_reports", "mark_alerts_read", "review_proposal", "settings_get", "settings_update"].includes(String(action))) {
    return json({ error: "unsupported_action" }, 400);
  }
  if (!anonKey || !ownerConfigured) return json({ error: "owner_setup_required" }, 503);
  const authorization = req.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return json({ error: "unauthorized" }, 401);
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "unauthorized" }, 401);
  if (authData.user.id !== ownerUserId) return json({ error: "forbidden" }, 403);

  if (action === "settings_get") {
    const { data, error } = await admin.from("aic_guardian_settings").select("enabled,interval_minutes,notify_owner,updated_at").eq("singleton", true).maybeSingle();
    if (error) return json({ error: "guardian_settings_read_failed" }, 500);
    return json({ ok: true, settings: data || { enabled: true, interval_minutes: 60 } });
  }
  if (action === "settings_update") {
    const enabled = body.enabled;
    const interval = Number(body.interval_minutes);
    const notifyOwner = typeof body.notify_owner === "boolean" ? body.notify_owner : true;
    if (typeof enabled !== "boolean" || ![60,120,180,360,720,1440].includes(interval)) {
      return json({ error: "invalid_guardian_settings" }, 400);
    }
    const { data, error } = await admin.from("aic_guardian_settings")
      .upsert({ singleton: true, enabled, interval_minutes: interval, notify_owner: notifyOwner, updated_at: new Date().toISOString() }, { onConflict: "singleton" })
      .select("enabled,interval_minutes,notify_owner,updated_at").single();
    if (error) return json({ error: "guardian_settings_update_failed" }, 500);
    await admin.from("aic_audit_events").insert({ actor_id: ownerUserId, event_type: "guardian.settings.updated", summary: "Owner updated Guardian scan schedule.", metadata: { enabled, interval_minutes: interval, notify_owner: notifyOwner } });
    return json({ ok: true, settings: data });
  }

  if (action === "run_scan") return await runScan(admin, "manual", ownerConfigured, anonKey || "");

  if (action === "list_reports") {
    const [runs, findings, proposals, alerts] = await Promise.all([
      admin.from("aic_guardian_runs").select("id,trigger_source,status,summary,started_at,completed_at").order("started_at", { ascending: false }).limit(10),
      admin.from("aic_guardian_findings").select("id,run_id,severity,category,title,detail,recommendation,created_at").order("created_at", { ascending: false }).limit(100),
      admin.from("aic_guardian_proposals").select("id,finding_id,title,description,status,created_at,reviewed_at,resolved_at").order("created_at", { ascending: false }).limit(100),
      admin.from("aic_owner_alerts").select("id,severity,title,message,read_at,created_at").order("created_at", { ascending: false }).limit(50),
    ]);
    if (runs.error || findings.error || proposals.error) return json({ error: "guardian_reports_read_failed" }, 500);
    if (alerts.error) return json({ error: "guardian_alerts_read_failed" }, 500);
    return json({ ok: true, runs: runs.data ?? [], findings: findings.data ?? [], proposals: proposals.data ?? [], alerts: alerts.data ?? [] });
  }

  if (action === "mark_alerts_read") {
    const { data, error } = await admin.from("aic_owner_alerts")
      .update({ read_at: new Date().toISOString() })
      .eq("owner_id", ownerUserId).is("read_at", null)
      .select("id");
    if (error) return json({ error: "guardian_alerts_mark_read_failed" }, 500);
    await admin.from("aic_audit_events").insert({
      actor_id: ownerUserId,
      event_type: "guardian.alerts.marked_read",
      summary: "Owner marked Guardian alerts as read.",
      metadata: { updated_count: data?.length ?? 0 },
    });
    return json({ ok: true, updated: data?.length ?? 0 });
  }

  const proposalId = typeof body.proposal_id === "string" ? body.proposal_id : "";
  const decision = body.decision;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(proposalId)
      || !["approved", "rejected"].includes(String(decision))) {
    return json({ error: "valid_proposal_and_decision_required" }, 400);
  }
  const { data, error } = await admin.from("aic_guardian_proposals")
    .update({ status: decision, reviewed_by: ownerUserId, reviewed_at: new Date().toISOString() })
    .eq("id", proposalId)
    .eq("status", "proposed")
    .select("id,status")
    .maybeSingle();
  if (error) return json({ error: "proposal_review_failed" }, 500);
  if (!data) return json({ error: "proposal_not_pending" }, 409);
  return json({ ok: true, proposal: data, note: "Approval records review only; no production change was applied." });
});
