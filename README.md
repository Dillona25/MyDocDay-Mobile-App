# MyDocDay Mobile

MyDocDay is an Expo and React Native app that helps people stay medically on
track through provider scheduling, appointments, medications, reminders, and
post-visit Health Actions.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env` with the backend used by the mobile app:

   ```dotenv
   EXPO_PUBLIC_API_BASE_URL=https://your-api.example.com
   ```

3. Start Expo:

   ```bash
   npx expo start
   ```

After changing branches, adding routes, or changing `.env`, stop the existing
Metro process and restart it with `npx expo start --clear`.

## Useful commands

```bash
npm run start
npm run ios
npm run android
npm run lint
npx tsc --noEmit
```

## Project structure

- `src/app` — Expo Router screens and layouts.
- `src/components` — reusable forms, cards, widgets, and modals.
- `src/hooks` — React Query reads, mutations, and cache coordination.
- `src/api` — authenticated HTTP and device-integration adapters.
- `src/types` — frontend API and form contracts.
- `src/store` — authentication and shared UI state.

## Product documentation

- [Appointment flow](docs/appointment-flow.md) — the complete appointment
  lifecycle, post-visit review behavior, Health Action creation, architecture,
  and MVP regression checklist.

## Environment and routing

Only variables prefixed with `EXPO_PUBLIC_` are available in the app bundle.
Do not put secrets in the native environment file. Authentication tokens are
loaded from the auth store and sent as bearer tokens by the API adapters.

The app uses Expo Router with `src/app` as its route root. Authenticated routes
live under `src/app/(app)` and authentication routes live under
`src/app/(auth)`.
