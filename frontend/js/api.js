const API_BASE_URL = "http://127.0.0.1:8000";

class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

function validationMessage(errors) {
  if (!Array.isArray(errors)) return "";
  return errors
    .map(
      (item) =>
        `${Array.isArray(item.loc) ? item.loc.slice(1).join(" → ") : "Field"}: ${item.msg || "Invalid value"}`,
    )
    .join("\n");
}

function showError(error) {
  const message =
    error instanceof ApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : "Unable to connect to the service. Please try again.";
  if (window.Swal)
    Swal.fire({ icon: "error", title: "Request failed", text: message });
  else window.alert(message);
}
function showSuccess(message) {
  return Swal.fire({
    icon: "success",
    title: "Done",
    text: message,
    timer: 1700,
    showConfirmButton: false,
  });
}
function confirmAction(message) {
  return Swal.fire({
    icon: "warning",
    title: "Are you sure?",
    text: message,
    showCancelButton: true,
    confirmButtonText: "Continue",
    confirmButtonColor: "#b42318",
  });
}

async function apiRequest(
  path,
  { method = "GET", body, auth = true, headers = {}, includeMeta = false } = {},
) {
  const token = auth ? sessionStorage.getItem("eb_access_token") : null;
  const requestHeaders = { ...headers };
  if (token) requestHeaders.Authorization = `Bearer ${token}`;
  if (
    body !== undefined &&
    !(body instanceof FormData) &&
    !(body instanceof URLSearchParams)
  )
    requestHeaders["Content-Type"] ||= "application/json";
  const encodedBody =
    body instanceof FormData
      ? body
      : body instanceof URLSearchParams
        ? body.toString()
        : body === undefined
          ? undefined
          : JSON.stringify(body);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: encodedBody,
  });
  if (response.status === 401 && auth && !path.startsWith("/auth/")) {
    const refreshed = await refreshToken();
    if (refreshed)
      return apiRequest(path, { method, body, auth, headers, includeMeta });
    clearAuth();
    if (location.pathname.endsWith("dashboard.html"))
      location.href = "index.html";
  }
  const raw = await response.text();
  let payload = null;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = raw;
  }
  if (!response.ok) {
    const message =
      (response.status === 422 ? validationMessage(payload?.errors) : "") ||
      payload?.message ||
      (typeof payload?.detail === "string"
        ? payload.detail
        : "The request could not be completed.");
    throw new ApiError(
      message || "The request could not be completed.",
      response.status,
      payload,
    );
  }
  return includeMeta
    ? {
        data: payload,
        total: Number(response.headers.get("X-Total-Count") ?? payload.length),
      }
    : payload;
}
async function refreshToken() {
  const refresh = sessionStorage.getItem("eb_refresh_token");
  if (!refresh) return false;
  try {
    const data = await apiRequest("/auth/refresh", {
      method: "POST",
      auth: false,
      body: { refresh_token: refresh },
    });
    sessionStorage.setItem("eb_access_token", data.access_token);
    return true;
  } catch {
    return false;
  }
}
function clearAuth() {
  ["eb_access_token", "eb_refresh_token", "eb_user"].forEach((key) =>
    sessionStorage.removeItem(key),
  );
}
const api = {
  get: (path, options) => apiRequest(path, options),
  getPage: (path, options = {}) =>
    apiRequest(path, { ...options, includeMeta: true }),
  post: (path, body, options = {}) =>
    apiRequest(path, { ...options, method: "POST", body }),
  put: (path, body, options = {}) =>
    apiRequest(path, { ...options, method: "PUT", body }),
  patch: (path, body, options = {}) =>
    apiRequest(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
  upload: (path, file) => {
    const form = new FormData();
    form.append("image", file);
    return apiRequest(path, { method: "POST", body: form });
  },
};
