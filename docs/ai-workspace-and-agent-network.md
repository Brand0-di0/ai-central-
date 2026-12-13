# AIC Collaborative AI Workspace — Architecture Proposal

## Product goal

AI Central should let people use several AI models in one workspace, coordinate them on a shared task, turn their work into repeatable automations, and publish projects so other people can discover, reuse, remix, and improve them.

The goal is not to maximize idle screen time. It is to make time spent in AIC valuable: each session should help the user learn, create, solve a problem, or move a project forward.

## Four connected experiences

### 1. Multi-AI Workbench

A single workspace can contain multiple AI participants, each with a clearly labelled provider/model identity and role. Examples:
- Researcher: gathers and summarizes information.
- Planner: turns the brief into steps and milestones.
- Builder: writes or edits code and project assets.
- Reviewer: checks correctness, security, accessibility, and consistency.
- Explainer: translates technical results into the user's preferred language and level.

Users can:
- Ask one model, compare several models side by side, or send the same task to a selected group.
- Choose whether responses are parallel, sequential, or user-directed.
- See which AI produced each message, what context it received, and which tools it used.
- Pin useful outputs into a shared project workspace.
- Set per-model budgets, limits, and permissions.

No model should be presented as another model. Keep provider, model, role, and execution status visible.

### 2. Agent-to-agent collaboration

AIC should provide a controlled message/task bus rather than unrestricted model-to-model chat.

A collaboration run has:
- A user-approved goal and task scope.
- A coordinator that decomposes work and assigns subtasks.
- Explicit task messages with input references, expected output format, and deadlines.
- Shared project artifacts, not unlimited access to every conversation.
- A reviewer or validation step before results are accepted.
- A trace showing the hand-offs, decisions, tool calls, outputs, and costs.

Agents may challenge or review one another, but they cannot grant themselves new permissions, add providers, accept terms, spend money, publish content, or change production systems. Those actions require the appropriate user's explicit approval.

### 3. Automation Studio

Users can turn a successful collaboration into a reusable workflow:
- Trigger: manual run, schedule, or an approved app event.
- Steps: prompt an AI, call an approved tool, transform data, request review, or notify the user.
- Conditions: branch based on validated outputs or user choices.
- Human checkpoints: approval before external messages, purchases, publishing, destructive edits, credential changes, or production deployments.
- Run history: status, duration, model/provider, token or usage estimates, cost where known, and errors.
- Pause, edit, duplicate, or disable any automation.

Start with manual workflows. Add scheduled/event triggers only after permissions, quotas, and audit logs are in place. Never run an unbounded agent loop.

### 4. Project Hub and Community

A project is a persistent space containing:
- Description, goals, status, and milestones.
- Files, code links, prompts, notes, and generated artifacts.
- AI conversations or selected excerpts explicitly added by the owner.
- Reusable workflows and required integrations.
- Contributors, roles, version history, and changelog.
- Public/private/unlisted visibility and clear license/usage terms.

Users can publish a project card, share a read-only preview, invite collaborators, fork/remix a project, or publish a reusable automation template. Private conversations, credentials, and personal data are never included by default. Publishing always shows a preview of exactly what will become public and requires confirmation.

Community discovery should reward useful work: helpful templates, reproducible projects, clear documentation, constructive reviews, and learning progress—not just time online or raw engagement.

## Core technical design

### Main services
- Workspace service: users, teams, projects, roles, and permissions.
- Model gateway: routes requests to approved provider adapters.
- Agent orchestrator: manages task graphs, hand-offs, retries, and cancellation.
- Artifact service: versioned project files and references.
- Automation runner: executes approved workflows with quotas and checkpoints.
- Event/message bus: delivers scoped task messages and status events.
- Audit service: records important actions and approvals.

### Core data entities
- workspaces, workspace_members
- projects, project_members, project_versions
- artifacts, artifact_versions
- agent_profiles, agent_runs, agent_tasks, agent_messages
- workflow_definitions, workflow_versions, workflow_runs, workflow_steps
- approvals, audit_events
- model_providers, model_registry (shared with Model Center)

Every record must be scoped to a workspace/project and checked against membership and role permissions. Use RLS for user-facing data; privileged orchestration and provider secrets stay server-side.

### Execution flow
1. User selects a project, goal, AI participants, and allowed tools.
2. AIC displays the proposed plan, expected model usage, and any external actions.
3. User starts the run.
4. Coordinator creates bounded subtasks and routes them to selected model adapters.
5. Agents exchange only task-scoped messages and approved artifact references.
6. Reviewer checks outputs; failed checks return a bounded revision request.
7. AIC presents a consolidated result and a complete run trace.
8. User chooses which artifacts to save, which workflow to reuse, and whether to share/publish.

## Safety, privacy, and cost guardrails
- No unrestricted access between agents; all messages and artifact access are scoped.
- No agent can elevate its own permissions or approve its own risky actions.
- Human approval is mandatory for publishing, external communication, purchases, destructive changes, credential operations, and production deployment.
- Respect each provider's terms, privacy rules, retention, and data-processing constraints.
- Clearly show when data leaves AIC and which provider receives it.
- Never expose API keys in browser code, logs, prompts, or project exports.
- Use per-run time, step, token, and cost limits; stop runaway loops and provide a cancel control.
- Unknown pricing must be labelled unknown, not free.
- Model fallback is limited to user-approved alternatives and must not silently increase cost.
- Keep private by default; project owners explicitly select what to share.

## Suggested rollout
1. Multi-AI Workbench: compare/parallel responses in one project, with model labels and usage visibility.
2. Shared project artifacts: save outputs, files, notes, and versions to a workspace.
3. Bounded agent orchestration: coordinator, task queue, reviewer, and run trace.
4. Automation Studio: manual workflows first, then approved scheduled/event triggers.
5. Project Hub: publish, preview, invite, fork/remix, and reusable workflow templates.
6. Community quality layer: discovery and contribution signals based on usefulness and learning, not time-on-app.

## Definition of a meaningful AIC session

A session should leave the user with at least one useful outcome: a clearer decision, a completed task, a saved artifact, a reusable workflow, a reviewed contribution, or a next step they understand. AIC should help people leave with progress—not make them feel they need to stay.