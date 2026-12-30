# AIC Social, Creator & Discovery Platform

Status: product specification with a substantial social foundation now deployed (2026-12-30). Live: creator profiles, follows, posts with private media, likes/comments/reposts, notifications, private one-to-one DMs and attachments, public beta servers/channels, server chat, short-video feed, projects, and friendship streaks. Remaining items below are a mix of future product scope and runtime verification; they must not be described as already complete.

## Product direction

AI Central is a combined AI workspace and creator community. It should feel like a useful home for making, sharing, discovering and collaborating—not a time-on-app feed. Existing account, profile, community and appearance behavior must be preserved.

The product is organized into distinct destinations so people can intentionally browse one kind of work at a time:

1. **Social Home** — followed creators, community updates, selected recommendations and topic discovery.
2. **Messages** — private one-to-one DMs, group DMs, and Discord-like servers with text channels, roles and invitations.
3. **Images & Manga** — still images, illustrations, character sheets, comics, manga pages and page-by-page series.
4. **Animation & Anime** — short animations, motion tests, trailers, episodes and AI-assisted anime/short-film projects.
5. **Games** — playable browser demos, tiny prototypes, interactive fiction and game-development logs.
6. **AI Projects** — websites, apps, coding experiments, agents, workflows, 3D scenes, simulations, education tools, audio/visual experiments and other AI-assisted builds.
7. **Projects** — private project workspaces with files, versions, collaborators and optional public showcase pages.
8. **AI Workspace** — connected model accounts, multi-model comparison and scoped agent collaboration.
9. **Automation Studio** — reusable workflows with explicit approval checkpoints.
10. **Model Center** — model/provider catalogue, capability metadata and connection status.
11. **Privacy Center** — data access, sharing permissions, external-provider disclosure, export and deletion.
12. **System Guardian** — health checks, anomaly reports and proposed fixes requiring owner approval.

The Images, Animation, Games and AI Projects areas are separate navigation destinations and have their own filters, cards and content detail pages. A creator may cross-post a project into more than one category only by selecting those destinations.

## Social experience

### Creator profiles and discovery
- Follow/unfollow creators; followers/following lists.
- Creator profile with bio, pinned work, selected galleries, projects and links.
- Home feed tabs: Following, Discover, and topic/category feeds.
- Search creators, tags, titles and projects.
- Likes/reactions, comments, replies, saves/collections, repost/share and notifications.
- Short vertical video/animation preview format, with accessible captions and playback controls.
- Optional temporary story-like updates only if moderation, expiry and privacy controls are implemented.
- User controls for recommendations, muted topics and blocked accounts.
- Clear content labels: AI-generated, AI-assisted, human-made, and unknown/not disclosed. Never infer AI use when the creator has not disclosed it.

### Messaging
- One-to-one direct messages and group conversations.
- Server-like communities with invite links, text channels, roles and channel permissions.
- Message replies, reactions, edits, deletion, pinning, search, unread state and notifications.
- Attachments and image/video previews with per-conversation permissions.
- Stickers: select built-in packs, create a sticker from a user-owned image or an AI-generated image, preview before sending.
- Per-chat themes: wallpaper, bubble style, accent and text size; local preference by default.
- Music sharing: share a track link/card from a supported provider; playback is handled by that provider's authorized embed/player. Do not upload or rebroadcast copyrighted music without rights. Show when playback requires the provider's app/account.
- Optional voice notes and calls are later-phase features, not assumed in the first release.

### Safety and moderation
- Report, block, mute, restrict and leave controls.
- Server owner/moderator roles, permission matrix, audit history for moderation actions.
- Rate limits and spam controls; safe link previews and attachment limits.
- Community guidelines and a transparent appeal path.
- Age-appropriate defaults and privacy-first discoverability.
- Do not expose a user's email, private projects, DM content or account identifiers on public profiles.

## Creator content and project categories

Every published item has a typed record and category-specific metadata. Reuse one content system where possible, but provide separate browsing pages and filters.

### Images & Manga
- Image posts, multi-image carousels, manga/comic pages, character sheets and collections.
- Series/volume/chapter/page ordering.
- Image alt text, creator credits, tool/model disclosure, content warnings and licensing declaration.
- No scraping or reposting other creators' art without permission.

### Animation & Anime
- Short loops, animated clips, trailers and episodic series.
- Episode order, season/series pages, subtitles/captions, thumbnails and creator credits.
- Use a video pipeline/storage policy with file size, format and playback constraints; do not imply video generation is built into AIC unless a connected provider actually supports it.

### Games
- Browser-playable demos embedded in a sandboxed iframe or isolated origin.
- Strict Content Security Policy, sandbox permissions and no access to AIC cookies, tokens, storage or parent window.
- Allowlisted resource origins, upload scanning, size/time limits and a manual review path before public listing.
- Demo length/feature limits are creator-defined; label as prototype/demo/full game accurately.
- Show controls, supported devices, creator, source/demo link, known limitations and AI/tool credits.
- Never execute uploaded game code in the authenticated AIC origin.

### AI Projects
Research of current showcases shows useful project types beyond images and chat:
- Browser games and interactive worlds.
- 3D scenes, WebGL/WebGPU experiments and simulations.
- Websites, app prototypes and UI experiments.
- Creative coding, generative art, shaders, visual effects and data visualizations.
- AI agents, multi-agent workflows and automation tools.
- Audio-reactive visuals, music/video experiments and short films.
- Educational toys, emulators and interactive explainers.
- Open-source code, reusable assets and tutorials.

Each project card should show: project type, creator, short description, preview/demo, source link (if shared), AI tools/models (only when disclosed), platform requirements, license/permissions and last updated date. Discovery filters include category, playable in browser, mobile-friendly, source available, tool/model, open source and newest/popular. Popularity must not be the only ranking signal.

## AI account connections and subscriptions

- Create an **AI Connections** area under AI Workspace.
- Use official provider OAuth or documented authorization flows only where the provider supports third-party use.
- Never ask for or store provider passwords, browser cookies, session tokens copied by the user, or private ChatGPT/Claude web-session data.
- Store supported credentials only in server-side secret storage; never in frontend code, localStorage, public database columns or Git history.
- Show provider, account/connection type, scopes, status, supported models and whether usage is billed to an API key or covered by a provider plan.
- Do not claim that a consumer subscription (for example ChatGPT Pro) includes API usage. A consumer plan can be used inside AIC only if the provider explicitly offers an authorized integration path for that use.
- Never silently route a request to a different paid provider/model. Show the provider/model and any cost/limit before execution; ask before paid usage.
- Users can disconnect and revoke access. Explain that data already sent to an external provider is subject to that provider's policies.

## Privacy and permissions

- Private by default: DMs, projects, files, prompts, model history and account details.
- Share only the selected item and selected fields with a named person, group, AI agent or external provider.
- Permission scopes: view, comment, edit, download, execute and publish; default to the minimum needed.
- Before external AI processing or publishing, show the exact data/attachments, recipient/provider, purpose and relevant retention caveat; require confirmation.
- Agents receive task-scoped context only, never blanket access to the user's history.
- Revocation prevents future access but cannot guarantee deletion of copies already downloaded or processed by third parties.
- RLS must enforce workspace/project/conversation membership server-side. UI hiding is not access control.
- Do not log raw prompts, private messages, passwords, tokens or file contents in analytics/audit logs.

## Architecture and implementation requirements

- Keep the existing single-page app and its working account/profile/community/theme behavior intact during migration.
- Introduce modules incrementally; avoid a full rewrite before parity tests exist.
- Use Supabase Auth for identity; Postgres tables with RLS for memberships, conversations, messages, posts, projects and permissions; Storage with private buckets and signed URLs for private files.
- Use Supabase Realtime only for authorized conversation/channel subscriptions; verify membership server-side and unsubscribe on navigation/sign-out.
- All public content must be explicitly published; all private content remains private.
- Use server-side functions for provider calls, model sync, media processing and privileged operations.
- Keep provider secrets out of client code. No production database migration or deployment without explicit owner approval.
- Add automated tests for RLS isolation, cross-user IDOR, DM membership, group/server roles, attachment privacy, publish preview, external-provider consent, disconnect/revocation and sandboxed game isolation.

## Release stages

### Stage 1 — Working social foundation

**Deployed foundation (2026-12-30):**
- Account/profile management, profile visibility, and private avatar storage.
- Community posts with private image/video media, likes, comments, follows, reposts and notifications.
- Dedicated short-video feed over video posts.
- Private one-to-one direct messages, friendship lifecycle, DM attachments and mutual friendship streaks.
- Public beta servers, memberships, text channels, read-only announcement channels, and server chat.
- Private server-channel file attachments (8 MB; allowed image/PDF/plain-text types), deployed with member-scoped RLS and private Storage.
- Project listings, beta feedback and owner-only admin foundations.
- Mobile themes and the AIC companion orb.

**Still to build or verify:**
- Two-account authorization tests across DMs, profiles, server membership, media and attachments.
- Group DMs, invitations/deeper role permissions and richer moderation controls.
- Saved collections, richer creator discovery/search and creator analytics.
- Stickers, per-chat themes and provider-authorized music link cards/embeds.
- Temporary story-like updates only after moderation, expiry and privacy controls are ready.
- Preserve and test login, profile, current posts and theme settings.
- Add follows, typed content records, creator profiles, likes/comments/saves and separate Images, Animation, Games and AI Projects feeds.
- Add one-to-one and group DMs with text, reactions and attachments.
- Add server/channel membership and role permissions.
- Add privacy defaults, block/report and basic moderation.

### Stage 2 — Creator tools
- Sticker picker and user-owned sticker creation.
- Chat themes and bubble customization.
- Authorized music link cards/player embeds.
- Manga/episode series management, media processing and creator analytics.
- Sandboxed browser game demos.

### Stage 3 — AI ecosystem
- Official provider connections where available.
- Model catalogue, multi-model workspace and scoped agent collaboration.
- Project workspaces, automation builder and approval flows.
- System Guardian checks and owner-approved fix proposals.

## Research references

These public showcases demonstrate the breadth of AI-assisted work that can be curated:
- Clipcade — browser games, interactive worlds and source-linked experiments: https://clipcade.com/
- BLUME CAFE — creative coding, animation, games, generative art and project discovery: https://www.blume.cafe/
- Three.js AI examples — 3D websites, games, worlds, shaders and simulations: https://threejsai.com/vibe-coding-examples/
- AI-Made Arcade — AI-assisted browser games and demos: https://www.aimadearcade.com/
- Scenario Explorations — interactive AI experiences, games, 3D worlds and short films: https://www.scenario.com/blog/scenario-explorations
- Funcade — open-source AI game gallery and playable demos: https://funcade.ai/en/
- Awesome Opus Animation — animation, interactive scenes and playable projects with creator/source references: https://github.com/krillinai/awesome-opus-animation

These are research references and potential inspiration, not automatic content feeds. AIC should link to creators and respect each source's terms and licenses rather than scrape/rehost their work.
