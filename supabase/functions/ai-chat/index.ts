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
  const ownerId = Deno.env.get("AIC_OWNER_USER_ID") || "";
  let allowed = !!ownerId && uuid.test(ownerId) && data.user.id === ownerId;
  if (!allowed) {
    const { data: grant, error: grantError } = await admin.from("beta_access")
      .select("user_id,expires_at,revoked_at").eq("user_id", data.user.id).maybeSingle();
    allowed = !grantError && !!grant && !grant.revoked_at &&
      (!grant.expires_at || new Date(grant.expires_at).getTime() > Date.now());
  }
  if (!allowed) return { error: "beta_access_required" as const };
  return { admin, userId: data.user.id };
}

async function getFreeModels(key: string) {
  const response = await fetch("https://openrouter.ai/api/v1/models", {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!response.ok) throw new Error("model_catalog_unavailable");
  const payload = await response.json();
  const models = Array.isArray(payload.data) ? payload.data : [];
  return models.filter((m: any) => {
    const p = m?.pricing || {};
    return typeof m?.id === "string" && Number(p.prompt) === 0 && Number(p.completion) === 0;
  }).slice(0, 100).map((m: any) => ({
    id: m.id,
    name: typeof m.name === "string" ? m.name : m.id,
    context_length: Number(m.context_length) || null,
  }));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("origin");
    if (origin && origin !== ORIGIN) return new Response(null, { status: 403, headers: cors });
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const origin = req.headers.get("origin");
  if (origin && origin !== ORIGIN) return reply({ error: "origin_not_allowed" }, 403);

  const identity = await identify(req);
  if ("error" in identity) return reply({ error: identity.error }, identity.error === "unauthorized" ? 401 : 403);
  const key = Deno.env.get("OPENROUTER_API_KEY") || "";
  if (!key) return reply({ error: "provider_not_configured", message: "Kurucu, sağlayıcı API anahtarını Supabase Edge Function Secrets bölümüne eklemeli." }, 503);

  let body: any;
  try {
    const raw = await req.text();
    if (raw.length > 24000) return reply({ error: "request_too_large" }, 413);
    body = JSON.parse(raw);
  } catch { return reply({ error: "invalid_json" }, 400); }

  if (body?.action === "models") {
    try {
      const models = await getFreeModels(key);
      return reply({ ok: true, provider: "OpenRouter", models });
    } catch {
      return reply({ error: "model_catalog_unavailable", message: "Ücretsiz model listesi şu anda alınamadı." }, 502);
    }
  }
  if (body?.action !== "chat") return reply({ error: "unsupported_action" }, 400);

  const model = typeof body.model === "string" ? body.model : "";
  const messages = body.messages;
  if (!/^[a-z0-9._/-]{2,160}$/i.test(model) || !Array.isArray(messages) || messages.length < 1 || messages.length > 12) {
    return reply({ error: "invalid_chat_request" }, 400);
  }
  const clean = [];
  for (const item of messages) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string" ||
        item.content.length < 1 || item.content.length > 6000) {
      return reply({ error: "invalid_message" }, 400);
    }
    clean.push({ role: item.role, content: item.content });
  }
  if (clean[clean.length - 1]?.role !== "user") return reply({ error: "last_message_must_be_user" }, 400);

  // Only models whose published prompt and completion prices are both zero are allowed.
  let freeModels: { id: string }[];
  try { freeModels = await getFreeModels(key); }
  catch { return reply({ error: "model_catalog_unavailable" }, 502); }
  if (!freeModels.some((m) => m.id === model)) return reply({ error: "free_model_only", message: "Beta sürümünde yalnızca fiyatı sıfır olarak listelenen modeller kullanılabilir." }, 403);

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await identity.admin.from("aic_ai_usage_events")
    .select("id", { count: "exact", head: true })
    .eq("user_id", identity.userId).gte("created_at", since);
  if (countError) return reply({ error: "usage_check_failed" }, 500);
  if ((count || 0) >= 20) return reply({ error: "rate_limit", message: "Saatlik deneme sınırına ulaştın. Bir süre sonra tekrar dene." }, 429);

  const { error: logError } = await identity.admin.from("aic_ai_usage_events")
    .insert({ user_id: identity.userId, provider: "openrouter" });
  if (logError) return reply({ error: "usage_log_failed" }, 500);

  try {
    const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": ORIGIN,
        "X-OpenRouter-Title": "AI Central",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You are AIC, a helpful assistant. Reply in the user's language. Be clear, accurate, age-appropriate, and honest about uncertainty." },
          ...clean,
        ],
        max_tokens: 1200,
        temperature: 0.7,
        stream: false,
      }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const status = upstream.status === 401 ? 502 : upstream.status;
      return reply({ error: "provider_request_failed", message: upstream.status === 429
        ? "Sağlayıcı şu anda istek sınırına ulaştı."
        : upstream.status === 402 ? "Seçilen model sağlayıcı tarafında ücretsiz kullanım için uygun değil."
        : "Sağlayıcı yanıt veremedi. Biraz sonra tekrar dene." }, status);
    }
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return reply({ error: "empty_provider_response" }, 502);
    return reply({
      ok: true,
      answer: answer.slice(0, 16000),
      model: data.model || model,
      usage: data.usage ? {
        prompt_tokens: Number(data.usage.prompt_tokens) || 0,
        completion_tokens: Number(data.usage.completion_tokens) || 0,
        total_tokens: Number(data.usage.total_tokens) || 0,
      } : null,
    });
  } catch {
    return reply({ error: "provider_unreachable", message: "AI sağlayıcısına şu anda ulaşılamıyor." }, 502);
  }
});
