import axios from "axios";

// ---- Our own backend (pulseworks-backend: Express + MongoDB Atlas) ----
// The address comes from the .env file (VITE_API_URL). The backend only accepts this website's address (CORS).
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");
// withCredentials: the browser sends the HttpOnly login cookie. JavaScript never sees the token.
export const db = axios.create({ baseURL: API_URL, timeout: 30000, withCredentials: true });

db.interceptors.response.use(
  (r) => r,
  (err) => {
    const isAuthForm = /^\/auth\/(login|register|password)/.test(err.config?.url || "");
    // The login cookie is old or invalid: log out everywhere in the app
    if (err.response?.status === 401 && !isAuthForm && !/^\/auth\/(me|logout)/.test(err.config?.url || "")) {
      window.dispatchEvent(new Event("pulseworks:logout"));
    }
    err.friendlyMessage =
      err.response?.data?.message ||
      (err.code === "ECONNABORTED"
        ? "The request timed out. Please try again."
        : err.response
        ? "Something went wrong on the server. Please try again."
        : "Can't reach the server. Is the backend running?");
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
