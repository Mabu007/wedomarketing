# MarketingVibes development roadmap

## Delivery rule

**Get the first vertical slice working with real services before expanding the product surface.**

The app must pass the release gate below before Market Intelligence, Creative Studio, Production Studio, Distribution, Analytics or Optimisation work is treated as active product functionality. Feature navigation may show that a phase is planned; it must not imply that an integration is operational.

## Release gate 0 — Real MVP vertical slice

### Workflow
1. Register/login with Firebase Authentication.
2. Create a workspace and verify its membership record.
3. Save a business profile and products/services in Firestore.
4. Upload brand and product assets to Firebase Storage.
5. Generate the Business Brain through a server-side OpenRouter request.
6. Review/edit the stored Business Brain.
7. Generate exactly five distinct campaign concepts from the saved context.
8. Select a concept and generate a structured creative brief.
9. Refresh the app and verify all records persist.
10. Verify a second user without membership cannot read or mutate the workspace.

### Release criteria
- Vercel production build succeeds with real Firebase client configuration.
- Firebase Auth, Firestore, Storage and callable Cloud Functions are deployed.
- OpenRouter key is stored as a Functions secret; no key appears in the client bundle.
- Business Brain, concepts and briefs are generated from actual saved user data, not fixtures.
- Workspace isolation is tested against Firestore and Storage rules plus server callable authorization.
- AI usage, failures and cost metadata are visible to the operator.
- A production smoke test completes the entire workflow.

No downstream phase should be called complete until this gate passes.

---

## Phase 1 — Market Intelligence

### Purpose
Collect permitted external evidence and translate it into useful market findings. It must distinguish observed facts, AI interpretation and recommendations.

### Initial connectors
- Public web search and official company/business websites for competitor and category research.
- Public review sources and permitted public customer conversations where the source terms and access method allow it.
- Official platform APIs only when the user has connected an authorised account and the scopes permit the required data.
- Manual source URL and note import as a useful fallback when an API is unavailable.

### Data model
`researchRuns`, `researchSources`, `competitors`, `marketFindings`, `customerSignals`, `researchReports`.

Every finding stores source URL/provider, capture timestamp, supporting excerpt or concise extract, source type, confidence, business relevance and whether it is observed evidence or an AI hypothesis.

### User experience
- Start research for a workspace/business.
- Review competitors and source-backed findings.
- Inspect evidence behind every finding.
- Mark a finding as accepted, rejected or requiring review.
- Convert accepted insights into campaign opportunities.

### Acceptance criteria
- No fabricated comments, reviews, engagement counts or competitor facts.
- Each factual finding links to its evidence.
- Unsupported sources and unavailable permissions are explicitly shown.
- Research output can be saved and reused in campaign planning.

---

## Phase 2 — Creative Studio

### Purpose
Turn an approved strategy into a coherent advertising concept and production plan.

### Capabilities
- Campaign brief refinement and concept development.
- Script, dialogue, scene breakdown, storyboard and shot list.
- Character, product, location and continuity bibles.
- Camera, lighting, sound and performance direction.
- Platform-specific duration and aspect-ratio plans.
- Human review, comments, edits and concept/brief version history.

### Acceptance criteria
- Creative output is tied to a campaign objective, selected offer and audience.
- Product claims are grounded in the Business Brain or explicitly flagged for confirmation.
- Scenes form one coherent narrative and maintain continuity.
- No image/video generation is falsely represented as complete here; generation runs in Production Studio.

---

## Phase 3 — Production Studio

### Purpose
Turn the approved production brief into real generated or uploaded media assets.

### Provider architecture
- Image generation adapter.
- Video generation adapter.
- Voice/audio adapter.
- Optional music/sound-effects adapter.
- Provider capability registry and cost estimator.

### Job lifecycle
`queued → running → succeeded | failed | canceled`

Each job records provider, model, input prompt/settings, reference assets, expected and actual cost, provider job ID, retry count, output asset IDs, timestamps and error details.

### Acceptance criteria
- Integrations are real, configured and smoke-tested before being advertised.
- Long tasks are asynchronous and resumable.
- Retries are bounded and idempotent.
- Generated outputs are saved to Firebase Storage with metadata in Firestore.
- Estimated cost is shown before expensive actions where providers expose enough pricing detail.
- Failed or unavailable providers produce clear errors; no placeholder output is shown as generated media.

---

## Phase 4 — Distribution

### Purpose
Prepare and deliver approved content to selected channels.

### Initial release
- Content calendar and draft queue.
- Captions, hashtags and per-platform formatting.
- Downloadable publishing pack for manual publishing.
- Status tracking: draft, approved, scheduled, published or failed.
- Campaign, channel and asset linkage.

### Later integrations
Add platform publishing only through official APIs or authorised providers, with connected-account scopes and platform-specific review.

### Acceptance criteria
- Publishing is disabled until the user connects an authorised channel.
- The system displays required account scopes and unsupported formats.
- External publishing requires explicit approval.
- Retries do not accidentally duplicate posts.
- Every post is linked to the originating campaign and asset.

---

## Phase 5 — Analytics

### Purpose
Capture actual campaign performance and explain what the metrics indicate.

### Inputs
- Connected official platform insights where authorised.
- Campaign URL parameters and first-party website events.
- Lead/conversion imports and business-entered sales data where supported.
- Manual CSV import as a transparent fallback.

### Metrics
Only show views, reach, impressions, engagements, clicks, leads, conversions, spend, CPL, CPA and ROAS when a source actually supplies the necessary data.

### Acceptance criteria
- Each metric has source, time range, currency and last-updated metadata.
- Missing integrations are shown as unavailable, not zero.
- Attribution limitations are explicit.
- Campaign comparisons use consistent date windows and definitions.
- No fabricated analytics or estimated ROAS is presented as actual performance.

---

## Phase 6 — Optimisation

### Purpose
Close the loop between strategy, creative, distribution and measured outcomes.

### Capabilities
- Compare campaign concepts and creative variants.
- Detect supported patterns in performance and customer signals.
- Recommend specific experiments with a hypothesis and success metric.
- Track recommendation status and observed outcomes.
- Feed validated learnings back into the Business Brain and future campaigns.

### Acceptance criteria
- Recommendations cite the data and time range that support them.
- Correlation is not described as causation.
- Low-volume or incomplete data produces low-confidence recommendations.
- Model-generated learnings remain hypotheses until reviewed or supported by sufficient data.
- The owner approves consequential changes and every autonomous action is auditable.

---

## Cross-cutting work (introduced only when required)

- Workspace roles, invitations and agency client management.
- Approval records and activity/audit log coverage.
- Firebase emulator tests and rules regression tests.
- Provider health/status monitoring, rate limits and budgets.
- Credit/billing model after actual usage economics are known.
- Data retention, export and deletion controls.
- Operational alerts and error monitoring.

## Current status

| Workstream | Status |
| --- | --- |
| MVP foundation | Implemented in code; needs service configuration and verified end-to-end smoke test |
| Market Intelligence | Planned |
| Creative Studio | Planned |
| Production Studio | Planned |
| Distribution | Planned |
| Analytics | Planned |
| Optimisation | Planned |
