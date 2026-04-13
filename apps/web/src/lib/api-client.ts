import { clearAccessToken, getAccessToken } from "@/lib/auth";

const getApiBase = () => (import.meta as any).env?.VITE_API_URL ?? "http://localhost:3000";

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(`${getApiBase()}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (response.status === 401) {
    clearAccessToken();
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "No se pudo completar la operacion");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function getApiUrl(path: string) {
  return `${getApiBase()}${path}`;
}
