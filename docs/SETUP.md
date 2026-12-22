# Setup and deployment

## 1. Configure the Vercel frontend

The Vercel project is the hosted React + Vite frontend. Set these Firebase Web App values in the Vercel project's **Production** environment:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- Optional: `VITE_FUNCTIONS_REGION` (defaults to `us-central1`)

The current build also accepts the existing legacy Vercel names `FIREBASE_API_KEY`, `FIREBASE_authDomain`, `FIREBASE_projectId`, `FIREBASE_storageBucket`, `FIREBASE_messagingSenderId`, and `FIREBASE_appId`. Only these six Firebase Web App fields are injected into the browser bundle. Do not store Firebase Admin credentials or other server secrets under these names.

Firebase Web App configuration is public client configuration. Firestore and Storage security rules, not hiding the API key, enforce data access.

Every change to frontend environment variables requires a new Vercel deployment because Vite embeds them at build time.

## 2. Configure the Firebase backend

The browser uses Firebase Authentication, Firestore and Storage directly. Workspace creation and AI workflows run in **Firebase Cloud Functions**, not in the Vercel frontend runtime.

In Firebase Console:

1. Enable Email/Password Authentication.
2. Create the Firestore database.
3. Enable Firebase Storage.
4. Upgrade the Firebase project to the Blaze plan for Cloud Functions deployment.
5. Deploy Firestore and Storage rules plus Cloud Functions from the repository.

Cloud Functions use Node.js 22.

## 3. Configure OpenRouter in the correct runtime

The AI functions call `OPENROUTER_API_KEY.value()` from Firebase Functions Secret Manager. A Vercel environment variable with the same name is **not automatically available** inside Firebase Cloud Functions.

Create or update the secret in the Firebase project that hosts the functions:

```bash
firebase functions:secrets:set OPENROUTER_API_KEY
firebase deploy --only functions
```

The Firebase CLI prompts for the key; do not paste it into source code, a `VITE_*` variable, or GitHub. If using the Firebase Console, create the secret named exactly `OPENROUTER_API_KEY` and redeploy the functions that consume it.

The model defaults to `openai/gpt-4o-mini`. The Functions parameter `OPENROUTER_MODEL` can be changed to a model enabled for the OpenRouter account. The key must remain server-side.

## 4. Deploy

The frontend deploys automatically from the repository's `main` branch to Vercel:

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- SPA fallback: configured in `vercel.json`

Firebase Functions, Firestore rules and Storage rules are a separate Firebase deployment. They are not deployed by Vercel.

## 5. First production smoke test

1. Open the production URL and register a user.
2. Create a workspace.
3. Save a business profile and at least one product/service.
4. Upload a logo or product image.
5. Generate and edit the Business Brain.
6. Generate five campaign concepts.
7. Select one concept and generate its creative brief.
8. Refresh the browser and verify the business, products, brain and campaign remain saved.
9. Use a second account to verify workspace isolation.

A step is complete only after its real Firebase and OpenRouter request succeeds. A successful Vercel static build alone does not prove the Firebase backend is configured.
