# Deploying Core Memory to GitHub & Cloudflare Pages

## 1. Push to GitHub

`.gitignore` is already configured to exclude `.env`, `node_modules`, and `dist`, so your Firebase keys will never be committed.

```bash
git init
git add .
git commit -m "Initial Core Memory commit"
git branch -M main
git remote add origin https://github.com/<your-username>/core-memory.git
git push -u origin main
```

---

## 2. Deploy to Cloudflare Pages

You can deploy either directly from **Cloudflare Dashboard (GitHub Integration)** or via **GitHub Actions** / **Wrangler CLI**.

### Option A: Cloudflare Dashboard + GitHub Integration (Recommended)
1. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select your `core-memory` GitHub repository.
3. Set the build configuration:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Add your environment variables under **Settings → Environment variables**:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_APP_CHECK_SITE_KEY` (optional)
5. Click **Save and Deploy**. Cloudflare Pages automatically uses `public/_redirects` for React Router SPA fallback and `public/_headers` for security & PWA caching headers.

### Option B: GitHub Actions Auto-Deploy
The workflow in `.github/workflows/deploy-cloudflare.yml` deploys to Cloudflare Pages on every push to `main`.
Add these **Repository Secrets** in GitHub (**Settings → Secrets and variables → Actions**):
- `CLOUDFLARE_API_TOKEN` (Cloudflare Pages Edit permission)
- `CLOUDFLARE_ACCOUNT_ID`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_APP_CHECK_SITE_KEY` (optional)

### Option C: Manual Wrangler CLI Deploy
```bash
npm run build
npx wrangler pages deploy dist --project-name=core-memory
```

---

## 3. Authorize Your Cloudflare Domain in Firebase
After your first deploy (e.g., `https://core-memory.pages.dev` or a custom domain):
1. Open **Firebase Console → Authentication → Settings → Authorized domains**.
2. Add `core-memory.pages.dev` (and your custom domain) so Google Sign-In and Firebase Auth work on your live Cloudflare URL.

