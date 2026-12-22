# Setup and deployment

## 1. Configure the Vercel frontend

MarketingVibes is hosted on Vercel. Set these Firebase Web App values in the Vercel project's **Production** environment:

- \`VITE_FIREBASE_API_KEY\`
- \`VITE_FIREBASE_AUTH_DOMAIN\`
- \`VITE_FIREBASE_PROJECT_ID\`
- \`VITE_FIREBASE_STORAGE_BUCKET\`
- \`VITE_FIREBASE_MESSAGING_SENDER_ID\`
- \`VITE_FIREBASE_APP_ID\`

The build also accepts the existing legacy Vercel names \`FIREBASE_API_KEY\`, \`FIREBASE_authDomain\`, \`FIREBASE_projectId\`, \`FIREBASE_storageBucket\`, \`FIREBASE_messagingSenderId\`, and \`FIREBASE_appId\`. Only these six Firebase Web App fields are injected into the browser bundle.

## 2. Configure Firebase services

In Firebase Console, using the same project referenced by the frontend:

1. Enable Email/Password under Authentication → Sign-in method.
2. Add the Vercel production hostname under Authentication → Settings → Authorized domains.
3. Create the Cloud Firestore database.
4. Enable Firebase Storage.
5. Deploy the Firestore and Storage rules from this repository.

The frontend uses the Firebase client SDK for authentication, normal Firestore reads/writes and Storage uploads. Workspace creation is an atomic Firestore batch protected by rules that require the workspace, owner membership and user workspace index to be created together.

Deploy the rules with:

\`\`\`bash
firebase deploy --only firestore:rules,storage
\`\`\`

## 3. Configure server-only Vercel secrets

The AI endpoints run as Vercel Serverless Functions. Add these variables to Vercel → MarketingVibes → Settings → Environment Variables, scoped to **Production**:

- \`OPENROUTER_API_KEY\` — your existing OpenRouter key.
- \`FIREBASE_SERVICE_ACCOUNT_BASE64\` — a base64-encoded Firebase service-account JSON key for the same Firebase project.
- \`OPENROUTER_MODEL\` — optional; defaults to \`openai/gpt-4o-mini\`.
- \`APP_URL\` — optional; defaults to the MarketingVibes production URL.

To create the Firebase service-account key, open Firebase Console → Project settings → Service accounts → Generate new private key. Keep the downloaded JSON private. On Linux, encode it without line wrapping:

\`\`\`bash
base64 -w 0 service-account.json
\`\`\`

Copy the resulting single-line value into the sensitive Vercel variable \`FIREBASE_SERVICE_ACCOUNT_BASE64\`. Do not commit the JSON file, paste the private key into source code, or use a \`VITE_\` prefix. The service account must belong to the same Firebase project as the public frontend config.

After adding or changing Vercel environment variables, redeploy Production. The Admin credential is read only by server-side API routes and is never included in the browser bundle.

## 4. API and security model

- \`POST /api/ai/business-brain\`
- \`POST /api/ai/campaign-concepts\`
- \`POST /api/ai/creative-brief\`

The browser sends its Firebase ID token in the Authorization header. Each Vercel endpoint verifies the token, checks the caller's workspace membership and role, loads only that workspace's context, enforces the 80-request-per-workspace UTC daily limit, calls OpenRouter and writes validated results plus usage/activity records to Firestore.

OpenRouter requests and Firebase Admin credentials remain server-side. Firebase client access continues to be governed by Firestore and Storage rules.

## 5. Deploy and smoke test

The frontend and API deploy together from the repository's \`main\` branch to Vercel:

- Framework: **Vite**
- Build command: \`npm run build\`
- Output directory: \`dist\`

After the Vercel deployment is Ready, test:

1. Register a user and sign in.
2. Create a workspace.
3. Save a business profile and add a product/service.
4. Upload a logo or product image.
5. Generate and edit the Business Brain.
6. Generate five campaign concepts.
7. Select one concept and generate its creative brief.
8. Refresh and confirm all records remain saved.
9. Sign in with a second account and verify workspace isolation.

A successful static build does not prove that Firebase credentials, rules or live AI calls are configured correctly. Complete the smoke test before treating the integration as verified.
