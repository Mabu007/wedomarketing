# MarketingVibes — AI Marketing Department

An AI-powered marketing operating system for businesses that need better marketing decisions and execution.

## Product principle

MarketingVibes is not a content generator or a dashboard of disconnected AI tools. Its operating cycle is:

**Understand the business → Understand the market → Decide → Develop creative → Produce → Distribute → Measure → Improve**

The first release is deliberately narrower: make one complete workflow work with real services before adding more modules.

## First vertical slice

**Business Profile → Products & Services → Business Brain → Campaign Concepts → Creative Brief**

- Email/password authentication with Firebase Authentication.
- Atomic workspace creation and workspace-scoped data.
- Business profile and product/service management.
- Logo and product image uploads to Firebase Storage.
- Persistent Business Brain generated from owner-provided business information.
- Five distinct campaign concepts generated using the saved Business Brain.
- Structured creative brief generated from a selected campaign concept.
- AI usage metadata and activity records.
- Firestore and Storage security rules for workspace isolation.

The Business Brain does not pretend that owner-provided details are external market research. Market Intelligence requires source-backed connectors and is planned after the vertical slice is verified.

## Stack

- React 18, Vite, JavaScript, React Router
- Tailwind CSS and Lucide
- Firebase Authentication, Cloud Firestore, Firebase Storage
- Vercel Serverless Functions (Node.js)
- Firebase Admin SDK for server-side token verification and privileged Firestore operations
- OpenRouter (server-side only)

## Hosting and environment

The frontend and AI API endpoints run on Vercel. Firebase provides authentication, database and file storage. Firebase Cloud Functions are not required by the active application.

Required server-only Vercel variables:

- \`OPENROUTER_API_KEY\`
- \`FIREBASE_SERVICE_ACCOUNT_BASE64\`

Optional: \`OPENROUTER_MODEL\`, \`APP_URL\`.

Never prefix server secrets with \`VITE_\`. The Firebase Web App config is public client configuration; Firestore and Storage rules plus server-side authorization enforce data access.

See [docs/SETUP.md](docs/SETUP.md) for production configuration and [docs/ROADMAP.md](docs/ROADMAP.md) for the gated development sequence.

## Quality checks

- Frontend production build: \`npm run build\`
- Server-side validation tests: \`npm run test:server\`

The application displays an explicit configuration screen when Firebase is not configured. It does not silently replace real persistence or AI calls with fake data.
