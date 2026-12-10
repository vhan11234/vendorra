# Vendorra — Full-Stack Web App + Standalone Android APK + Admin Console

A lightweight, strongly-typed Buy & Sell marketplace built with **TypeScript, Express, Zod, Tailwind CSS, and Capacitor (Android APK)**.

## Project Structure

- `src/server/` — Express REST API + RBAC Auth (`scrypt` + HMAC tokens) + Atomic JSON Persistence (`data/vendorra.json`)
- `public/` — Web Application frontend (served automatically by Express)
- `mobile/` — Standalone Android Mobile App (**Capacitor 6**) with native Camera, GPS, QR Scanner, Push Notifications, Offline Sync, and Cloud API Sync
- `.github/workflows/build-apk.yml` — **1-Click Cloud APK Builder** (compiles `vendorra-debug.apk` on GitHub Actions without installing Android Studio!)
- `tests/api.test.ts` — Automated integration tests (`npm test`)

---

## Part 1: Build the Standalone `.apk` in the Cloud (3 Minutes, No Android Studio Needed)

1. Create a new repository on **GitHub** and upload all files from this folder (make sure `.github/workflows/build-apk.yml` is included).
2. Open your repository on GitHub and click the **Actions** tab.
3. Click **Build Vendorra Standalone Android APK** (it runs automatically on push, or click **Run workflow**).
4. Wait ~2–3 minutes for the green checkmark, then scroll down to **Artifacts** and download **`vendorra-debug-apk`**.
5. Transfer **`vendorra-debug.apk`** to your Android phone, tap it, allow "Install from unknown sources", and open **Vendorra**!

### Alternative: Build `.apk` Locally in Android Studio
```bash
cd mobile
npm install
npx cap add android
npx cap sync android
node scripts/configure-android-manifest.mjs
npx cap open android
# In Android Studio: Build -> Build Bundle(s) / APK(s) -> Build APK(s)
```

---

## Part 2: Deploy the Web App & Backend API to the Cloud (Free)

### Render (Recommended — Free HTTPS URL)
1. Go to [Render](https://render.com) -> **New +** -> **Blueprint** and select the same GitHub repo.
2. Render reads `render.yaml` automatically (`npm install && npm run build`, start `npm start`).
3. Copy your live URL (e.g. `https://vendorra-marketplace.onrender.com`).

### Connect the Installed Android `.apk` to Your Cloud Backend
1. Open the installed **Vendorra** app on your Android phone.
2. Tap **`☁ Sync`** in the top-right corner.
3. Paste your Render URL (e.g. `https://vendorra-marketplace.onrender.com`) and tap **Save & Sync**.
4. Any listing created or moderated on the Web App or Admin Console now syncs directly with your Android `.apk`!

---

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Buyer / Seller | `maya@vendorra.ph` | `password123` |
| Seller | `carlo@vendorra.ph` | `password123` |
| **Admin** | `admin@vendorra.ph` | `admin123` |
