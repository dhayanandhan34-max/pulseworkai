# Quick start (after the update)

## 1. Backend
```
cd pulseworks-backend
npm install            # installs the new packages: socket.io, cookie-parser, cookie
copy .env.example .env # then fill MONGO_URI and JWT_SECRET (Cloudinary / Gemini are optional)
npm run dev
```
On an EMPTY database the server creates demo accounts (password for all: `Pulse@123`):

| Role | Email |
|---|---|
| Admin | admin@pulseworks.io |
| Manager | manager@pulseworks.io |
| Employee | employee@pulseworks.io  (and nila@pulseworks.io) |

If your database already has data: old "user" accounts become "employee" automatically. Log in as your existing admin,
create a manager and employees in **Accounts**, or click **Restore the sample tasks** on the dashboard (admin) to load the demo team, project and tasks.

## 2. Frontend
```
cd PulseWorks-AI
npm install            # installs socket.io-client
npm run dev
```
Open http://localhost:5173

## 3. Demo script (2 browsers, e.g. normal + incognito)
1. Browser A: login as **manager** . Browser B: login as **employee**.
2. A: Tasks -> Add task -> assign to Evan Employee. B: the bell shows a new notification instantly (no refresh).
3. B: change the task status. A: bell + Activity feed update live.
4. A: open the task, write a comment. B gets a notification.
5. Admin: Accounts -> deactivate a user (that user is logged out and cannot log in). Teams -> add / remove members (members get notified).
6. Try as employee: `/app/accounts` redirects, no "Add task", cannot delete.

## Production note
The login cookie is `HttpOnly`. If the website and the API are on different domains set `COOKIE_SAMESITE=none`, `NODE_ENV=production` (https needed) and put the website address in `CLIENT_URL`.
Postman: after `POST /api/auth/login` Postman keeps the cookie automatically.
