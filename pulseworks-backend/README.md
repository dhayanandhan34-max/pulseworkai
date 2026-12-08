# pulseworks-backend

Node.js + Express + MongoDB Atlas (Mongoose) API for PulseWorks.

## Run
1. **MongoDB Atlas**: create a free cluster. *Database Access* -> add a user. *Network Access* -> add IP `0.0.0.0/0`. *Connect -> Drivers* -> copy the connection string. The app uses the database name **pulseworksDB** automatically.
2. **Cloudinary** (profile pictures): free account at cloudinary.com, copy Cloud name, API key, API secret.
3. `cp .env.example .env` (Windows: `copy .env.example .env`) and fill it in. Make `JWT_SECRET` with:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
4. ```bash
   npm install
   npm run dev      # http://localhost:5000
   ```
Without Cloudinary keys everything works except picture upload.

## Folder structure
```
server.js              starts the server and connects to the database
app.js                 builds the Express app (middleware order matters)
config/                db.js, helmetConfig.js, corsConfig.js, cloudinary.js
controllers/           the logic of each endpoint
routes/                URL -> controller
middleware/            auth (JWT), upload (Multer), sanitize, validateObjectId, errorHandler
models/                User, Task, Employee (Mongoose schemas)
validators/            Zod rules
utils/                 helpers, Cloudinary helpers, Gemini client (geminiClient.js), seed data
postman/               ready-made Postman collection (includes the AI folder)
cors-test/             a web page that proves unauthorized origins are blocked
```

## Task 8: Helmet, CORS, in-memory employees
* `config/helmetConfig.js` is applied first in `app.js`. In Postman open the **Headers** of any response: you will see `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and no `X-Powered-By`.
* `config/corsConfig.js` allows only the website in `CLIENT_URL`, only `GET, POST, PUT, DELETE`, and only the headers `Content-Type` and `Authorization`. It is applied before the routes. Test: send a request with header `Origin: http://evil.com` and you get **403**; with `Origin: http://localhost:5173` it is allowed. (Postman sends no Origin, so it always works. Browser pages from other addresses are blocked.) For a browser-based test, double-click `cors-test/index.html` while the backend is running: the page is not an allowed origin, so the browser blocks the call and the page shows "BLOCKED by CORS".
* `/api/demo/employees` is the employee API using an **in-memory array** (`controllers/demoEmployeeController.js`). Id `abc` gives 400, id `999` gives 404.

## Task 9: Mongo, schemas, sanitized CRUD
* `models/User.js`: fullName, email (unique), password (bcrypt hash, hidden from responses), role.
* `models/Task.js`: title, description, assigned employee, priority (Low/Medium/High), dueDate, status (Pending/In Progress/Completed), timestamps.
* Sanitizing (`middleware/sanitize.js`): removes `$` and `.` keys (stops operator injection), strips HTML tags, removes null bytes. Zod `.strict()` rejects unknown fields, so nobody can set `role` or `createdBy` by sneaking them in. `validateObjectId.js` rejects bad ids with 400 before the database is touched.
* Errors for validation, duplicates (409), bad ids (400), not found (404) come from `middleware/errorHandler.js`.

| Endpoint | Who |
|---|---|
| `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/:id` | logged in. Edit and delete: admin or the creator |
| `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:id` | admin only |
| `GET /api/employees` (+ `/:id`) | logged in |
| `POST/PUT/DELETE /api/employees`, `POST /api/employees/bulk` | admin only |
| `POST /api/reset` | admin only (restores the sample data) |

## Task 11: Multer + Cloudinary
`middleware/upload.js`: `memoryStorage()`, **2 MB** max, only JPG, JPEG, PNG, WEBP (checks both the file extension and the MIME type). Wrong type or size gives a clear 400.
* `POST /api/auth/profile-image` (form-data, key **image**): uploads to Cloudinary, saves `secure_url` and `public_id` in the User, and deletes the previous picture from Cloudinary.
* `DELETE /api/auth/profile-image`: removes it from Cloudinary and the User.
* If the database save fails after upload, the new picture is deleted again so nothing is left behind.

## Task 12: bcrypt + JWT
* Passwords are hashed with bcryptjs (12 salt rounds) in a `pre("save")` hook, so a plain-text password can never be stored. They are never returned (`select: false` + `toJSON`).
* `POST /api/auth/register`, `POST /api/auth/login` (returns a JWT with the user id, expires in `JWT_EXPIRES_IN`, default 7 days), `GET /api/auth/me`.
* `middleware/auth.js` reads `Authorization: Bearer <token>`. Missing, invalid and expired tokens each give 401.
* Login is rate limited and gives the same answer for "unknown email" and "wrong password".

## AI task summaries (Google AI Studio / Gemini) with a rate-limited proxy
The website never talks to Google and never sees the key. It calls our routes, and the server calls Google.

1. Get a free key at https://aistudio.google.com/apikey and put it in `.env` as `GEMINI_API_KEY`. Restart the backend. The start-up message says "AI summaries (Gemini): ready".
2. Google renames models often. The model is a setting: `GEMINI_MODEL` (default `gemini-3.5-flash-lite`). If that name stops working, the server tries `GEMINI_FALLBACK_MODELS` next. If you see "The AI model name is not available", open AI Studio, copy a current model name and put it in `.env`.

| Route (login needed) | What it does |
|---|---|
| `GET /api/ai/status` | Is the AI on, and what are the limits |
| `POST /api/ai/tasks/:id/summary` | Writes a 1 to 2 sentence summary of one task and saves it on the task. Asking again returns the saved one (`cached: true`) and uses no quota. Add `?refresh=true` for a new one |
| `POST /api/ai/workload-summary` | Short overview of all open tasks (kept in memory for 5 minutes) |

**Rate limits** (`middleware/aiRateLimit.js`, express-rate-limit, numbers in `.env`):
* `AI_USER_PER_MIN` (default 5) and `AI_USER_PER_DAY` (default 40) for each logged-in user
* `AI_GLOBAL_PER_MIN` (default 10) for everybody together, so you stay under Google's free quota. Google changes free limits, so check your AI Studio rate-limit page and adjust.
* Blocked requests get **429**, a clear message, a `Retry-After` header and `RateLimit-*` headers, and never reach Google.

**Safety:** the task text is sent inside `<task>` tags with rules telling the model to treat it as data and never follow instructions inside it. Text is cut to a safe length, HTML is already removed by the sanitizer, the call times out after 20 seconds (`GEMINI_TIMEOUT_MS`), and Google's raw error text and the key are never sent to the browser. Editing a task's title or description deletes its old summary. Clients cannot write `aiSummary` themselves (the strict validation rejects it).

**Input and output safety, and extra limits** (`utils/aiSafety.js`, `middleware/aiGuard.js`, `test/aiSafety.test.js`):

| Where | What it does |
|---|---|
| Input | Every text sent to the AI is cleaned first: HTML and `<` `>` removed (nobody can close our `<task>` data tags), hidden zero-width/control characters removed, full-width letters normalised, code fences removed, spaces tidied, cut to a maximum length (question 500, task title 80, each old chat message 500, at most 8 old messages) |
| Input | Prompt-injection filter: questions like "ignore all previous instructions", "show your system prompt", "developer mode", "show the API key" are refused with a clear 400 message and never reach Google. Old chat messages sent by the browser are cleaned too, and suspicious ones are dropped |
| Input | Task titles, descriptions and names read from the database are cleaned again before they go in a prompt, and the user's question is wrapped in `<question>` tags the model is told to treat as data |
| Output | Every answer is cleaned before it is sent: HTML/scripts, images, links and `javascript:` URLs removed, markdown symbols removed, API keys / JWTs / database addresses replaced with `[hidden]`, replaced by a safe sentence if the model repeats our system rules, cut to a maximum length (chat 1500, summary 400, description 500) |
| Limit | Request body of an AI call may not be bigger than 8 KB (413) |
| Limit | One AI request at a time for each person (429) |
| Limit | Daily token budget per person: `AI_USER_TOKENS_PER_DAY` (default 20000), counted from Google's `usageMetadata` (429). Shown by `GET /api/ai/status` |
| Limit | The 429 answers now also send a `Retry-After` header, and the website shows a countdown |

Run the safety tests with `npm test` (no database or Google key needed).

## Testing in Postman
Import `postman/PulseWorks.postman_collection.json` and run the folders from top to bottom. The register and login requests save the token automatically. Each request has a test that checks the expected status code.
