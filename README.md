 # AI Career Navigator (React + Node)

Campus-first job matching MVP that scores internships for students and explains the fit.

## Run the backend (MongoDB required)

```bash
cd C:\xamppp\htdocs\miklol_cafe\career-navigator\backend
npm install
npm run dev
```

Start MongoDB locally, then run the API.
By default it connects to `mongodb://127.0.0.1:27017/career_navigator`.
You can also edit `backend/config.json` to change the port or Mongo URI.
Set `MONGO_URI` if needed.

API runs at `http://localhost:5177`.

## Production build (single deployable server)

1. Build the frontend:

```bash
cd C:\xamppp\htdocs\miklol_cafe\career-navigator\backend
npm run build
```

2. Start the backend:

```bash
npm start
```

The backend will serve the React app from `frontend/dist`.

## Run the frontend

```bash
cd C:\xamppp\htdocs\miklol_cafe\career-navigator\frontend
npm install
npm run dev
```

The frontend proxies `/api` to the backend via Vite config.
If your API runs on a different port, set `VITE_API_BASE`:

```bash
set VITE_API_BASE=http://localhost:5177
npm run dev
```

## Demo Flow

1. Pick a student profile.
2. View top matches with scores and skill gaps.
3. Explain the matching logic and impact.
