import axios from "axios";

const configuredBase = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(/\/$/, "");
const client = axios.create({ baseURL: configuredBase, withCredentials: true, timeout: 20000 });
let csrfToken = null;
let csrfRequest = null;

export class ApiError extends Error {
  constructor(message, status = 0, code = "NETWORK_ERROR", details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Media saved by the API follows that API's origin; bundled /images stay local. */
export function mediaUrl(value) {
  if (typeof value !== "string" || !/^\/(uploads\/|api\/v1\/admin\/media\/)/.test(value)) return value;
  if (/^https?:\/\//.test(configuredBase)) return new URL(value, configuredBase).href;
  return value;
}

function mapMedia(value) {
  if (Array.isArray(value)) return value.map(mapMedia);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key,
      ["image", "personImage", "companyLogo", "url"].includes(key) ? mediaUrl(item) : mapMedia(item),
    ]));
  }
  return value;
}

async function getCsrfToken() {
  if (csrfToken) return csrfToken;
  if (!csrfRequest) {
    csrfRequest = client.get("/auth/csrf").then(({ data }) => {
      if (!data?.data?.csrfToken) throw new ApiError("Could not establish a secure connection. Please reload.");
      csrfToken = data.data.csrfToken;
      return csrfToken;
    }).finally(() => { csrfRequest = null; });
  }
  return csrfRequest;
}

function toApiError(error) {
  if (error instanceof ApiError) return error;
  if (axios.isCancel(error)) {
    const cancelled = new Error("Request cancelled");
    cancelled.name = "AbortError";
    return cancelled;
  }
  const response = error.response;
  const payload = response?.data;
  const message = payload?.error?.message || payload?.message ||
    (error.code === "ECONNABORTED" ? "The server is taking too long. Please try again." :
      "We could not reach the server. Check your connection and try again.");
  return new ApiError(message, response?.status || 0, payload?.error?.code || error.code || "NETWORK_ERROR", payload?.error?.details);
}

/** A path is always relative to our trusted API, never a caller-provided URL. */
export async function api(path, { method = "GET", body, params, signal, ...options } = {}) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("://") || path.includes("\\")) {
    throw new ApiError("Invalid API path.", 400, "INVALID_PATH");
  }
  const unsafe = !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const token = unsafe ? await getCsrfToken() : null;
      const { data } = await client.request({
        ...options, url: path, method, data: body, params, signal,
        headers: { ...(options.headers || {}), ...(token ? { "X-CSRF-Token": token } : {}) },
      });
      if (!data || typeof data.success !== "boolean") {
        throw new ApiError("The API returned an unexpected response. Check the server configuration.", 502, "INVALID_RESPONSE");
      }
      if (!data.success) throw new ApiError(data.error?.message || "Request failed.", 400, data.error?.code, data.error?.details);
      if (data.data?.csrfToken) csrfToken = data.data.csrfToken;
      if (path === "/auth/logout" || path === "/auth/password") csrfToken = null;
      return mapMedia(data);
    } catch (rawError) {
      const error = toApiError(rawError);
      if (unsafe && attempt === 0 && error.status === 403 && error.code === "CSRF_INVALID") {
        csrfToken = null;
        continue;
      }
      if (error.status === 401 && !["/auth/login", "/auth/me"].includes(path)) {
        csrfToken = null;
        window.dispatchEvent(new Event("csf:unauthorized"));
      }
      throw error;
    }
  }
}

const apiClient = {
  get: (path, options) => api(path, { ...options, method: "GET" }),
  post: (path, body, options) => api(path, { ...options, method: "POST", body }),
  patch: (path, body, options) => api(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => api(path, { ...options, method: "DELETE" }),
};
export default apiClient;
