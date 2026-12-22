# Setup and deployment

## 1. Create the Firebase project

In Firebase Console:

1. Create a project.
2. Add a Web App and copy its configuration into `.env.local`.
3. Enable **Authentication → Email/Password**.
4. Create a **Cloud Firestore** database.
5. Enable **Firebase Storage**.
6. Upgrade the project to the Blaze plan before deploying Cloud Functions (Cloud Functions deployment requires billing).

Example `.env.local`:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FUNCTIONS_REGION=us-central1
```

The Firebase Web App config is public client configuration. Do not put service-account credentials in the frontend.

## 2. Configure OpenRouter

Create an OpenRouter API key, then run:

```bash
firebase functions:secrets:set OPENROUTER_API_KEY
```

The CLI prompts for the secret value. Never commit it.

The model defaults to `openai/gpt-4o-mini`. The Functions parameter `OPENROUTER_MODEL` can be changed during deployment/configuration to a model available to your OpenRouter account. OpenRouter is isolated behind `functions/ai/openrouter.js`, so another provider can be added without rewriting the marketing workflows.

## 3. Install and deploy

```bash
npm install
npm --prefix functions install
firebase login
firebase use --add
firebase deploy --only functions,firestore:rules,storage
npm run build
```

The frontend can be deployed to Vercel:

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Add the same `VITE_FIREBASE_*` values from `.env.local` to the Vercel project environment.
- Deploy the frontend independently from Firebase Functions.

For Firebase Hosting instead, run `firebase deploy --only hosting` after building.

## 4. First use

1. Register using email/password.
2. Create a workspace.
3. Open **Business Brain** and save the business name and profile.
4. Add at least one product or service (optional for a broader campaign).
5. Generate the Business Brain and review the output.
6. Open **Campaigns**, describe a measurable marketing objective and develop five concepts.
7. Select one concept to generate its structured creative brief.

A Business Brain must exist before campaign concepts can be generated.

## 5. Operational notes

- Each workspace is limited to 80 AI requests per UTC day in the current MVP.
- Logo/product image uploads are limited to image files under 10 MB by Storage rules.
- Token usage and provider-reported cost (when available) are logged per workspace.
- Callable Functions validate the authenticated user and workspace membership.
- Firestore/Storage rules protect client reads and writes. Admin SDK operations bypass rules, so each callable Function performs its own authorization check.
- The current campaign flow creates and saves marketing material. It does not publish externally, message customers, or spend ad budget.

## 6. Local development notes

The frontend uses the deployed callable Functions by default. For a local Functions Emulator workflow, configure the Firebase Emulator Suite and call `connectFunctionsEmulator` in `src/lib/firebase.js` for local development only. Do not enable emulator connections in production.
