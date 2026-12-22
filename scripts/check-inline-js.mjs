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
assert.match(html, /createBetaAccount/, 'Beta users must be able to create accounts before owner approval.');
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

const gateway = readFileSync('supabase/functions/ai-gateway/index.ts', 'utf8');
assert.match(gateway, /headers\["x-goog-api-key"\]\s*=\s*key/, 'Gemini API keys must be sent in the authentication header.');
assert.doesNotMatch(gateway, /generativelanguage\.googleapis\.com\/v1beta\/models[^"'\n]*[?&]key=/, 'Gemini API keys must never be placed in request URLs.');

console.log('AIC checks passed: inline JavaScript syntax, beta safeguards, friend requests, direct messages, AI provider wiring, safe links, and client-key safety.');

// PR #4 integration foundation checks: repository-only migrations and owner moderation wiring.
for (const migration of [
  '20261218000100_aic_in_app_notifications.sql',
  '20261218000200_aic_reporting_moderation.sql',
  '20261218000300_aic_manga_and_private_file_vault.sql',
  '20261218000400_aic_workflow_marketplace.sql',
  '20261218000500_aic_server_member_management.sql'
]) {
  const sql = readFileSync('supabase/migrations/' + migration, 'utf8');
  assert.ok(sql.length > 500, migration + ' must contain the reviewed migration SQL.');
}
const betaAdmin = readFileSync('supabase/functions/beta-admin/index.ts', 'utf8');
assert.match(betaAdmin, /aic_owner_identity/, 'Owner verification must continue to use the locked database identity.');
assert.match(betaAdmin, /review_report/, 'Owner moderation review action must be present.');
assert.match(betaAdmin, /list_reports/, 'Owner moderation report listing must be present.');
assert.match(betaAdmin, /p_moderator_id:\s*ownerUserId/, 'Moderation RPC must record the verified owner as moderator.');
