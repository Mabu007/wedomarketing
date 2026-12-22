# MarketingVibes — AI Marketing Department

An AI-powered marketing operating system for businesses that need better marketing decisions and execution.

## Product principle

MarketingVibes is not a content generator or a dashboard of disconnected AI tools. Its operating cycle is:

**Understand the business → Understand the market → Decide → Develop creative → Produce → Distribute → Measure → Improve**

The first release is deliberately narrower: make one complete workflow work with real services before adding more modules.

## First vertical slice

**Business Profile → Products & Services → Business Brain → Campaign Concepts → Creative Brief**

- Email/password authentication with Firebase Authentication.
- Workspace creation and workspace-scoped data.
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
- Firebase Cloud Functions v2 (Node.js 22)
- OpenRouter (server-side only)

## Run locally

1. Install Node.js 22 or later and Firebase CLI.
2. Install dependencies: `npm install` and `npm --prefix functions install`.
3. Copy `.env.example` to `.env.local` and fill in your Firebase Web App settings.
4. In Firebase Console, enable Email/Password Authentication, create a Firestore database and enable Storage.
5. Set the server-side OpenRouter key: `firebase functions:secrets:set OPENROUTER_API_KEY`.
6. From the Firebase CLI, select your project: `firebase use --add`.
7. Deploy functions and rules: `firebase deploy --only functions,firestore:rules,storage`.
8. Start the frontend: `npm run dev`.

See [docs/SETUP.md](docs/SETUP.md) for configuration and [docs/ROADMAP.md](docs/ROADMAP.md) for the gated development sequence.

## Environment variables

The `VITE_FIREBASE_*` values are public Firebase web-app configuration. They are not authorization controls; Firestore and Storage rules enforce data access.

**Never place OpenRouter keys in a `VITE_*` variable or frontend file.** Store the key with Firebase Functions secrets.

## Quality checks

- Frontend production build: `npm run build`
- Server-side validator tests: `npm run test:functions`

The application displays an explicit configuration screen when Firebase is not configured. It does not silently replace real persistence or AI calls with fake data.
