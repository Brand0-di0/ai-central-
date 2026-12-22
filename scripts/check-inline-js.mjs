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
assert.match(html, /id="page-workspace"/, 'AI workspace shell must exist.');
assert.match(html, /id="page-beta-admin"/, 'Owner-only beta admin page must exist.');
assert.match(html, /id="page-feedback"/, 'Beta feedback page must exist.');
assert.match(html, /async function sendBetaFeedback\(/, 'Beta users must be able to submit feedback.');
assert.match(html, /if \(isAicOwner\) \{\s*betaAccess = true;/, 'The server-verified root owner must bypass tester expiry.');
assert.match(html, /AI-C Sahibi/, 'The owner role must be clearly identified in the account UI.');
assert.match(html, /async function checkAicOwner\(/, 'Admin UI must verify owner status through the server function.');
assert.match(html, /isAicOwner = false/, 'Owner UI privilege must be cleared when signed out.');
assert.doesNotMatch(html, /page-soon|showSoon|data-soon/, 'Unwired placeholder pages must not remain in the application.');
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
assert.match(html, /async function editAicServerChannel\(/, 'Server managers must be able to edit channel names and topics.');
assert.match(html, /async function deleteAicServerChannel\(/, 'Server managers must be able to remove channels after confirmation.');
assert.match(html, /async function editAicServerDetails\(/, 'Server owners must be able to edit server details.');
assert.match(html, /geri alınamaz/, 'Channel deletion must disclose its destructive effect before confirmation.');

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
assert.match(html, /20 model çağrısı/, 'AI workspace must disclose the hourly beta limit.');
assert.match(html, /id="page-design"/, 'Design Studio page must exist.');
assert.match(html, /id="page-data"/, 'Personal data page must exist.');
assert.match(html, /async function fetchAllRows\(/, 'Personal data export must paginate through accessible records.');
assert.match(html, /version:2/, 'Personal data export must use the expanded versioned backup format.');
for (const table of ['aic_ai_conversations','aic_ai_messages','aic_server_members','aic_server_channels','aic_server_messages','aic_creator_archive','aic_direct_message_attachments']) {
  assert.match(html, new RegExp(table), 'Personal data backup must include ' + table + '.');
}
assert.match(html, /id="dataImportFile"/, 'Personal data page must expose a JSON backup import input.');
assert.match(html, /async function importUserData\(/, 'Personal data page must restore local preferences from a valid backup.');
assert.match(html, /backup\.account\.id!==session\.user\.id/, 'Backup import must reject files belonging to another account.');
assert.match(html, /allowedTools=new Set\(STUDIO_TOOLS\.map/, 'Backup import must allow-list restored studio tool identifiers.');
assert.match(html, /Diğer sosyal kayıtlar ve dosya içerikleri bu işlemde geri yüklenmez/, 'Backup import must disclose which cloud records and file bytes are not restored.');
assert.match(html, /visibility','public|eq\('visibility','public'\)/, 'Friend search must explicitly limit results to public profiles.');
assert.match(html, /aiModelRequestId/, 'Provider model requests must ignore stale responses.');
assert.match(html, /button.disabled=true;\$\('btnAiNewChat'\)\.disabled=true/, 'AI send must prevent duplicate submissions and chat switching.');
assert.match(html, /activeServerChannelId!==channelId/, 'Server chat must ignore stale channel responses.');
assert.match(html, /activeDmId!==conversationId/, 'Direct chat must ignore stale conversation responses.');
assert.match(html, /AIC sohbet başlıklarını ve mesaj geçmişini hesabına bağlı/, 'Privacy copy must disclose persistent AI chat storage.');
assert.match(html, /notifications:\s*'Bildirimler'/, 'Notification inbox must be registered as a page.');
assert.match(html, /id="page-notifications"/, 'Notification inbox page must exist.');
assert.match(html, /async function loadNotifications\(/, 'Users must be able to load their own notifications.');
assert.match(html, /async function setupNotificationsRealtime\(/, 'Notification inbox must subscribe to realtime inserts.');
assert.match(html, /table: 'aic_notifications'/, 'Notification realtime must listen only to the notification table.');
assert.match(html, /filter: 'recipient_id=eq.' \+ userId/, 'Notification realtime must be scoped to the signed-in recipient.');
assert.match(html, /notificationsRealtimeUserId/, 'Notification realtime subscriptions must be tracked and cleaned up.');
assert.match(html, /async function markAllNotificationsRead\(/, 'Users must be able to mark all their own notifications read.');
assert.match(html, /id="notificationBadge"/, 'Unread notification count must be visible in navigation.');

const notificationMigration = readFileSync('supabase/migrations/20261218000100_aic_in_app_notifications.sql', 'utf8');
assert.match(notificationMigration, /alter table public\.aic_notifications enable row level security/i, 'Notification storage must enforce RLS.');
assert.match(notificationMigration, /recipient_id = \(select auth\.uid\(\)\)/, 'Notification reads and updates must be scoped to the signed-in recipient.');
assert.match(notificationMigration, /grant update\(read_at\)/i, 'Clients may only update the read timestamp.');
assert.match(notificationMigration, /notify_aic_friendship_event/, 'Friendship events must create notifications.');
assert.match(notificationMigration, /notify_aic_direct_message/, 'Direct messages must create notifications.');
assert.match(notificationMigration, /notify_aic_server_message/, 'Server messages must create notifications.');
assert.match(notificationMigration, /revoke all on public\.aic_notifications from anon/i, 'Anonymous users must not access notification records.');


assert.match(html, /async function submitContentReport\(/, 'Users must be able to report community and project content.');
assert.match(html, /data-report-type="post"/, 'Community posts must expose report actions for other users.');
assert.match(html, /data-report-type="project"/, 'Project listings must expose report actions for other users.');
assert.match(html, /async function loadModerationReports\(/, 'The owner must be able to load the moderation inbox.');
assert.match(html, /async function reviewModerationReport\(/, 'The owner must be able to review or dismiss a content report.');
assert.match(html, /id="moderationReportList"/, 'The owner moderation inbox must have a visible target.');
assert.match(html, /id="page-files"/, 'The private file vault page must exist.');
assert.match(html, /async function uploadVaultFiles\(/, 'Users must be able to upload private files.');
assert.match(html, /async function downloadVaultFile\(/, 'Users must be able to download private files.');
assert.match(html, /async function deleteVaultFile\(/, 'Users must be able to delete their private files.');
assert.match(html, /id="page-manga"/, 'The Manga Studio page must exist.');
assert.match(html, /async function createMangaProject\(/, 'Users must be able to create manga projects.');
assert.match(html, /async function saveMangaPage\(/, 'Users must be able to persist manga page scripts and panels.');
assert.match(html, /async function exportMangaProject\(/, 'Users must be able to export a manga project.');
const mangaStorageMigration = readFileSync('supabase/migrations/20261218000300_aic_manga_and_private_file_vault.sql', 'utf8');
assert.match(mangaStorageMigration, /create table if not exists public\.aic_manga_projects/i, 'Manga projects must be stored in the database.');
assert.match(mangaStorageMigration, /create table if not exists public\.aic_manga_pages/i, 'Manga page scripts and panels must be stored in the database.');
assert.match(mangaStorageMigration, /bucket_id='aic-user-files'/i, 'Private file storage policies must be bucket-scoped.');
assert.match(mangaStorageMigration, /\(storage\.foldername\(name\)\)\[1\]=\(select auth\.uid\(\)\)::text/i, 'Private file access must be restricted to the owner storage folder.');
assert.match(html, /id="page-workflows"/, 'The workflow marketplace page must exist.');
assert.match(html, /async function publishWorkflow\(/, 'Users must be able to publish declarative workflows.');
assert.match(html, /async function installWorkflow\(/, 'Users must be able to install workflows.');
assert.match(html, /async function uninstallWorkflow\(/, 'Users must be able to uninstall workflows.');
assert.match(html, /function useWorkflow\(/, 'Installed workflow prompts must be usable in AI Workspace.');
const workflowMigration = readFileSync('supabase/migrations/20261218000400_aic_workflow_marketplace.sql', 'utf8');
assert.match(workflowMigration, /create table if not exists public\.aic_workflows/i, 'Workflow catalog must be persisted.');
assert.match(workflowMigration, /create table if not exists public\.aic_workflow_installs/i, 'Workflow installs must be persisted per user.');
assert.match(workflowMigration, /owner_id=\(select auth\.uid\(\)\)/i, 'Only workflow owners may publish or edit their own workflows.');
assert.match(workflowMigration, /user_id=\(select auth\.uid\(\)\)/i, 'Workflow installs must be private to the installing user.');
assert.match(workflowMigration, /grant update\(enabled,user_config\) on public\.aic_workflow_installs to authenticated/i, 'Users may update only their own workflow install settings, not reassign install ownership or workflow IDs.');
assert.match(workflowMigration, /users remove own workflow installs/i, 'Users must be able to remove an install even after its workflow is archived.');
assert.match(html, /manga_projects:mangaProjects,manga_pages:mangaPages/, 'Account backups must include Manga Studio records.');
assert.match(html, /workflows,workflow_installs:workflowInstalls/, 'Account backups must include owned workflows and installs.');
assert.match(html, /upsert\(mangaProjects,\{onConflict:'id'\}\)/, 'Manga project restore must merge same-account records.');
assert.match(html, /upsert\(mangaPages,\{onConflict:'project_id,page_number'\}\)/, 'Manga page restore must merge same-account records.');
assert.match(html, /mangaProjects\.some\(x=>x\.owner_id!==session\.user\.id\)/, 'Manga restore must reject records owned by another account.');
assert.match(html, /workflowInstalls\.some\(x=>x\.user_id!==session\.user\.id\)/, 'Workflow restore must reject installs owned by another account.');
const guardianSource = readFileSync('supabase/functions/system-guardian/index.ts', 'utf8');
for (const table of ['aic_notifications','aic_content_reports','aic_moderation_audit','aic_manga_projects','aic_manga_pages','aic_workflows','aic_workflow_installs']) {
  assert.match(guardianSource, new RegExp('"' + table + '"'), 'System Guardian must check ' + table + '.');
}
assert.match(guardianSource, /getBucket\("aic-user-files"\)/, 'System Guardian must check the private user file bucket.');
const moderationMigration = readFileSync('supabase/migrations/20261218000200_aic_reporting_moderation.sql', 'utf8');
assert.match(moderationMigration, /create or replace function public\.aic_review_content_report/i, 'Moderation status changes and audit writes must use one atomic database function.');
assert.match(moderationMigration, /revoke all on function public\.aic_review_content_report[\s\S]*?from public, anon, authenticated/i, 'Only trusted server code may call the moderation review function.');
assert.match(moderationMigration, /grant execute on function public\.aic_review_content_report[\s\S]*?to service_role/i, 'Moderation review RPC must be service-role only.');
const betaAdminSource = readFileSync('supabase/functions/beta-admin/index.ts', 'utf8');
assert.match(betaAdminSource, /admin\.rpc\("aic_review_content_report"/, 'Owner moderation actions must use the atomic review RPC.');

assert.match(moderationMigration, /create table if not exists public\.aic_content_reports/i, 'Users must have a content reporting record.');
assert.match(moderationMigration, /\(select auth\.uid\(\)\) = reporter_id/, 'Report creation and reads must be bound to the signed-in reporter.');
assert.match(moderationMigration, /unique \(reporter_id, target_type, target_id\)/i, 'Duplicate reports for the same target must be prevented.');
assert.match(moderationMigration, /create table if not exists public\.aic_moderation_audit/i, 'Moderation decisions must have an audit trail.');
assert.match(moderationMigration, /revoke all on public\.aic_moderation_audit from anon, authenticated/i, 'Moderation audit details must never be client-readable.');
assert.match(moderationMigration, /grant all on public\.aic_moderation_audit to service_role/i, 'Only the trusted server role may manage moderation audit records.');

console.log('AIC checks passed: inline JavaScript syntax, beta safeguards, community, messaging, server channels, AI providers, data backup coverage, notification RLS and event triggers, stale-request guards, and client-key safety.');assert.match(moderationMigration, /create table if not exists public\.aic_content_reports/i, 'Users must have a content reporting record.');
assert.match(moderationMigration, /\(select auth\.uid\(\)\) = reporter_id/, 'Report creation and reads must be bound to the signed-in reporter.');
assert.match(moderationMigration, /unique \(reporter_id, target_type, target_id\)/i, 'Duplicate reports for the same target must be prevented.');
assert.match(moderationMigration, /create table if not exists public\.aic_moderation_audit/i, 'Moderation decisions must have an audit trail.');
assert.match(moderationMigration, /revoke all on public\.aic_moderation_audit from anon, authenticated/i, 'Moderation audit details must never be client-readable.');
assert.match(moderationMigration, /grant all on public\.aic_moderation_audit to service_role/i, 'Only the trusted server role may manage moderation audit records.');

console.log('AIC checks passed: inline JavaScript syntax, beta safeguards, community, messaging, server channels, AI providers, data backup coverage, notification RLS and event triggers, stale-request guards, and client-key safety.');

assert.match(html, /id="serverMemberManager"/, 'Server owners must have a member-management panel.');
assert.match(html, /async function loadAicServerMembers\(/, 'Server owners must be able to view member roles.');
assert.match(html, /async function manageAicServerMember\(/, 'Server owners must be able to manage member roles.');
assert.match(html, /aic_manage_server_member/, 'Member-management actions must use the protected database RPC.');
const serverManagementMigration = readFileSync('supabase/migrations/20261218000500_aic_server_member_management.sql', 'utf8');
assert.match(serverManagementMigration, /v_owner <> v_actor/, 'Only the server owner may manage members.');
assert.match(serverManagementMigration, /p_action is null or p_action not in/i, 'Unknown or null member-management actions must be rejected.');
assert.match(serverManagementMigration, /v_current_role = 'owner'/, 'The server owner must never be removable or demotable.');
assert.match(serverManagementMigration, /revoke all on function public\.aic_manage_server_member/i, 'Anonymous execution of server member management must be revoked.');
assert.match(serverManagementMigration, /grant execute on function public\.aic_manage_server_member\\(uuid,uuid,text\\) to authenticated/i, 'Only authenticated users may invoke the guarded member-management RPC.');


assert.match(html, /async function editMangaProject\(/, 'Manga projects must be editable.');
assert.match(html, /async function deleteMangaProject\(/, 'Manga projects must be deletable.');
assert.match(html, /async function deleteMangaPage\(/, 'Manga pages must be individually deletable.');
