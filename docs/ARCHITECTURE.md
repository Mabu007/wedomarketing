# Architecture

## Product boundary

MarketingVibes is a connected marketing operating system, not a collection of independent AI tools. Its operating cycle is:

1. Understand the business.
2. Understand the market.
3. Make marketing decisions.
4. Develop creative ideas.
5. Produce marketing assets.
6. Distribute.
7. Measure results.
8. Improve.

The first release proves one real vertical slice:

**Business Profile → Products & Services → Business Brain → Campaign Concepts → Creative Brief**

## Runtime

- **Web and application hosting:** React 18, Vite, JavaScript, React Router, hosted on Vercel.
- **Application API:** Vercel Serverless Functions under \`/api/ai/*\`.
- **Identity/data/files:** Firebase Authentication, Cloud Firestore, Firebase Storage.
- **AI gateway:** OpenRouter, called only from Vercel server-side endpoints.
- **Server authorization:** Firebase Admin SDK verifies Firebase ID tokens and checks workspace membership before privileged data access.

There is no Firebase Cloud Functions runtime in the active application path.

## Workspace isolation

Workspace data is stored below \`workspaces/{workspaceId}\`. A user must have a corresponding \`members/{uid}\` document to read or mutate workspace data. New workspaces are created with one atomic client Firestore batch containing the workspace, its owner membership and the user's workspace index. Firestore rules use \`getAfter()\` to ensure all three records are created together and that the signed-in user is the owner.

Vercel AI endpoints verify the Firebase ID token, then independently check the caller's membership and role before reading or writing workspace data. The Firebase Admin SDK bypasses Firestore rules, so these server-side checks are mandatory.

## MVP data model

\`\`\`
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
\`\`\`

Media is stored in Firebase Storage at \`workspaces/{workspaceId}/...\`; Firestore stores object paths and download URLs.

## AI workflow

The browser obtains a Firebase ID token and sends it to the matching Vercel API endpoint. The endpoint verifies the token and workspace role, loads the business profile, up to 40 products and the current Business Brain, and calls OpenRouter using the server-only \`OPENROUTER_API_KEY\`. Responses are parsed and validated before they are written to Firestore. Usage is capped at 80 AI requests per workspace per UTC day and successful requests are logged.

The Firebase service-account JSON is supplied to Vercel as the sensitive \`FIREBASE_SERVICE_ACCOUNT_BASE64\` environment variable. It is read by the server runtime only and is never exposed to Vite.

## Current limits and deliberate omissions

- Email/password authentication.
- Product and logo image uploads are limited to 10 MB and image MIME types by Storage rules.
- AI usage is capped at 80 requests per workspace per UTC day.
- Market Intelligence, production generation, social publishing, paid ads, analytics connectors, team invitations and billing are not implemented yet.
- Campaigns can be prepared and saved; publishing and external spending are not automated.
- Vercel hosts the frontend and API. Firebase provides identity, data and file storage.

## Non-negotiable engineering gates

- Never label a feature live until the relevant provider is connected and a real request succeeds.
- Keep API credentials server-side and isolate provider-specific code behind adapters.
- Preserve evidence and provenance for market and analytics claims.
- Require explicit approval for public publishing, external messages and advertising spend.
- Keep the business owner in control of claims, offers and brand changes.
- Treat provider failures, unavailable data and missing scopes as visible states.

See \`ROADMAP.md\` for the ordered development phases and acceptance criteria.
