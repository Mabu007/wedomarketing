# WeDo Marketing — AI Marketing Department

An AI-powered marketing operating system for businesses that need better marketing decisions and execution.

The first working product slice is:

**Business Profile → Products & Services → Business Brain → Campaign Concepts → Creative Brief**

This repository starts cleanly from React + Vite and Firebase. It does not use mock login, pretend market research, or hardcoded AI responses.

## Current MVP

- Email/password authentication with Firebase Authentication.
- Workspace creation and workspace-scoped data.
- Business profile and product/service management.
- Logo upload to Firebase Storage.
- Persistent Business Brain generated from the business information provided by the owner.
- Five distinct campaign concepts generated using the saved Business Brain.
- Structured creative brief generated from a selected campaign concept.
- AI usage metadata and activity records.
- Firestore and Storage security rules for workspace isolation.

Market Intelligence connectors, production generation, social publishing, analytics integrations, billing and autonomous execution are future phases.

## Stack

- React 18, Vite, JavaScript, React Router
- Tailwind CSS and Lucide
- Firebase Authentication, Cloud Firestore, Firebase Storage
- Firebase Cloud Functions v2 (Node.js 20)
- OpenRouter (server-side only)

## Run locally

1. Install Node.js 20 or later and Firebase CLI.
2. Install dependencies: `npm install` and `npm --prefix functions install`.
3. Copy `.env.example` to `.env.local` and fill in your Firebase Web App settings.
4. In Firebase Console, enable Email/Password Authentication, create a Firestore database and enable Storage.
5. Set the server-side OpenRouter key: `firebase functions:secrets:set OPENROUTER_API_KEY`.
6. From the Firebase CLI, select your project: `firebase use --add`.
7. Deploy functions and rules: `firebase deploy --only functions,firestore:rules,storage`.
8. Start the frontend: `npm run dev`.

See [docs/SETUP.md](docs/SETUP.md) for the full setup and deployment process.

## Environment variables

The `VITE_FIREBASE_*` values are the public Firebase web-app configuration. They are not authorization controls; Firestore and Storage rules enforce data access.

**Never place OpenRouter keys in a `VITE_*` variable or frontend file.** Store the key with Firebase Functions secrets.

## Project map

```
src/
  components/       Application shell and shared UI
  context/          Authentication and workspace state
  lib/              Firebase and callable-function clients
  pages/            Marketing HQ, Business Brain, Campaigns
functions/
  ai/               Provider adapters (OpenRouter)
  lib/              Domain response validators
  index.js          Authenticated callable workflows
docs/
  ARCHITECTURE.md
  SETUP.md
firestore.rules
storage.rules
```

## Quality checks

- Frontend production build: `npm run build`
- Server-side validator tests: `npm run test:functions`

The application displays a configuration screen when Firebase is not configured. It does not silently replace real persistence or AI calls with fake data.
