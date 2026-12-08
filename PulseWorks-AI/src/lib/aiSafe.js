// Input cleaning for the AI features on the browser side.
// The backend cleans everything again, so this is for a better experience: the person sees exactly what will be sent.
const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

export const AI_MAX_MESSAGE = 500;

export function cleanAiText(value, max = AI_MAX_MESSAGE) {
  const s = String(value ?? "")
    .normalize("NFKC")
    .replace(INVISIBLE, "").replace(CONTROL, "")
    .replace(/<[^>]*>/g, " ").replace(/[<>]/g, "")
    .replace(/\s+/g, " ").trim();
  return s.slice(0, max).trim();
}
