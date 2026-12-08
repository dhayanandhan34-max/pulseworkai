# PulseWorks-AI (frontend)

React + Vite + Tailwind CSS + shadcn/ui style components. It talks to the **pulseworks-backend** project.

## Run
```bash
npm install
cp .env.example .env     # on Windows: copy .env.example .env
npm run dev              # http://localhost:5173
```
Start the backend first (see `../pulseworks-backend/README.md`), otherwise the top bar shows "Offline".

## Folder structure
```
src/
  assets/       illustrations
  components/   reusable parts: SystemBanner, Logo, Avatar, ImagePicker, TaskForm, FormField, ProtectedRoute, ui/ (Button, Card, Input, Label, Badge)
  context/      AuthContext (login, token), DataContext (tasks + team)
  hooks/        useFetch (loading + error handling)
  layouts/      PublicLayout, AuthLayout, AppLayout
  lib/          schemas.js (Zod rules), utils.js
  pages/        Landing, Login, Register, ForgotPassword, Dashboard, Tasks, TaskDetails, CreateTask, EditTask, Team, Profile, Accounts, NotFound
  services/     http.js (Axios), authService, taskService, employeeService, userService, mockService
```
All API calls live in `src/services`, so pages never write URLs themselves.

## Where each task is
| Task | Where |
|---|---|
| 1 System Banner | `components/SystemBanner.jsx` (app name, environment, status, live date/time, a different message and colour per status). Shown at the top of every page (public, login and app layouts). `hooks/useSystemStatus.js` checks the backend every 30 seconds. Git steps: `../GIT_GUIDE.md` |
| 2 Landing, Login, Register UI | `pages/Landing.jsx`, `Login.jsx`, `Register.jsx`, `layouts/PublicLayout.jsx`, `components/ui/*` (shadcn/ui style: Button, Card, Input, Label, Badge; `components.json` is included so `npx shadcn@latest add ...` works) |
| 3 Create Task form (React Hook Form) | `components/TaskForm.jsx` + `pages/CreateTask.jsx`. Submitted data is printed in the browser console (F12) |
| 4 Zod validation | `lib/schemas.js` with `zodResolver` in `TaskForm.jsx` |
| 5 React Router DOM | `App.jsx` |
| 6 Axios + Mock API | `services/http.js`, `services/mockService.js`, used in `pages/Dashboard.jsx` (company to-do list) and `pages/Team.jsx` (Add sample people). Loading and error states are in `hooks/useFetch.js` |
| 7 Remaining pages, backend-ready structure | Dashboard, Tasks, TaskDetails, EditTask, Team, Profile, Accounts + `services/` |
| AI summaries | `components/AiSummary.jsx` (task details page: writes a summary automatically once, then shows the saved one, "Write again" button), `components/AiWorkloadCard.jsx` (dashboard), `services/aiService.js`, `hooks/useAiStatus.js`. The browser only calls our backend, never Google |
| 10 Frontend and backend integration | `context/DataContext.jsx` -> `services/*` -> backend |
| 11, 12 on the frontend | Login/Register/Profile pages, `context/AuthContext.jsx`, `components/ImagePicker.jsx` |

## Routes
`/` landing, `/login`, `/register`, `/forgot-password`, and (login needed) `/app` dashboard, `/app/tasks`, `/app/tasks/new`, `/app/tasks/:id`, `/app/tasks/:id/edit`, `/app/team`, `/app/profile`, `/app/accounts` (admin only).

## Who can do what
| | Admin | User |
|---|---|---|
| See tasks and team | yes | yes |
| Create a task | yes | yes |
| Edit or delete a task | any task | only tasks they created |
| Add, edit or delete team people | yes | no |
| Accounts page, restore sample data | yes | no |
| Own name, photo and password | yes | yes |

The first account that registers becomes the admin.
