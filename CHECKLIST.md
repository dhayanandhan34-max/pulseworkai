# Requirement checklist

Every item from the task list, and where it lives. "Tested" means I ran it against a real MongoDB while building this.

## Frontend: PulseWorks-AI
| Task | Requirement | Where | Status |
|---|---|---|---|
| 1 | Git repo, remote, .gitignore, push | `.gitignore` included. Commands in `GIT_GUIDE.md` | You run `git push` (needs your GitHub login) |
| 1 | Reusable System Banner: app name, environment, status, live date/time, message per status | `src/components/SystemBanner.jsx`, `src/hooks/useSystemStatus.js`, used in all 3 layouts | Done, tested |
| 2 | Landing: navbar with logo + menu, hero, features, Login and Register buttons | `pages/Landing.jsx`, `layouts/PublicLayout.jsx` | Done, tested |
| 2 | Login: email, password, Login button, Forgot Password link, link to Register | `pages/Login.jsx`, `pages/ForgotPassword.jsx` | Done, tested |
| 2 | Register: full name, email, password, confirm password, Create Account, link to Login | `pages/Register.jsx` | Done, tested |
| 2 | shadcn/ui Card, Input, Button, Label + Tailwind, responsive | `components/ui/*`, `components.json` | Done |
| 3 | Create Task form with React Hook Form (register, handleSubmit), 6 fields, data printed to console | `components/TaskForm.jsx`, `pages/CreateTask.jsx` | Done, tested |
| 4 | Zod schema + zodResolver, error messages, blocks submit | `lib/schemas.js`, `components/TaskForm.jsx` | Done, tested |
| 5 | React Router DOM, no page refresh, consistent layouts | `App.jsx`, `layouts/*` | Done, tested |
| 6 | Axios + mock API, loading and error states | `services/http.js`, `services/mockService.js`, `hooks/useFetch.js`, Dashboard + Team pages | Done (error state tested offline) |
| 7 | Dashboard, task list, task details, task edit, team, profile, accounts; services folder; responsive | `pages/*`, `services/*` | Done, tested |
| 10 | Axios to backend, real data from MongoDB, Create/Read/Update/Delete for tasks and users, loading + error handling | `context/*`, `services/*`, `pages/Tasks.jsx`, `pages/Accounts.jsx` | Done, tested |

## Backend: pulseworks-backend
| Task | Requirement | Where | Status |
|---|---|---|---|
| 8 | Folders for routes, controllers, middleware, config | project root | Done |
| 8 | Employee API on an in-memory array | `routes/demoEmployeeRoutes.js`, `controllers/demoEmployeeController.js` | Done, tested |
| 8 | `config/helmetConfig.js` applied to the app | `config/helmetConfig.js`, `app.js` | Done, tested |
| 8 | `config/corsConfig.js`: authorized origin, GET/POST/PUT/DELETE only, allowed headers, before routes | `config/corsConfig.js`, `app.js` | Done, tested |
| 8 | Postman + browser CORS tests | `postman/`, `cors-test/index.html` | Ready to run |
| 9 | Atlas + Mongoose, `.env`, database `pulseworksDB` | `config/db.js`, `.env.example` | Done, tested |
| 9 | Task schema (all 6 fields, timestamps) | `models/Task.js` | Done, tested |
| 9 | User schema (full name, email unique, password hashed, role) | `models/User.js` | Done, tested |
| 9 | Task CRUD `/api/tasks`, User CRUD `/api/users` | `routes/`, `controllers/` | Done, tested |
| 9 | Validation, sanitizing, no operator injection, ObjectId check, no unauthorized fields, no password in responses, error handling | `validators/schemas.js`, `middleware/sanitize.js`, `validateObjectId.js`, `errorHandler.js` | Done, tested |
| 11 | Multer memoryStorage, 2 MB, JPG/JPEG/PNG/WEBP, extension + MIME check, size and type errors | `middleware/upload.js`, `middleware/errorHandler.js` | Done, tested |
| 11 | Cloudinary via env vars, upload, secure_url + public_id in User, upload + delete APIs, old image deleted | `config/cloudinary.js`, `utils/cloudinaryHelpers.js`, `controllers/authController.js` | Done. Rejections tested. The final upload to Cloudinary needs your keys |
| 12 | bcrypt hashing (12 rounds), compare on login, never returned | `models/User.js`, `controllers/authController.js` | Done, tested |
| 12 | JWT with user id, expiry, secret in env, Bearer middleware, protected routes | `middleware/auth.js` | Done, tested |
| 12 | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | `routes/authRoutes.js` | Done, tested |
| all | `.env` excluded from GitHub | `.gitignore` in both projects | Done |

## Extra feature: AI task summaries
| Requirement | Where | Status |
|---|---|---|
| Backend proxy to Google AI Studio (Gemini), key only in `.env` | `config/gemini.js`, `utils/geminiClient.js`, `routes/aiRoutes.js`, `controllers/aiController.js` | Done. Tested with a fake Google server (request format, key header, fallbacks, errors, timeout, key never leaked) |
| Rate limited: per user per minute, per user per day, and global | `middleware/aiRateLimit.js` | Done, tested (429 + Retry-After, blocked requests never reach Google) |
| Auto summarize a task, saved in the database, cached, cleared when the text changes | `AiSummary.jsx`, `models/Task.js`, `controllers/taskController.js` | Done, tested in the browser flow |
| Workload overview on the dashboard | `AiWorkloadCard.jsx` | Done, tested |
| Input sanitisation: clean, length-limit and injection-filter everything sent to the AI | `utils/aiSafety.js`, `controllers/aiController.js`, `src/lib/aiSafe.js` | Done, tested (`npm test`) |
| Output sanitisation: strip HTML, links, markdown, secrets and leaked rules; length limit | `utils/aiSafety.js` | Done, tested (`npm test`) |
| Extra limits: 8 KB body, one request at a time, daily token budget, Retry-After + countdown on the website | `middleware/aiGuard.js`, `src/hooks/useCooldown.js`, `AiAssistant.jsx`, `TaskForm.jsx` | Done, guard logic tested |
| Real call to Google with your key | needs your `GEMINI_API_KEY` | You test this once (I cannot reach Google from here) |

## Things only you can do
1. Run the `git push` steps (they need your GitHub account).
2. Add your `GEMINI_API_KEY` (free from https://aistudio.google.com/apikey), open a task, and the AI summary appears.
3. Add your Cloudinary keys to `.env`, then upload a picture on the Profile page to see it appear in Cloudinary and MongoDB.

## Redesign and AI assistant (latest changes)
| What | Where |
|---|---|
| Real-photo landing page: hero photo with a clickable task card, feature tabs, AI assistant demo, 3 steps, closing banner | `src/pages/Landing.jsx`, `src/layouts/PublicLayout.jsx` |
| Login and Register with a real photo, show/hide password | `src/layouts/AuthLayout.jsx`, `src/components/PasswordInput.jsx` |
| Dashboard with photo welcome banner and icon stat cards. The "Online" test dropdown is removed | `src/pages/Dashboard.jsx` |
| System Banner now shows as a top strip only when something is wrong, and as one quiet footer line otherwise (Task 1 still met) | `src/components/SystemBanner.jsx` |
| Photo links in one file. Swap in your own pictures here | `src/lib/photos.js` |
| New colours and font | `tailwind.config.js`, `src/index.css` |
| AI assistant chat (floating "Ask AI" button on every app page) | `src/components/AiAssistant.jsx`, `POST /api/ai/chat` |
| "Write it for me" button on the task form | `src/components/TaskForm.jsx`, `POST /api/ai/describe` |
| Both AI routes need login, are rate limited, and the Gemini key stays on the server | `routes/aiRoutes.js`, `controllers/aiController.js` |

## Tasks 13, 14, 15 and 16 (added)
| Task | Requirement | Where |
|---|---|---|
| 13 | JWT in HttpOnly cookie (`httpOnly`, `secure`, `sameSite`, `maxAge`), `cookie-parser`, logout clears the cookie | `middleware/auth.js`, `controllers/authController.js`, `app.js` |
| 13 | Roles Admin / Manager / Employee, reusable `authorize(...roles)`, 401 and 403 answers | `models/User.js`, `middleware/auth.js`, all `routes/*` |
| 13 | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/users` (admin), role-based `GET/POST/PUT/DELETE /api/tasks` | `routes/` |
| 14 | Gemini proxy `POST /api/ai/summarize`, `express-rate-limit`, JWT protection, frontend AI Task Auto-Summarizer | `routes/aiRoutes.js`, `controllers/aiController.js`, `middleware/aiRateLimit.js`, `components/AiAutoSummarizer.jsx`, `components/AiSummary.jsx` |
| 15 | User management: CRUD, roles, search, role/status filter, pagination, activate/deactivate (`PUT /api/users/:id/status`) | `controllers/userController.js`, `pages/Accounts.jsx` |
| 15 | Team management: create, leader, add/remove members, view team details & linked projects, no duplicate members | `models/Team.js`, `controllers/teamController.js`, `pages/Teams.jsx` |
| 15 | Project management: dates, manager, teams, 4 statuses, progress from tasks | `models/Project.js`, `controllers/projectController.js`, `pages/Projects.jsx` |
| 15 | Task management: project/team assignee, In Review status, employees update own status, search/filter/pagination, comments | `models/Task.js`, `controllers/taskController.js`, `pages/Tasks.jsx` |
| 15 | Role-based dashboard (`GET /api/dashboard`) | `controllers/dashboardController.js`, `pages/Dashboard.jsx` |
| 15 | Protected routes + role-based menu | `App.jsx`, `ProtectedRoute.jsx`, `AppLayout.jsx` |
| 16 | Socket.IO on the Express server, login through the same HttpOnly cookie | `socket.js`, `server.js` |
| 16 | Activity model, targeted broadcast to rooms (`user:<id>`, `role:<role>`, `team:<id>`), task team members notified, de-duplicated recipients | `models/Activity.js`, `utils/activity.js`, `controllers/taskController.js` |
| 16 | `GET /api/activities`, `GET /api/notifications`, mark read | `controllers/activityController.js` |
| 16 | Activity Feed + Notification bell, live updates, sockets close on logout | `ActivityFeed.jsx`, `NotificationBell.jsx`, `context/RealtimeContext.jsx` |

## Tasks 17 and 18 (added)
| Task | Requirement | Where |
|---|---|---|
| 17 | Jest + Supertest + MongoDB Memory Server + Mocked Cloudinary tests for Auth & Admin User CRUD | `pulseworks-backend/jest.config.js`, `pulseworks-backend/__tests__/*` |
| 17 | Dependency security audit (`npm audit`, `npm audit fix`, documented unresolved advisories) | `pulseworks-backend/SECURITY_AUDIT.md` |
| 18 | Production deployment config for Vercel + Render + MongoDB Atlas, HTTPS enforcement, CORS, `Secure` + `SameSite=None` cookies, Socket.IO | `PulseWorks-AI/vercel.json`, `pulseworks-backend/render.yaml`, `pulseworks-backend/app.js`, `pulseworks-backend/middleware/auth.js`, `DEPLOYMENT.md` |

**Not run here:** this environment had no internet, so `npm install`, the build and a live MongoDB test were not possible. All files pass a syntax check and all imports were verified. Run the steps in `README.md` and report any error message.

- [x] **Task 19 — CI/CD Pipeline (GitHub Actions + Jest + Snyk):** `.github/workflows/ci.yml` (monorepo + `pulseworks-backend/.github/workflows/ci.yml` + `PulseWorks-AI/.github/workflows/ci.yml`) running Jest, Node unit tests, Vitest, Vite build, and Snyk security scans (`SNYK_TOKEN` secret).
- [x] **Task 20 — Document Q&A (Pinecone RAG + Tenant Filtering):** PDF upload (`POST /api/files/upload`), listing (`GET /api/files`), deletion (`DELETE /api/files/:id`), and tenant-isolated Pinecone RAG Q&A (`POST /api/document-qa/ask`), plus frontend `Documents` page (`/app/documents`), Jest + Supertest + Vitest tests, and Postman collection endpoints.
