/**
 * Centralised API base URL.
 *
 * In production (Vercel) set NEXT_PUBLIC_API_BASE to your deployed
 * backend URL, e.g.  https://eduhub-for-production.onrender.com
 *
 * Locally it falls back to http://localhost:5000.
 */
// In the browser, use the same origin ("") so requests go to the Next.js
// server on port 3000, which proxies /api/* to the backend. This works from
// any computer, because the browser never needs to resolve the "backend" host.
// On the server side (no window), call the backend directly.
export const API_BASE =
  typeof window !== "undefined"
    ? ""
    : process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5000";
