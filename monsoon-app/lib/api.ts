const configuredApiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:5000";
export const API_BASE_URL = configuredApiBase.replace(/\/$/, "");

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function backendUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return apiUrl(path);
}
