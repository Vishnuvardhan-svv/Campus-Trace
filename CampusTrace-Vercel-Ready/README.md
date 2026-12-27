# CampusTrace — Vercel deployment (single project)

This folder is prepared as **one Vercel project**: Vercel builds the React/Vite frontend from `frontend/`, while requests under `/api/*` are handled by the Express serverless function in `api/index.js`. MongoDB Atlas stores application data.

## 1. Upload the project to GitHub

1. Extract this ZIP.
2. Open the extracted `campustrace-vercel-deploy` folder.
3. Push the **contents of this folder** (including `api/`, `backend/`, `frontend/`, `package.json`, and `vercel.json`) to a new GitHub repository. Do not push the outer ZIP wrapper folder.
4. Do not upload any `.env` file or credentials.

## 2. Create the Vercel project

1. In Vercel, choose **Add New → Project** and import the GitHub repository.
2. Set **Root Directory** to `./` (the repository root).
3. Use the settings from `vercel.json`; the build command is `npm run build` and the output directory is `frontend/dist`.
4. Do not create separate frontend/backend Vercel projects for this ZIP.

## 3. Add Vercel environment variables

In **Project → Settings → Environment Variables**, add these for Production (and Preview if needed):

- `MONGODB_URI` — MongoDB Atlas connection string, e.g. `mongodb+srv://<db-user>:<password>@<cluster>/<database>?retryWrites=true&w=majority`.
- `JWT_SECRET` — a long, random secret (do not reuse a sample value).
- `CLIENT_URL` — optional. Set this only if the frontend is hosted on a different origin. For this single-project deployment, leave it unset so frontend and API use the same domain.

In MongoDB Atlas, add network access for Vercel serverless connections. For initial testing, Atlas commonly uses `0.0.0.0/0`; use a strong database password and review your production network policy.

## 4. Deploy and verify

1. Click **Deploy**.
2. Open `https://YOUR-PROJECT.vercel.app/` — the CampusTrace frontend should load.
3. Open `https://YOUR-PROJECT.vercel.app/api/health` — it should return JSON with `status: "ok"`.
4. Register a test account, sign in, create a lost/found report, and test a claim.

## 5. Local development

At the repository root, create `backend/.env` (never commit it):

```env
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret
PORT=5000
```

Then run:

```bash
npm install
npm run build
node backend/server.js
```

In a second terminal, run `cd frontend && npm run dev`. The Vite dev server currently calls `http://localhost:5000/api`.

## Important notes

- Uploaded images are stored as Base64 data URLs in MongoDB because Vercel function filesystems are temporary. Uploads are limited to 4 MB. For larger production use, move images to object storage (Cloudinary or S3).
- The Vercel function connects to MongoDB lazily and reuses the connection while the function instance stays warm.
- Never put `MONGODB_URI` or `JWT_SECRET` in frontend/Vite variables. Rotate credentials if they were ever committed or shared.
