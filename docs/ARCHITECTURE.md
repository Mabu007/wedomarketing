# Architecture

## Product boundary

MarketingVibes is a connected marketing operating system, not a collection of independent AI tools. The intended cycle is:

1. Understand the business.
2. Understand the market.
3. Make marketing decisions.
4. Develop creative ideas.
5. Produce marketing assets.
6. Distribute.
7. Measure results.
8. Improve.

The initial release must first prove a real end-to-end vertical slice:

**Business Profile → Products & Services → Business Brain → Campaign Concepts → Creative Brief**

## Runtime

- **Web:** React 18, Vite, JavaScript, React Router, Tailwind CSS, Lucide.
- **Identity/data/files:** Firebase Authentication, Cloud Firestore, Firebase Storage.
- **Server:** Firebase Cloud Functions v2, Node.js 20.
- **AI gateway:** OpenRouter called only from Cloud Functions.

## Workspace isolation

Workspace data is stored below `workspaces/{workspaceId}`. A user must have a corresponding `members/{uid}` document to read or mutate workspace data. Workspace creation and member creation are server-side only. Cloud Functions independently check membership before reading or writing AI workflow data. Firestore and Storage rules are the client-side enforcement layer; the Admin SDK bypasses rules, so server functions must always perform their own authorization checks.

## MVP data model

```
users/{uid}/workspaces/{workspaceId}         # user's workspace index
workspaces/{workspaceId}
  members/{uid}
  businessProfiles/main
  products/{productId}
  businessBrains/current
  campaigns/{campaignId}
  aiUsage/{usageId}
  dailyUsage/{yyyy-mm-dd}
  activityLogs/{logId}
```

Media is stored in Firebase Storage at `workspaces/{workspaceId}/...`; Firestore stores only object paths and download URLs.

## AI workflow

The browser invokes callable Functions. Functions load only the business profile, up to 40 products and the current Business Brain needed for a task. The OpenRouter adapter requests JSON and parses it before domain validators run. Valid results are stored only after validation. API keys are Firebase Functions secrets; they are never included in the Vite bundle.

## Current limits and deliberate omissions

- The first release uses email/password authentication.
- Product and logo image uploads are limited to 10 MB and image MIME types by Storage rules.
- AI usage is capped at 80 callable AI requests per workspace per UTC day.
- Market Intelligence, production generation, social publishing, paid ads, analytics connectors, team invitations and billing are not implemented yet.
- A campaign can be prepared and saved; publishing and external spending are not automated.
- The Vercel frontend and Firebase backend deploy independently.

## Non-negotiable engineering gates

- Never label a feature live until the relevant provider is connected and a real request succeeds.
- Keep API credentials server-side and isolate provider-specific code behind adapters.
- Preserve evidence and provenance for market and analytics claims.
- Require explicit approval for public publishing, external messages and advertising spend.
- Keep the business owner in control of claims, offers and brand changes.
- Treat provider failures, unavailable data and missing scopes as visible states.

See [ROADMAP.md](ROADMAP.md) for the ordered development phases and acceptance criteria.
