# Remori Technologies Website

Public bilingual company website for Remori Technologies.

## Run locally

```bash
cd remori-website
npm install
npm run dev
```

## Web3Forms

Copy `.env.example` to `.env`, then set `VITE_WEB3FORMS_ACCESS_KEY` to your Web3Forms access key.

The contact form is sent directly to Web3Forms and can be reviewed inside the Web3Forms dashboard.

Set `VITE_API_URL` to the public API base URL. Published projects and documents are loaded from:

- `GET /api/v1/website/projects`
- `GET /api/v1/website/documents`

Admin mutations require `REMORI_ADMIN_USER_IDS` on the backend and use:

- `POST/PATCH/DELETE /api/v1/admin/website/projects/:id`
- `POST/PATCH/DELETE /api/v1/admin/website/documents/:id`
