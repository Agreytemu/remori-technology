# Remori Technology

This repository contains the Remori public website and administration portal.

## Public website

```bash
cd remori-website
npm install
npm run dev
npm run build
```

Deploy directory: `remori-website/dist`

## Admin portal

```bash
cd admin-portal
npm install
npm run dev
npm run build
```

Deploy directory: `admin-portal/dist`

## Environment

Copy each `.env.example` file to `.env` and set the deployed API URL.

- Admin portal API: set the build-time `VITE_API_URL` to `https://vikoba-kidigitali-4hhi.onrender.com`.
- Public website API: `https://vikoba-kidigitali-4hhi.onrender.com`
- Add the deployed admin portal's exact origin to the backend's `ALLOWED_ORIGINS`.

Abliner API credentials and webhook configuration are entered in **VICOBA → Financial providers** in the admin portal. They are encrypted in the backend database using `PII_ENCRYPTION_KEY`; do not add the provider credentials to frontend environment variables.
