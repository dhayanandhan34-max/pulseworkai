import axios from "axios";

// ---- Login token, kept in the browser so you stay logged in after a refresh ----
export const tokenStore = {
  get: () => { try { return localStorage.getItem("pulseworks_token"); } catch { return null; } },
  set: (t) => { try { localStorage.setItem("pulseworks_token", t); } catch { /* ignore */ } },
  clear: () => { try { localStorage.removeItem("pulseworks_token"); } catch { /* ignore */ } },
};

// ---- Our own backend (pulseworks-backend: Express + MongoDB Atlas) ----
// The address comes from the .env file (VITE_API_URL). The backend only accepts this website's address (CORS).
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const db = axios.create({ baseURL: API_URL, timeout: 30000 });

db.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

db.interceptors.response.use(
  (r) => r,
  (err) => {
    const isAuthForm = /^\/auth\/(login|register|password)/.test(err.config?.url || "");
    // The token is old or invalid: log out everywhere in the app
    if (err.response?.status === 401 && !isAuthForm) {
      tokenStore.clear();
      window.dispatchEvent(new Event("pulseworks:logout"));
    }
    err.friendlyMessage =
      err.response?.data?.message ||
      (err.response ? "Something went wrong on the server. Please try again." : "Can't reach the server. Is the backend running?");
    return Promise.reject(err);
  }
);

// ---- Free public demo server (Task 6: Axios + Mock API) ----
export const mockApi = axios.create({ baseURL: "https://jsonplaceholder.typicode.com", timeout: 8000 });
mockApi.interceptors.response.use(
  (res) => res,
  (err) => {
    err.friendlyMessage =
      err.code === "ECONNABORTED"
        ? "The server is taking too long. Please try again."
        : err.response
        ? `Something went wrong on the server (code ${err.response.status}). Please try again.`
        : "Can't connect. Please check your internet.";
    return Promise.reject(err);
  }
);

// Pictures need multipart form data. Everything else is plain JSON.
// The backend expects the picture in a form field called "image".
export function buildBody(fields, file, removeImage) {
  if (!file && !removeImage) return fields;
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => v !== undefined && v !== null && form.append(k, v));
  if (file) form.append("image", file);
  if (removeImage) form.append("removeImage", "true");
  return form;
}
