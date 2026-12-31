import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const html = readFileSync('index.html', 'utf8');
const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1])
  .filter(code => code.trim());

assert.equal(inlineScripts.length, 1, 'Expected exactly one inline application script.');
const tempFile = join(tmpdir(), 'aic-inline-check.js');
writeFileSync(tempFile, inlineScripts[0]);
const syntax = spawnSync(process.execPath, ['--check', tempFile], { encoding: 'utf8' });
try { unlinkSync(tempFile); } catch {}
assert.equal(syntax.status, 0, syntax.stderr || syntax.stdout || 'Inline JavaScript syntax check failed.');

assert.match(html, /projects:\s*'Proje Pazarı'/, 'Project page must be registered in navigation.');
assert.match(html, /workspace:\s*'AI Çalışma Alanı'/, 'AI workspace page must be registered in navigation.');
assert.match(html, /data-page="data"/, 'Verilerim must be an active beta page, not a placeholder.');
assert.match(html, /async function exportMyData\(/, 'Users must be able to export their own account data.');
assert.match(html, /aic_ai_messages/, 'User export must include AI conversation messages.');
assert.match(html, /aic_direct_messages/, 'User export must include accessible direct messages.');
assert.match(html, /aic_friendships/, 'User export must include friendship records.');

assert.match(html, /function importAicSettings\(/, 'Users must be able to import validated local settings.');
assert.match(html, /format !== 'aic-user-export'/, 'Settings import must validate the export format.');
assert.match(html, /validToolIds\.has\(id\)/, 'Settings import must allowlist known Studio tool IDs.');
assert.match(html, /API anahtarları, parolalar ve oturum tokenları/, 'Data export must disclose excluded credentials and tokens.');
assert.match(html, /data-anchor="projectStudio"/, 'Design Studio navigation must open the existing project studio.');

assert.match(html, /id="page-workspace"/, 'AI workspace shell must exist.');
assert.match(html, /id="page-beta-admin"/, 'Owner-only beta admin page must exist.');
assert.match(html, /id="page-feedback"/, 'Beta feedback page must exist.');
assert.match(html, /async function sendBetaFeedback\(/, 'Beta users must be able to submit feedback.');
assert.match(html, /if \(isAicOwner\) \{\s*betaAccess = true;/, 'The server-verified root owner must bypass tester expiry.');
assert.match(html, /AI-C Sahibi/, 'The owner role must be clearly identified in the account UI.');
assert.match(html, /async function checkAicOwner\(/, 'Admin UI must verify owner status through the server function.');
assert.match(html, /isAicOwner = false/, 'Owner UI privilege must be cleared when signed out.');
assert.match(html, /function showSoon\(name\) \{\s*if \(!betaAccess\)/, 'Upcoming feature routes must also enforce beta access.');
assert.match(html, /async function sendAiMessage\(/, 'AI workspace must call the authenticated provider proxy.');
assert.match(html, /ai-gateway/, 'AI workspace must use the unified multi-provider gateway.');
assert.match(html, /id="aiProviderSelect"/, 'AI workspace must let users choose a provider.');
assert.match(html, /id="aiCredentialSource"/, 'AI workspace must support platform and personal credential sources.');
assert.match(html, /connections\.save/, 'AI workspace must save user-owned provider credentials through the backend.');
assert.match(html, /async function loadAiConnections\(/, 'AI workspace must list saved provider connections.');
assert.match(html, /async function deleteAiProviderConnection\(/, 'Users must be able to revoke their own provider connections.');
assert.match(html, /Sohbetlerin hesabına kaydedilir ve diğer cihazlarından da açılabilir/, 'AI chat history must persist to the signed-in account.');
assert.match(html, /id=\"aiConversationSelect\"/, 'AI workspace must list saved conversations.');
assert.match(html, /async function loadAiHistory\(/, 'AI workspace must load saved conversations.');
assert.match(html, /async function saveAiMessage\(/, 'AI workspace must persist messages.');
assert.match(html, /function safeHttpUrl\(/, 'External project links must be protocol-checked.');
assert.match(html, /async function deleteProject\(/, 'Project owners must be able to remove their own listing.');
assert.doesNotMatch(html, /async function register\(/, 'Public self-registration must remain disabled during closed beta.');
assert.doesNotMatch(html, /(?:const|let|var)\s+\w*(?:SERVICE_ROLE|service_role)\w*\s*=/i, 'A service-role key must never be assigned in client HTML.');

assert.match(html, /list_feedback/, 'Owner review action must be wired into the frontend.');
assert.match(html, /7 günde 1 kez değiştirilebilir/, 'Username changes must show the seven-day limit.');
assert.match(html, /3 gün içinde en fazla 2 kez değiştirilebilir/, 'Display-name changes must show the rolling three-day limit.');
assert.match(html, /AIC_USERNAME_COOLDOWN/, 'Username cooldown database errors must be explained.');
assert.match(html, /AIC_DISPLAY_NAME_LIMIT/, 'Display-name limit database errors must be explained.');
assert.match(html, /checkPasswordAgainstBreachDatabase/, 'Beta signup must screen passwords against the Pwned Passwords range API.');
assert.ok(html.includes('api.pwnedpasswords.com/range/'), 'Breach screening must use the k-anonymity range endpoint.');
assert.match(html, /Add-Padding/, 'Breach screening must request padded responses.');
assert.match(html, /password.length < 8/, 'Beta signup must require at least eight characters.');
assert.ok(html.includes('Parola büyük/küçük harf, rakam ve sembol içermeli'), 'Beta signup must enforce mixed character classes.');
assert.match(html, /createBetaAccount/, 'Beta users must be able to create accounts before owner approval.');
assert.ok(html.includes('emailRedirectTo: window.location.origin + window.location.pathname'), 'Signup confirmation must return to the current GitHub Pages app path, not the repository host root.');
assert.ok(html.includes('detectSessionInUrl: true'), 'Supabase Auth must process the confirmation callback on the app landing page.');
assert.match(html, /beta onayı gerekir/, 'New accounts must remain gated pending owner approval.');
assert.match(html, /isEmail/, 'Owner beta admin must accept a tester email as the target.');
assert.match(html, /friends:\s*'Arkadaşlar'/, 'Friend page must be registered.');
assert.match(html, /messages:\s*'Mesajlar'/, 'Direct-message page must be registered.');
assert.match(html, /id="page-friends"/, 'Friend request UI must exist.');
assert.match(html, /id="page-messages"/, 'Direct-message UI must exist.');
assert.match(html, /async function searchAicUsers\(/, 'Users must be searchable by public username.');
assert.match(html, /request_aic_friend/, 'Friend request RPC must be wired.');
assert.match(html, /respond_aic_friend/, 'Friend request acceptance and decline must be wired.');
assert.match(html, /get_or_create_aic_dm/, 'Direct conversations must be created only for accepted friends.');
assert.match(html, /async function sendDirectMessage\(/, 'Direct messages must be sendable.');
assert.match(html, /async function sendDirectFile\(/, 'Direct messages must support safe file attachments.');
assert.match(html, /aic-dm-files/, 'Direct message files must use private storage.');
assert.match(html, /createSignedUrl\(attachment.object_path,3600\)/, 'DM attachments must use signed URLs.');
assert.match(html, /directMessageRealtime = sb\.channel\('dm:'/ , 'Direct messages must subscribe to realtime inserts.');
assert.match(html, /serverMessageRealtime = sb\.channel\('server-channel:'/ , 'Server messages must subscribe to realtime inserts.');
assert.doesNotMatch(html, /data-soon="Mesajlar"/, 'Direct messages must not remain a placeholder.');
assert.match(html, /servers:\s*'Sunucular'/, 'Server page must be registered.');
assert.match(html, /id="page-servers"/, 'Server directory and chat UI must exist.');
assert.match(html, /async function createAicServer\(/, 'Beta users must be able to create servers.');
assert.match(html, /async function createAicServerChannel\(/, 'Server managers must be able to create channels.');
assert.match(html, /async function sendAicServerMessage\(/, 'Server members must be able to send channel messages.');
assert.doesNotMatch(html, /data-soon="Sunucular"/, 'Servers must not remain a placeholder.');
assert.match(html, /\.insert\(\{id: user\.id, username: uname, display_name: uname, visibility: 'public'\}\)/, 'New profiles must start with user-controlled public visibility.');
assert.doesNotMatch(html, /if\s*\(isAicOwner\s*&&\s*data\.visibility\s*!==\s*'private'\)/, 'Founder profile visibility must not be silently forced to private.');
assert.match(html, /id="pAvatarFile"/, 'Profile photo upload input must exist.');
assert.match(html, /async function uploadProfileAvatar\(/, 'Profile photos must use the private storage upload flow.');
assert.match(html, /aic-avatars/, 'Profile photos must use the private AIC avatar bucket.');
assert.match(html, /createSignedUrl\(avatarPath, 3600\)/, 'Profile photos must be read using time-limited signed URLs.');
assert.match(html, /id="guardianStatus"/, 'Owner-only System Guardian dashboard must exist.');
assert.match(html, /async function runGuardianScan\(/, 'The owner must be able to start a manual Guardian scan.');
assert.match(html, /async function loadGuardianReports\(/, 'The owner must be able to review Guardian reports.');
assert.match(html, /review_proposal/, 'Guardian review decisions must be recorded by the server.');
assert.match(html, /Gerçek düzeltmeler ayrıca hazırlanır ve uygulanmadan önce açık onay gerektirir/, 'Guardian approvals must not silently apply production changes.');

assert.match(html, /id="aiModelSelect"/, 'AI workspace must expose model selection.');
assert.match(html, /id="aiChatTranscript"/, 'AI workspace must render a chat transcript.');
assert.match(html, /async function loadAiModels\(/, 'AI workspace must load provider models.');
assert.match(html, /async function sendAiMessage\(/, 'AI workspace must send chat requests.');
assert.match(html, /20 istek/, 'AI workspace must disclose the hourly beta limit.');

const guardian = readFileSync('supabase/functions/system-guardian/index.ts', 'utf8');
for (const table of ['post_comments', 'post_likes', 'aic_follows', 'aic_notifications']) {
  assert.match(guardian, new RegExp('"'+table+'"'), 'System Guardian must monitor '+table+'.');
}
assert.match(guardian, /community-media/, 'System Guardian must verify the community media bucket.');

assert.match(guardian, /aic_guardian_rls_status/, 'System Guardian must verify database RLS posture.');
assert.match(guardian, /checked_rls_tables/, 'Guardian reports must include the number of RLS-checked tables.');

assert.match(guardian, /resolved_proposal_count/, 'Guardian reports must count automatically resolved stale proposals.');
assert.match(guardian, /resolved_at/, 'Guardian report API must return proposal resolution timestamps.');
assert.match(html, /Supabase pg_cron/, 'Owner dashboard must identify the canonical Guardian scheduler.');
const guardianWorkflow = readFileSync('.github/workflows/aic-guardian-hourly.yml', 'utf8');
assert.match(guardianWorkflow, /workflow_dispatch:/, 'GitHub fallback must remain manually invokable.');
assert.doesNotMatch(guardianWorkflow, /schedule:/, 'GitHub fallback must not duplicate Supabase hourly scans.');

assert.match(html, /resolved:'ÇÖZÜLDÜ'/, 'Guardian resolved proposals must be displayed in Turkish.');
assert.match(guardian, /status: "resolved"/, 'Guardian must close stale proposals only after a clean scan.');
const guardianResolutionMigration = readFileSync('supabase/migrations/20261222225254_guardian_auto_resolve_stale_proposals.sql', 'utf8');
assert.match(guardianResolutionMigration, /'resolved'/, 'Guardian proposal schema must support resolved status.');
assert.match(guardianResolutionMigration, /resolved_at/, 'Guardian resolved proposals must retain their resolution timestamp.');



const gateway = readFileSync('supabase/functions/ai-gateway/index.ts', 'utf8');
assert.match(gateway, /headers\["x-goog-api-key"\]\s*=\s*key/, 'Gemini API keys must be sent in the authentication header.');
assert.doesNotMatch(gateway, /generativelanguage\.googleapis\.com\/v1beta\/models[^"'\n]*[?&]key=/, 'Gemini API keys must never be placed in request URLs.');

const socialMigration = readFileSync('supabase/migrations/20261222223811_community_social_features_v1.sql', 'utf8');
assert.match(html, /id="postMediaInput"/, 'Community composer must accept image/video attachments.');
assert.match(html, /async function togglePostLike\(/, 'Community posts must support likes.');
assert.match(html, /async function sendPostComment\(/, 'Community posts must support comments.');
assert.match(html, /async function toggleFollow\(/, 'Community profiles must support follow/unfollow.');
assert.match(html, /async function loadNotifications\(/, 'Community must expose user activity notifications.');
assert.match(html, /createSignedUrl\(p\.media_path,1800\)/, 'Private community media must use signed URLs.');
assert.match(socialMigration, /alter table public\.post_comments enable row level security/, 'Comment data must have RLS enabled.');
assert.match(socialMigration, /alter table public\.post_likes enable row level security/, 'Like data must have RLS enabled.');
assert.match(socialMigration, /alter table public\.aic_follows enable row level security/, 'Follow data must have RLS enabled.');
assert.match(socialMigration, /alter table public\.aic_notifications enable row level security/, 'Notification data must have RLS enabled.');
assert.match(socialMigration, /community-media/, 'Community media must use a dedicated private bucket.');

const hardeningMigration = readFileSync('supabase/migrations/20261222224405_community_media_and_social_index_hardening.sql', 'utf8');
assert.match(hardeningMigration, /posts_media_metadata_pair_check/, 'Post media path and media type must be stored together.');
assert.match(hardeningMigration, /aic_notifications_actor_idx/, 'Notification actor foreign keys must be indexed.');
assert.match(hardeningMigration, /aic_notifications_comment_idx/, 'Notification comment foreign keys must be indexed.');
assert.match(hardeningMigration, /aic_notifications_post_idx/, 'Notification post foreign keys must be indexed.');
assert.match(hardeningMigration, /posts_media_path_idx/, 'Private media policy lookups must have a media path index.');
for (const table of ['aic_ai_usage_events', 'aic_user_provider_connections', 'aic_owner_identity']) {
  assert.match(guardian, new RegExp('"'+table+'"'), 'System Guardian must monitor '+table+'.');
}
assert.match(guardian, /appHtml\.includes\("<title>AI Central"/, 'Guardian must accept the current app title and its descriptive suffix.');



assert.match(html, /document\.addEventListener\('DOMContentLoaded',init,\{once:true\}\)/, 'AIC controls must initialize after the orb markup is parsed.');
assert.match(html, /function setupAicOrb\(\)/, 'AIC companion launcher must have an initialized interaction controller.');
assert.match(html, /function renderAicOrbMenu\(\)/, 'AIC companion menu must render its configured quick actions.');
assert.match(html, /data-aic-orb-action/, 'AIC quick actions must be wired through accessible menu buttons.');
assert.match(html, /function saveAicOrbPosition\(wrap\)/, 'AIC companion position must be saved on drag.');
assert.match(html, /function loadAicOrbPosition\(wrap\)/, 'AIC companion position must be restored on later visits.');
assert.match(html, /btnSaveAicOrbSettings/, 'Users must be able to save custom AIC quick-action order.');
assert.match(html, /aicOrbAction4/, 'AIC quick actions must support four configurable slots.');
assert.match(html, /Escape/, 'AIC companion menu must close using the Escape key.');
assert.match(html, /body\.beta-locked #aicOrbWrap/, 'AIC companion must remain hidden before beta access is granted.');

console.log('AIC checks passed: inline JavaScript syntax, beta safeguards, social features, AI provider wiring, safe links, subscription catalog, and Plus gift controls.');

const subscriptionMigration = readFileSync('supabase/migrations/20261224170000_aic_subscription_plan_catalog_and_gifts.sql', 'utf8');
assert.match(html, /id="page-pricing"/, 'AIC must expose a subscription plan page.');
assert.match(html, /async function loadPlanCatalog\(/, 'Plan catalog must load from Supabase.');
assert.match(html, /sales_enabled/, 'Plan catalog must carry an explicit sales gate.');
assert.match(html, /satın alma kapalı/i, 'Checkout must remain disabled during closed beta.');
assert.match(html, /grant_plus_gift/, 'Owner beta admin must support granting the post-beta Plus gift.');
assert.match(html, /revoke_plus_gift/, 'Owner beta admin must support revoking the Plus gift.');
assert.match(subscriptionMigration, /sales_enabled boolean not null default false/, 'Paid plan sales must default to disabled.');
assert.match(subscriptionMigration, /monthly_price_try numeric/, 'Plan pricing must be configurable in TRY.');
assert.match(subscriptionMigration, /'plus'/, 'The middle Plus plan must be entitlement-ready.');
const betaAdmin = readFileSync('supabase/functions/beta-admin/index.ts', 'utf8');
assert.match(betaAdmin, /grant_plus_gift/, 'Server must grant Plus gifts through owner-only beta admin.');
assert.match(betaAdmin, /AI Central closed beta tester Plus plan gift/, 'Plus gifts must have an auditable reason.');
assert.match(betaAdmin, /revoke_plus_gift/, 'Server must revoke the Plus gift through owner-only beta admin.');

assert.match(html, /id="adminPlanCatalog"/, 'Founder panel must expose plan management.');
assert.match(html, /update_plan_config/, 'Founder plan editor must save through owner-only server action.');
assert.match(html, /btnSaveCurrentAccount/, 'Account manager must allow saving the current account.');
assert.match(html, /btnSwitchAccount/, 'Account manager must allow switching between saved accounts.');
assert.match(html, /Ronin · Seri yayın hesabı/, 'Creator publishing account must be labeled in the account switcher.');
assert.match(betaAdmin, /update_plan_config/, 'Owner-only server must support plan configuration.');
assert.match(betaAdmin, /sales_enabled = false/, 'Plan edits must never silently enable checkout.');
assert.match(betaAdmin, /invalid_monthly_price/, 'Plan prices must be validated server-side.');


assert.match(html, /reels:\s*'Kısa videolar'/, 'Short-video feed must be registered in the page router.');
assert.match(html, /id="page-reels"/, 'A dedicated short-video page must exist.');
assert.match(html, /async function loadShortVideoFeed\(/, 'Short-video feed must load its own video posts.');
assert.match(html, /\.eq\('media_type','video'\)/, 'Short-video feed must query only video posts.');
assert.match(html, /id="btnReloadShortVideos"/, 'Short-video feed must be refreshable.');
assert.match(html, /data-repost=/, 'Video feed must preserve repost interactions.');
assert.match(html, /aic_friendship_streaks/, 'Friend list must read the mutual friendship streak.');
assert.match(html, /gün seri \(rekor/, 'Friend list must display the current and longest streak.');


const automationWorker = readFileSync('supabase/functions/aic-automation-worker/index.ts', 'utf8');
assert.match(automationWorker, /select\("id,user_id,name,description,steps,schedule_minutes,model_provider,model_id,next_run_at"\)/, 'Scheduled worker must read the due timestamp for compare-and-swap claims.');
assert.match(automationWorker, /eq\("next_run_at",job\.next_run_at\)/, 'Scheduled worker must claim only the exact due schedule row it read.');
assert.match(automationWorker, /eq\("next_run_at",leaseUntil\)/, 'Scheduled worker must only finalize the lease it successfully claimed.');
assert.match(automationWorker, /already_claimed/, 'Concurrent duplicate workers must skip jobs claimed by another invocation.');

const serverAttachmentMigration = readFileSync('supabase/migrations/20261230120000_aic_server_message_attachments.sql', 'utf8');
assert.match(html, /id="serverMessageFile"/, 'Server chat must expose a file attachment input.');
assert.match(html, /async function sendAicServerFile\(/, 'Server chat must upload private file attachments.');
assert.match(html, /aic-server-files/, 'Server chat files must use a dedicated private storage bucket.');
assert.match(html, /create_aic_server_attachment_message/, 'Server attachments must create a message and metadata through the guarded RPC.');
assert.match(html, /aic_server_message_attachments/, 'Server chat must load message attachment metadata.');
assert.match(serverAttachmentMigration, /alter table public\.aic_server_message_attachments enable row level security/, 'Server attachment metadata must have RLS enabled.');
assert.match(serverAttachmentMigration, /Server members can read private files/, 'Only server members may read private server files.');
assert.match(serverAttachmentMigration, /Members can attach files to their own messages/, 'Only members may attach files to their own server messages.');
assert.match(serverAttachmentMigration, /p_size_bytes not between 1 and 8388608/, 'Server attachment size must be validated by the database.');

assert.match(serverAttachmentMigration, /aic_server_message_attachments\.channel_id/, 'Attachment RLS must bind message metadata to its explicit channel.');
assert.match(serverAttachmentMigration, /not c\.read_only or \(select private\.is_aic_server_manager/, 'Read-only announcement channels must reject member file uploads.');

assert.match(guardian, /"aic_server_message_attachments"/, 'System Guardian must monitor the server attachment metadata table.');
assert.match(guardian, /getBucket\("aic-server-files"\)/, 'System Guardian must verify that server attachment storage remains private.');

assert.match(html, /id="btnMarkGuardianAlertsRead"/, 'Owner Guardian panel must allow marking alerts as read.');
assert.match(html, /async function markGuardianAlertsRead\(/, 'Owner must be able to mark Guardian alerts as read.');
assert.match(guardian, /action === "mark_alerts_read"/, 'System Guardian must expose the owner-authenticated mark-read action.');
assert.match(guardian, /\.eq\("owner_id", ownerUserId\)\.is\("read_at", null\)/, 'Guardian mark-read must be scoped to the verified owner and unread alerts.');
