# AI Career Navigator

Campus-first job matching MVP that scores internships for students and explains the fit.

## Local Run

### Backend

```bash
cd backend
npm install
npm run dev
```

Start MongoDB locally first.
Default API URL: `http://localhost:5177`

Supported backend env vars:
- `MONGO_URI`
- `JWT_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_NAME`
- `PORT`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

If the API is on a different URL:

```bash
set VITE_API_BASE=http://localhost:5177/api
npm run dev
```

## Deploy On Vercel

This repo is ready for split deployment:
- `frontend` -> Vercel static site
- `backend` -> Vercel serverless API

### 1. Deploy the backend

Create a new Vercel project using the `backend` folder as the root directory.

Backend environment variables:
- `MONGO_URI=your_mongodb_atlas_connection_string`
- `JWT_SECRET=your_secret_key`
- `ADMIN_EMAIL=your_admin_email`
- `ADMIN_PASSWORD=your_admin_password`
- `ADMIN_NAME=Platform Admin`

The backend now includes:
- `backend/vercel.json`
- `backend/api/index.js`

After deploy, your API base will look like:

```bash
https://your-backend-project.vercel.app/api
```

Test these URLs:

```bash
https://your-backend-project.vercel.app/api/health
https://your-backend-project.vercel.app/api/students
```

### 2. Deploy the frontend

Create another Vercel project using the `frontend` folder as the root directory.

Use these settings:
- Build command: `npm run build`
- Output directory: `dist`

Frontend environment variable:

```bash
VITE_API_BASE=https://your-backend-project.vercel.app/api
```

The frontend includes `frontend/vercel.json` so client-side routes open correctly on refresh.

### 3. MongoDB

Use MongoDB Atlas for production:
1. Create a cluster
2. Create a database user
3. Allow network access
4. Copy the connection string into `MONGO_URI`

## Notes

- Local `npm start` in `backend` still works.
- Vercel uses the same Express app through the serverless handler.
- Admin seed account is created automatically from the backend env vars.

## Demo Flow

1. Register or log in as student, company, or admin.
2. View top matches with scores and skill gaps.
3. Manage jobs, requests, and admin actions from the dashboard.
