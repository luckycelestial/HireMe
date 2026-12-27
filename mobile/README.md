# HireMe Tamil Nadu — Mobile App (`/mobile`)

React Native + Expo (TypeScript) mobile application for **HireMe Tamil Nadu**, built to share the existing Express REST API (`/server`, `/api/v1`), MongoDB database, JWT authentication, and Google Drive file storage with the React web app (`/client`).

## Tech Stack

- **Framework:** React Native + Expo (Expo Router)
- **Language:** TypeScript (`strict: true`)
- **State & Networking:** Axios (centralized client with concurrent 401 refresh queue), TanStack Query, Zustand
- **Forms & Validation:** React Hook Form + Zod
- **Secure Storage:** `expo-secure-store` (JWT access & refresh tokens)
- **Localization:** English (`en`) and Tamil (`ta`) UI dictionary (`constants/i18n.ts`)

## Environment Configuration

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` according to your target runtime:

```bash
cp .env.example .env
```

| Environment | `EXPO_PUBLIC_API_URL` | Notes |
|---|---|---|
| **Android Emulator** | `http://10.0.2.2:5000/api/v1` | `10.0.2.2` maps to host `localhost` |
| **iOS Simulator** | `http://localhost:5000/api/v1` | Shares host network |
| **Physical Android/iOS Device** | `http://<YOUR_LAN_IP>:5000/api/v1` | Phone and dev machine must be on the same Wi-Fi |

> Never commit `.env` or store backend secrets / Google Drive credentials in the mobile app.

## Running the App

1. Start MongoDB and the backend API server from `/server`:
   ```bash
   cd ../server && npm run dev
   ```
2. Install mobile dependencies (use `--legacy-peer-deps` if npm reports a `react-dom` peer mismatch):
   ```bash
   cd ../mobile && npm install --legacy-peer-deps
   ```
3. Start Expo:
   ```bash
   npx expo start
   ```
   - Press **`a`** to open on **Android Emulator** (or run `npm run android`).
   - Press **`i`** to open on **iOS Simulator** (macOS only, or run `npm run ios`).
   - Scan the QR code with **Expo Go** on a physical device (ensure `EXPO_PUBLIC_API_URL` uses your LAN IP).

### Development Builds (Recommended for Native Modules)

If building a standalone development client instead of Expo Go:

```bash
npx expo prebuild
npx expo run:android
# or
npx expo run:ios
```

## Verification Commands

```bash
npm run typecheck
npx expo export --platform android
```

## Reused Backend Endpoints (`/api/v1`)

- **Auth:** `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me`, `PUT /auth/profile`
- **Jobs & Metadata:** `GET /jobs`, `GET /jobs/:slug`, `GET /meta/locations`, `GET /meta/categories`
- **Saved Jobs:** `POST /saved-jobs/:jobId`, `GET /saved-jobs/check`
- **Applications:** `POST /jobs/:jobId/apply`, `GET /applications/mine`, `GET /applications/mine/stats`, `DELETE /applications/:id`
- **Resume Upload:** `POST /upload/cv`
