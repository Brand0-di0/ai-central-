# AI Central — Beta Product Plan & Confirmed Decisions

**Status:** Product direction and requirements captured; implementation status must be verified feature by feature.  
**Purpose:** Build a genuinely usable, phone-first beta that demonstrates the future of AI Central without pretending the whole platform is finished.

## 1. Product direction

AI Central should feel like a working, evolving product—not a static landing page and not a falsely “finished” release. The beta should give invited testers real things to use, places to meet, and visible ways to influence the product. It is acceptable if the product is not liked by everyone or does not become commercially successful; the beta is intended to test demand before major spending or commitments.

The first beta priorities are:
1. Working AI tools / model connections.
2. A shared beta community where all beta testers can meet.
3. A clear preview of what AI Central may become, with honest labels for working, experimental, and planned features.

Do not claim planned integrations or features are already working.

## 2. Beta community

All beta users should initially belong to one shared community space rather than being split across many small communities. The exact beta cohort size is not fixed; **152 was an informal guess, not an agreed limit**.

The community should support:
- Conversation and peer-to-peer help.
- Sharing ideas, feedback, questions, and experiments.
- Founder/admin announcements.
- Channels/rooms similar in concept to Discord, for example: General Chat, Announcements, Suggestions, Bug Reports, AI & Tools, and Help.
- Clear moderation controls, reporting, and anti-spam protections.
- Mobile-friendly navigation and real-time updates where supported.

Channel names and the final room structure are not yet finalized.

## 3. AIC-created and managed server bots

AIC should help users discover and add useful bots to their own AI Central servers without making them search external bot directories manually.

Desired flow:
1. A server owner tells AIC what their server needs.
2. AIC researches or selects suitable bot capabilities and explains why they fit.
3. AIC presents the bot, permissions, data access, and risks.
4. The server owner chooses whether to add it.
5. AIC installs/configures it within the approved scope.
6. The owner can inspect, disable, remove, or revoke it.

The long-term goal is for these bots to be AI Central-native bots built and maintained by AIC, not merely third-party bots copied into a server. Bot creation and deployment must include testing, least-privilege permissions, logs, and rollback. AIC must not deploy a bot or expand its permissions without the relevant approval.

## 4. AIC identity and role

AIC is the personality, brain, and active intelligence of AI Central—not just a separate chatbot tab. It should be able to converse, reason, research, write and test code, use approved tools, help users, support the community, and help develop and protect AI Central.

AIC should be designed as a system that can use one or more underlying AI models and specialist agents. The product should not depend on pretending that a new foundation model has already been trained from scratch. The underlying model/provider and its actual capabilities must be disclosed accurately.

### AIC companion interface

- A small, persistent AIC presence (for example, a corner launcher or compact chat panel) should be available across the beta.
- Users can open it and give commands or ask questions without leaving their current page.
- AIC may offer timely help when it has a clear, relevant signal that the user is stuck or has asked for assistance; it must not constantly interrupt.
- Proactive assistance should be opt-in or configurable and should be based only on activity and context the user has knowingly made available inside AI Central.
- Do not covertly monitor users, capture unrelated screen activity, or infer sensitive personal details. Show what context AIC can access and provide an easy pause/disable control.
- AIC should explain when it is using an external model or tool and when it cannot complete a task.

## 5. AIC self-audit and system awareness

AIC should be able to inspect the parts of its own code, configuration, integrations, and operational telemetry that it is authorized to access. It should report:
- Bugs and reliability issues.
- Security risks and suspicious configuration.
- Performance problems.
- Missing or unavailable capabilities.
- Integration health and service outages.
- Suggested fixes, priorities, and test results.

AIC should be able to perform scheduled self-checks at a configured interval and report findings to the founder/admin. It may test proposed fixes in an isolated test environment. It must not silently alter its own safeguards, grant itself new permissions, or make critical production changes without the required approval.

## 6. Usage limits and service status

AIC should report usage and limits for itself and connected providers where the provider exposes reliable data through an authorized API or account connection.

It should show, where available:
- Current usage and remaining quota.
- Limit/reset time and the time zone.
- API credit or billing status.
- Provider availability, outages, and maintenance.
- Which connected model/tool is currently usable.

AIC must distinguish subscription entitlements from API billing. It must never invent a quota or reset time. If the provider does not expose the information, AIC should say that it cannot verify it and explain what is missing. Where possible, warn users before a known quota is exhausted.

## 7. Consent, permissions, and audit evidence

**Core rule: AIC must not act without the knowledge and authorization of the relevant user or founder.** This applies to founder-level operations and user-level operations. No hidden account connections, purchases, payments, data sharing, deployments, permission changes, or critical production edits.

To avoid asking repeatedly for the same low-risk action, support explicit, scoped, revocable standing permissions:
- Record the exact permission statement, account/user, timestamp, scope, expiry or review rule, and revocation status.
- Show the user what the permission allows.
- Reuse it only for actions inside that exact scope.
- Stop using it immediately when revoked.
- Ask again for out-of-scope, higher-risk, financial, destructive, security-sensitive, or critical production actions.
- Never treat a vague “yes” as blanket permission for unrelated future actions.
- Preserve tamper-evident audit records, while protecting personal data and allowing lawful retention/deletion policies.

AIC cannot grant itself permissions or broaden a permission by interpretation.

## 8. Safety and trust principles

- Be transparent about what is working, experimental, unavailable, or planned.
- Never claim an action succeeded unless the underlying service confirms it.
- Do not secretly connect accounts or use credentials.
- Do not make purchases or trigger payments without explicit per-transaction approval.
- Do not silently change production code, security policy, or user data.
- Warn before risky links, files, agreements, integrations, or actions.
- Use least-privilege access, secure secret storage, logs, tests, and rollback.
- Respect the user's choice of AI providers; do not force a provider.
- Do not present an unofficial or unsupported subscription connection as if it were an official account integration.

## 9. Delivery order

The requested order is:

1. **Capture and preserve the product decisions** in this document and keep it updated.
2. **Inspect and improve the existing AI Central beta** rather than replacing its working design or features unnecessarily.
3. Make the beta genuinely usable: working AI connections, community, rooms, feedback, and mobile UX; clearly label incomplete parts.
4. Add the compact AIC companion interface with honest capability boundaries and explicit context/permission controls.
5. **Build AIC as the final major stage**: the underlying AI orchestration, tools, memory/context, usage/service awareness, self-audit, and specialist bot capabilities. AIC should be a real functioning AI system, not a decorative mock chat.

A beta release must be tested end-to-end before being described as working. Do not spend heavily on paid model access or premium integrations before validating user interest. Use official, supported connection methods; do not promise that a user's consumer subscription can be reused where the provider does not permit or support it.

## 10. Not yet finalized

- Exact beta cohort size.
- Final channel/room names and moderation policy details.
- Which providers will have official account-based integrations versus API-key integrations.
- Which bot types ship first.
- AIC's underlying model/provider mix and infrastructure budget.
- Proactive assistance defaults and notification frequency.

These are open decisions, not settled commitments.


## 11. AIC avatar, movable presence, and quick actions

AIC should have a recognizable on-screen presence, not only a large fixed chat panel. Users should be able to choose between:
- A compact, distinctive animated AIC symbol / orb.
- A small character-like physical avatar / mascot.

The final visual identity is not yet selected and should be designed as an original AI Central asset.

### Placement and interaction
- The AIC presence should be compact and unobtrusive while the user works.
- Users can drag it to a preferred position on the screen.
- Save the user's chosen position and restore it on later visits.
- Provide safe screen-edge handling so it remains reachable and does not cover important controls; allow the user to reposition it at any time.
- A single tap opens the AIC conversation panel.
- The panel can be closed using a clear close control or by tapping the avatar again where appropriate.
- Press-and-hold opens a customizable quick-action menu.
- AIC should not speak or interrupt constantly. Voice interaction begins when the user chooses it, except for separately configured and consented notifications.

### Customizable quick actions
Users should be able to assign, reorder, and remove shortcuts. Initial suggested actions:
1. Start voice conversation.
2. Analyze the current AI Central page or explicitly shared screen context.
3. Start a new chat.
4. Open the main chat workspace / conversation history.
5. Ask AIC for help with the current task.

The menu should support additional actions later, such as explain this page, summarize selected content, open community help, or run an approved workflow.

### Privacy and safety
- Screen/page analysis must be explicit: AIC may inspect only the AI Central page or screen content the user intentionally shares and authorizes.
- Show a visible indication while screen analysis or voice capture is active.
- Provide immediate stop/pause controls.
- Do not record or continuously monitor microphone, camera, or unrelated apps in the background.
- Quick actions must respect the same scoped permission and approval rules as all other AIC actions.
- User preferences for avatar style, position, shortcuts, and voice behavior should be saved.

This feature is part of the beta experience; the avatar may be introduced before the full AIC intelligence is complete, but its status must be labeled honestly. A decorative avatar must never be presented as a fully functioning AI.
