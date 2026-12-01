# THE FREELANCE backend

Saves "Start Your Project" submissions to PostgreSQL.

| Method | Path             | Access                              |
|--------|------------------|-------------------------------------|
| POST   | `/api/inquiries` | Public (10 per 15 minutes per IP)   |
| GET    | `/api/inquiries` | `Authorization: Bearer <ADMIN_PASSWORD>`, newest 1000 |
| POST   | `/api/inquiries/delete` | `Authorization: Bearer <ADMIN_PASSWORD>`, body `{"ids": [1, 2]}` (max 1000), permanent |
| GET    | `/api/health`    | Public                              |

The `project_inquiries` table is created on startup if it does not exist.

## Run locally

    cp .env.example .env   # fill in the values (skip if .env already exists)
    npm install
    npm run dev

Then run `npm run dev` in the project root and open http://localhost:5173/admin.

## Deploy on Render

1. New > Web Service, connect the repository.
2. Root Directory `backend`, Build Command `npm install`, Start Command `npm start`.
3. Environment variables: `DATABASE_URL` (the database's Internal URL if the service
   is in the same region and account), `ADMIN_PASSWORD`, and `ALLOWED_ORIGINS`
   (your Vercel site address).
4. In Vercel, set `VITE_API_URL` to the Render service address, then redeploy.
