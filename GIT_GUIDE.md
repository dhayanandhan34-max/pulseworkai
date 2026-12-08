# Putting the projects on GitHub (Task 1 and every submission)

Do this once for **each** folder (`PulseWorks-AI` and `pulseworks-backend`).

1. On github.com click **New repository**. Use the name given to you. Do **not** tick "Add a README".
2. In VS Code open the terminal inside the project folder and run:
```bash
git init
git add .
git commit -m "Initial project structure"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```
3. The `.gitignore` file is already included. It keeps `node_modules`, `dist` and your secret `.env` file off GitHub.
   Check with `git status` before the first commit: you must **not** see `.env` in the list. `.env.example` is fine.
4. After every change:
```bash
git add .
git commit -m "Describe what you changed"
git push
```

## Suggested commit messages (one per task)
```
Task 1: set up repository and add dynamic System Banner
Task 2: add landing, login and registration pages
Task 3: add create task form with React Hook Form
Task 4: add Zod validation to the task form
Task 5: add routing with React Router DOM
Task 6: add Axios and mock API integration
Task 7: complete remaining pages and services structure
Task 10: connect frontend to backend APIs
```
Backend repository:
```
Task 8: add Express API, Helmet and CORS config
Task 9: add MongoDB Atlas, schemas and sanitized CRUD
Task 11: add Multer validation and Cloudinary upload
Task 12: add bcrypt password hashing and JWT authentication
Extra: add AI task summaries with a rate-limited Gemini proxy
```

## If you ever pushed a secret by mistake
Change that password or key right away (MongoDB user password, Cloudinary secret, JWT_SECRET). Deleting the file later does not remove it from GitHub history.
