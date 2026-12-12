# PulseWorks Cloud Deployment Guide (Task 18)

Production architecture:
- **Database:** MongoDB Atlas (`pulseworksDB`)
- **Backend (Express + Socket.IO):** Render (`https://<your-backend>.onrender.com`)
- **Frontend (React + Vite):** Vercel (`https://<your-frontend>.vercel.app`)

---

## 1. MongoDB Atlas Setup
1. Create a cluster in MongoDB Atlas.
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow access from Render (or `0.0.0.0/0` for dynamic Render IPs).
4. Copy the connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`). The backend automatically uses database `pulseworksDB`.

---

## 2. Deploy Backend on Render (`pulseworks-backend`)
1. Push `pulseworks-backend` to GitHub.
2. In Render, click **New + -> Web Service** (or **Blueprint** using `pulseworks-backend/render.yaml`).
3. Configure:
   - **Root Directory:** `pulseworks-backend` (if monorepo) or repository root
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Set **Environment Variables** in Render:
   - `NODE_ENV=production`
   - `COOKIE_SAMESITE=none`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<at-least-32-random-chars>`
   - `CLIENT_URL=https://<your-frontend>.vercel.app`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `GEMINI_API_KEY` (optional, for AI features)

### HTTPS, CORS, Cookies, and Socket.IO in Production
- **Trust Proxy & HTTPS:** `app.set("trust proxy", 1)` and HTTP→HTTPS redirect are enabled in `app.js`, plus Helmet HSTS headers (`config/helmetConfig.js`).
- **CORS:** `config/corsConfig.js` permits only `CLIENT_URL` origins with `credentials: true` and `GET, POST, PUT, DELETE`.
- **HttpOnly Cookies:** `middleware/auth.js` sets `httpOnly: true`, `secure: true`, and `sameSite: "none"` in production so the `pw_token` cookie works across Vercel and Render over HTTPS.
- **Socket.IO:** `server.js` + `socket.js` share the same `CLIENT_URL` CORS origins and verify the `pw_token` cookie over `wss://`.

---

## 3. Deploy Frontend on Vercel (`PulseWorks-AI`)
1. Push `PulseWorks-AI` to GitHub.
2. In Vercel, import the project (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. `PulseWorks-AI/vercel.json` handles SPA client-side routing (`/(.*) -> /index.html`).
4. Set **Environment Variable** in Vercel:
   - `VITE_API_URL=https://<your-backend>.onrender.com/api`
5. Redeploy Vercel, then update Render's `CLIENT_URL` to match your exact Vercel URL (`https://...vercel.app`, no trailing slash).

---

## 4. Verify Deployed Application
1. Visit `https://<your-backend>.onrender.com/api/health` → confirm `ok: true` and `database: "connected"`.
2. Open `https://<your-frontend>.vercel.app`, register/log in, and confirm `pw_token` cookie has `HttpOnly`, `Secure`, and `SameSite=None` in DevTools → Application → Cookies.
3. Verify CRUD operations (Users, Teams, Projects, Tasks) and live Socket.IO notifications (`wss://`).
