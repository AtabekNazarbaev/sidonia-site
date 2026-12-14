// Запросы к API сайта.
export class ApiError extends Error {
  constructor(public code: string, public status: number, public data: any = {}) { super(code); }
}

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (import.meta.env.VITE_DEMO === "1") {
    const { mockRequest } = await import("./demo/mock");
    try { return await mockRequest(init.method ?? "GET", path, init.body ? JSON.parse(String(init.body)) : null); }
    catch (e: any) { throw new ApiError(e.code ?? "server_error", e.status ?? 500, e.data ?? {}); }
  }
  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  const r = await fetch("/api" + path, { ...init, headers, credentials: "same-origin" });
  const data: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(data.error ?? "server_error", r.status, data);
  return data as T;
}

export const api = {
  get: <T>(p: string) => req<T>(p),
  post: <T>(p: string, body: unknown) => req<T>(p, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(p: string, body: unknown) => req<T>(p, { method: "PUT", body: JSON.stringify(body) }),
  del: <T>(p: string) => req<T>(p, { method: "DELETE" }),
};

export interface Category { id: string; name_ru: string; name_kaa: string }
export interface Service {
  id: number; category_id: string; name_ru: string; name_kaa: string; desc_ru: string; desc_kaa: string;
  duration_min: number; price_from: number;
}
export interface Staff {
  id: number; name: string; category_id: string; level: "top" | "master"; title_ru: string; title_kaa: string; photo_url: string | null;
}
export interface Offer { staff_id: number; service_id: number; price: number; duration_min: number }
export interface Catalog { categories: Category[]; services: Service[]; staff: Staff[]; offers: Offer[] }
export interface Day { date: string; slots: string[] }
