import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://brand0-di0.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("origin");
    if (origin !== "https://brand0-di0.github.io") {
      return new Response(null, { status: 403, headers: corsHeaders });
    }
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (req.headers.get("origin") !== "https://brand0-di0.github.io") {
    return json({ error: "origin_not_allowed" }, 403);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ error: "server_not_configured" }, 503);
  }

  const authorization = req.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return json({ error: "unauthorized" }, 401);

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "unauthorized" }, 401);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // The owner identity is stored in a locked table: RLS is enabled and
  // anon/authenticated have no table privileges. Only service-role can read it.
  const { data: identity, error: identityError } = await admin
    .from("aic_owner_identity")
    .select("owner_user_id")
    .eq("singleton", true)
    .maybeSingle();
  const ownerUserId = identity?.owner_user_id;
  if (identityError || typeof ownerUserId !== "string" || !uuidPattern.test(ownerUserId)) {
    return json({ error: "owner_identity_not_configured" }, 503);
  }
  if (authData.user.id !== ownerUserId) return json({ error: "forbidden" }, 403);

  const rawBody = await req.text();
  if (rawBody.length > 4096) return json({ error: "request_too_large" }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const action = body.action;
  if (!["check_owner", "list_feedback", "list_private_viewers", "add_private_viewer", "remove_private_viewer", "list_plans", "update_plan_config", "grant_access", "grant_pro", "grant_plus_gift", "revoke_access", "revoke_pro", "revoke_plus_gift"].includes(String(action))) {
    return json({ error: "unsupported_action" }, 400);
  }
  if (action === "check_owner") {
    return json({ ok: true, is_owner: true });
  }

  if (action === "list_plans") {
    const { data, error } = await admin.from("aic_subscription_plans")
      .select("code,name,tagline,monthly_price_try,currency,features,limits,sales_enabled,display_order,is_featured")
      .order("display_order", { ascending: true });
    if (error) return json({ error: "plan_catalog_read_failed" }, 500);
    return json({ ok: true, plans: data ?? [] });
  }

  if (action === "update_plan_config") {
    const code = body.code;
    if (!["free", "plus", "ultra"].includes(String(code))) return json({ error: "invalid_plan_code" }, 400);
    const update: Record<string, unknown> = { updated_at: new Date().toISOString(), updated_by: ownerUserId };
    if (body.monthly_price_try !== undefined) {
      const price = body.monthly_price_try;
      if (price !== null && (typeof price !== "number" || !Number.isFinite(price) || price < 0 || price > 10000000)) {
        return json({ error: "invalid_monthly_price" }, 400);
      }
      update.monthly_price_try = price;
    }
    if (body.tagline !== undefined) {
      if (typeof body.tagline !== "string" || body.tagline.trim().length < 8 || body.tagline.length > 240) return json({ error: "invalid_tagline" }, 400);
      update.tagline = body.tagline.trim();
    }
    if (body.features !== undefined) {
      if (!Array.isArray(body.features) || body.features.length > 30 || body.features.some((v) => typeof v !== "string" || v.trim().length < 2 || v.length > 180)) {
        return json({ error: "invalid_features" }, 400);
      }
      update.features = body.features.map((v) => v.trim());
    }
    if (body.limits !== undefined) {
      if (!body.limits || typeof body.limits !== "object" || Array.isArray(body.limits)) return json({ error: "invalid_limits" }, 400);
      const allowedKeys = ["ai_messages_per_day","parallel_models","active_projects","automations","project_storage_mb","community_upload_mb"];
      const limits = body.limits as Record<string, unknown>;
      if (Object.keys(limits).some((k) => !allowedKeys.includes(k)) || Object.values(limits).some((v) => typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 1000000)) {
        return json({ error: "invalid_limits" }, 400);
      }
      update.limits = limits;
    }
    // Sales remain disabled until checkout, tax, invoices and payment webhooks are implemented.
    update.sales_enabled = false;
    const { data, error } = await admin.from("aic_subscription_plans")
      .update(update).eq("code", code)
      .select("code,name,tagline,monthly_price_try,currency,features,limits,sales_enabled")
      .single();
    if (error) return json({ error: "plan_config_update_failed" }, 500);
    return json({ ok: true, plan: data, sales_enabled: false });
  }

  if (action === "list_private_viewers") {
    const { data, error } = await admin
      .from("aic_private_viewers")
      .select("viewer_id,added_at")
      .eq("owner_id", ownerUserId)
      .order("added_at", { ascending: false });
    if (error) return json({ error: "private_viewers_read_failed" }, 500);
    const viewers = [];
    for (const row of data ?? []) {
      const { data: userData } = await admin.auth.admin.getUserById(row.viewer_id);
      viewers.push({
        user_id: row.viewer_id,
        email: userData.user?.email ?? null,
        added_at: row.added_at,
      });
    }
    return json({ ok: true, viewers });
  }

  if (action === "add_private_viewer" || action === "remove_private_viewer") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "valid_email_required" }, 400);
    }

    let matchedUser = null;
    for (let page = 1; page <= 10 && !matchedUser; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return json({ error: "user_lookup_failed" }, 500);
      matchedUser = (data.users ?? []).find((u) => (u.email ?? "").toLowerCase() === email) ?? null;
      if (!data.users || data.users.length < 1000) break;
    }
    if (!matchedUser) return json({ error: "account_not_found" }, 404);
    if (matchedUser.id === ownerUserId) return json({ error: "cannot_add_owner_as_viewer" }, 400);

    if (action === "add_private_viewer") {
      const { error } = await admin.from("aic_private_viewers").upsert({
        owner_id: ownerUserId,
        viewer_id: matchedUser.id,
      }, { onConflict: "owner_id,viewer_id" });
      if (error) return json({ error: "private_viewer_add_failed" }, 500);
      return json({ ok: true, action, viewer: { user_id: matchedUser.id, email: matchedUser.email } });
    }

    const { error } = await admin.from("aic_private_viewers")
      .delete().eq("owner_id", ownerUserId).eq("viewer_id", matchedUser.id);
    if (error) return json({ error: "private_viewer_remove_failed" }, 500);
    return json({ ok: true, action, viewer: { user_id: matchedUser.id, email: matchedUser.email } });
  }

  if (action === "list_feedback") {
    const { data, error } = await admin
      .from("beta_feedback")
      .select("id,user_id,category,severity,title,message,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return json({ error: "feedback_read_failed" }, 500);
    return json({ ok: true, items: data ?? [] });
  }

  let targetUser = null;
  if (typeof body.user_id === "string" && uuidPattern.test(body.user_id)) {
    const { data, error } = await admin.auth.admin.getUserById(body.user_id);
    if (error || !data.user) return json({ error: "target_user_not_found" }, 404);
    targetUser = data.user;
  } else if (typeof body.email === "string") {
    const email = body.email.trim().toLowerCase();
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "valid_email_or_user_id_required" }, 400);
    }
    for (let page = 1; page <= 10 && !targetUser; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return json({ error: "user_lookup_failed" }, 500);
      targetUser = (data.users ?? []).find((u) => (u.email ?? "").toLowerCase() === email) ?? null;
      if (!data.users || data.users.length < 1000) break;
    }
    if (!targetUser) return json({ error: "target_user_not_found" }, 404);
  } else {
    return json({ error: "valid_email_or_user_id_required" }, 400);
  }
  const userId = targetUser.id;
  if (userId === ownerUserId) return json({ error: "cannot_change_owner_access" }, 400);

  if (action === "grant_access") {
    const days = body.days;
    if (typeof days !== "number" || !Number.isInteger(days) || days < 1 || days > 90) {
      return json({ error: "days_must_be_1_to_90" }, 400);
    }
    const expiresAt = new Date(Date.now() + Number(days) * 86400000).toISOString();
    const { error } = await admin.from("beta_access").upsert({
      user_id: userId,
      granted_at: new Date().toISOString(),
      granted_by: ownerUserId,
      expires_at: expiresAt,
      revoked_at: null,
      note: "Granted by AIC owner beta-admin",
    }, { onConflict: "user_id" });
    if (error) return json({ error: "beta_access_write_failed" }, 500);
    return json({ ok: true, action, user_id: userId, expires_at: expiresAt });
  }

  if (action === "grant_pro") {
    const { data: access, error: accessError } = await admin
      .from("beta_access")
      .select("expires_at, revoked_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (accessError) return json({ error: "beta_access_check_failed" }, 500);
    if (!access || access.revoked_at || (access.expires_at && Date.parse(access.expires_at) <= Date.now())) {
      return json({ error: "active_beta_access_required" }, 409);
    }
    const days = body.days;
    if (typeof days !== "number" || !Number.isInteger(days) || days < 1 || days > 30) {
      return json({ error: "pro_days_must_be_1_to_30" }, 400);
    }
    const startsAt = new Date();
    const expiresAt = new Date(startsAt.getTime() + Number(days) * 86400000);
    const { error } = await admin.from("beta_entitlements").insert({
      user_id: userId,
      plan: "pro",
      status: "active",
      starts_at: startsAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      granted_by: ownerUserId,
      reason: "Closed beta Pro trial",
    });
    if (error) return json({ error: "pro_entitlement_write_failed" }, 500);
    return json({ ok: true, action, user_id: userId, expires_at: expiresAt.toISOString() });
  }

  if (action === "grant_plus_gift") {
    const { data: access, error: accessError } = await admin
      .from("beta_access")
      .select("expires_at, revoked_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (accessError) return json({ error: "beta_access_check_failed" }, 500);
    if (!access || access.revoked_at || (access.expires_at && Date.parse(access.expires_at) <= Date.now())) {
      return json({ error: "active_beta_access_required" }, 409);
    }
    const days = body.days === undefined ? 365 : body.days;
    if (typeof days !== "number" || !Number.isInteger(days) || days < 1 || days > 3650) {
      return json({ error: "gift_days_must_be_1_to_3650" }, 400);
    }
    const startsAt = new Date();
    const expiresAt = new Date(startsAt.getTime() + days * 86400000);
    const { error } = await admin.from("beta_entitlements").insert({
      user_id: userId,
      plan: "plus",
      status: "active",
      starts_at: startsAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      granted_by: ownerUserId,
      reason: "AI Central closed beta tester Plus plan gift",
    });
    if (error) return json({ error: "plus_gift_write_failed" }, 500);
    return json({ ok: true, action, user_id: userId, plan: "plus", expires_at: expiresAt.toISOString() });
  }

  if (action === "revoke_plus_gift") {
    const { error } = await admin.from("beta_entitlements").update({
      status: "revoked",
    }).eq("user_id", userId).eq("plan", "plus").eq("status", "active")
      .ilike("reason", "%closed beta tester Plus plan gift%");
    if (error) return json({ error: "plus_gift_revoke_failed" }, 500);
    return json({ ok: true, action, user_id: userId });
  }

  if (action === "revoke_access") {
    const { error } = await admin.from("beta_access").update({
      revoked_at: new Date().toISOString(),
    }).eq("user_id", userId);
    if (error) return json({ error: "beta_access_revoke_failed" }, 500);
    return json({ ok: true, action, user_id: userId });
  }

  if (action === "revoke_pro") {
    const { error } = await admin.from("beta_entitlements").update({
      status: "revoked",
    }).eq("user_id", userId).eq("plan", "pro").eq("status", "active");
    if (error) return json({ error: "pro_revoke_failed" }, 500);
    return json({ ok: true, action, user_id: userId });
  }

  return json({ error: "unsupported_action" }, 400);
});
