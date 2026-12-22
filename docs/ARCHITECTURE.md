# Architecture

## MVP boundary

The first release is a real vertical slice, not a mock dashboard:

1. Firebase Authentication (email/password).
2. Workspace creation through an authenticated Cloud Function.
3. Workspace-scoped business profile and product persistence in Firestore.
4. Image uploads to Firebase Storage.
5. Business Brain generation through a server-side OpenRouter call.
6. Five distinct campaign concepts generated from the saved business context.
7. A selected concept expanded into a structured creative brief.
8. Usage metadata and activity records saved with the workspace.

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
- Market Intelligence, public-source collection, social publishing, paid ads, analytics connectors, teams/invitations and billing are not implemented yet.
- A campaign can be prepared and saved; publishing and external spending are not automated.
- The app is deployable to Vercel for the frontend, with Firebase Functions deployed separately.

## Next engineering increments

1. Add automated emulator tests for Firestore and Storage security rules.
2. Add workspace switching and invitations/role management.
3. Add campaign approval records and version history.
4. Introduce provider adapters for image/video/audio generation.
5. Add permitted market research connectors with source-level evidence.
6. Add authorised publishing and analytics integrations.
