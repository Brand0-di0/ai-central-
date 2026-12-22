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
  const { data: ownerIdentity, error: ownerIdentityError } = await admin.from("aic_owner_identity").select("owner_user_id").eq("singleton", true).maybeSingle();
  const ownerId = ownerIdentity?.owner_user_id || "";
  let allowed = !ownerIdentityError && uuid.test(ownerId) && data.user.id === ownerId;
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
  const parallel = body?.action === "parallel";
  if (body?.action !== "chat" && !parallel) return reply({ error: "unsupported_action" }, 400);

  const model = typeof body.model === "string" ? body.model : "";
  const requestedModels: string[] = parallel
    ? (Array.isArray(body.models) ? body.models : [])
    : [model];
  const messages = body.messages;
  if ((parallel && (requestedModels.length < 2 || requestedModels.length > 3)) ||
      requestedModels.some((id: unknown) => typeof id !== "string" || !/^[a-z0-9._/-]{2,160}$/i.test(id)) ||
      !Array.isArray(messages) || messages.length < 1 || messages.length > 12) {
    return reply({ error: "invalid_chat_request" }, 400);
  }
  if (new Set(requestedModels).size !== requestedModels.length) return reply({ error: "duplicate_models" }, 400);
  const clean: Array<{ role: "user" | "assistant"; content: string }> = [];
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
  const availableModels = new Set(freeModels.map((m) => m.id));
  if (requestedModels.some((id) => !availableModels.has(id))) {
    return reply({ error: "free_model_only", message: "Seçilen modellerin tamamı ücretsiz olarak doğrulanamadı." }, 403);
  }

  // Reserve quota atomically so concurrent requests cannot exceed the hourly limit.
  const { data: reserved, error: reserveError } = await identity.admin.rpc(
    "reserve_aic_ai_usage",
    { p_user_id: identity.userId, p_count: requestedModels.length },
  );
  if (reserveError) return reply({ error: "usage_reservation_failed" }, 500);
  if (reserved !== true) {
    return reply({ error: "rate_limit", message: "Bu istek saatlik AI kullanım sınırını aşacak. Daha az model seç veya daha sonra tekrar dene." }, 429);
  }

  const requestModel = async (modelId: string) => {
    try {
      const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "HTTP-Referer": ORIGIN,
          "X-OpenRouter-Title": "AI Central",
        },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          model: modelId,
          messages: [
            { role: "system", content: "You are an independent AI assistant inside AI Central. Reply in the user's language. Be clear, accurate, age-appropriate, and honest about uncertainty. Do not claim to be another model." },
            ...clean,
          ],
          max_tokens: 1200,
          temperature: 0.7,
          stream: false,
        }),
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return { ok: false, model: modelId, error: upstream.status === 429 ? "provider_rate_limit" : upstream.status === 402 ? "provider_payment_required" : "provider_request_failed" };
      }
      const answer = data?.choices?.[0]?.message?.content;
      if (typeof answer !== "string" || !answer.trim()) return { ok: false, model: modelId, error: "empty_provider_response" };
      return {
        ok: true, model: data.model || modelId, answer: answer.slice(0, 12000),
        usage: data.usage ? {
          prompt_tokens: Number(data.usage.prompt_tokens) || 0,
          completion_tokens: Number(data.usage.completion_tokens) || 0,
          total_tokens: Number(data.usage.total_tokens) || 0,
        } : null,
      };
    } catch {
      return { ok: false, model: modelId, error: "provider_unreachable" };
    }
  };

  if (parallel) {
    const results = await Promise.all(requestedModels.map(requestModel));
    const successful = results.filter((item) => item.ok).length;
    if (!successful) return reply({ error: "all_models_failed", results }, 502);
    return reply({ ok: true, mode: "parallel", results, successful, failed: results.length - successful });
  }

  const result = await requestModel(requestedModels[0]);
  if (!result.ok) return reply({ error: result.error, model: result.model }, 502);
  return reply({ ok: true, answer: result.answer, model: result.model, usage: result.usage });
});
