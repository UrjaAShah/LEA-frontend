// Empty string → relative URLs (/api/...) that work on any host.
// In dev, Vite proxies /api/* to the backend (see vite.config.ts).
// Override with VITE_API_BASE_URL if the backend is on a different host entirely.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export default API_BASE_URL;
