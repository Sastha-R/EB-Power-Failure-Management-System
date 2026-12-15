function decodeClaims(token) {
  try {
    return JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
  } catch {
    return null;
  }
}
function setFormBusy(form, busy) {
  const button = form.querySelector('[type="submit"]');
  if (!button) return;
  button.disabled = busy;
  button.dataset.original ||= button.innerHTML;
  button.innerHTML = busy
    ? '<span class="spinner-border spinner-border-sm me-2"></span>Please wait'
    : button.dataset.original;
}
function authToast(message, type = "error") {
  const container = document.querySelector("#authToastContainer");
  const toastElement = document.createElement("div");
  toastElement.className = `toast auth-toast auth-toast--${type}`;
  toastElement.setAttribute("role", type === "error" ? "alert" : "status");
  toastElement.setAttribute("aria-live", "assertive");
  toastElement.setAttribute("aria-atomic", "true");

  const content = document.createElement("div");
  content.className = "d-flex align-items-start";
  const text = document.createElement("div");
  text.className = "toast-body";
  text.textContent = message;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "btn-close ms-auto me-2 mt-2";
  close.setAttribute("data-bs-dismiss", "toast");
  close.setAttribute("aria-label", "Close");
  content.append(text, close);
  toastElement.append(content);
  container.append(toastElement);

  const toast = new bootstrap.Toast(toastElement, {
    delay: type === "success" ? 1700 : 4000,
  });
  const dismissed = new Promise((resolve) => {
    toastElement.addEventListener(
      "hidden.bs.toast",
      () => {
        toastElement.remove();
        resolve();
      },
      { once: true },
    );
  });
  toast.show();
  return dismissed;
}
function authFieldMessage(field) {
  const labels = {
    username: "Username",
    email: "Email address",
    password: "Password",
    phone_number: "Phone number",
    door_no: "Door / house number",
    street: "Street",
    district: "District",
    pincode: "PIN code",
  };
  const label =
    labels[field.name] || field.labels?.[0]?.textContent.trim() || "This field";

  if (field.validity.valueMissing) {
    if (field.name === "email") return "Please enter your email address.";
    if (field.name === "password") return "Password is required.";
    if (field.name === "phone_number") return "Please enter your phone number.";
    if (field.name === "username") return "Please enter your username.";
    return `${label} is required.`;
  }
  if (field.validity.typeMismatch && field.type === "email")
    return "Please enter a valid email address.";
  if (field.validity.patternMismatch && field.name === "phone_number")
    return "Please enter a valid phone number.";
  if (field.validity.patternMismatch && field.name === "pincode")
    return "Please enter a valid PIN code.";
  if (field.validity.tooShort && field.name === "password")
    return "Password must contain at least 8 characters.";
  if (field.validity.tooShort && field.name === "username")
    return "Username must contain at least 3 characters.";
  if (field.validity.tooLong) return `${label} is too long.`;
  return field.validationMessage || `Please enter a valid ${label.toLowerCase()}.`;
}
function validateAuthForm(form) {
  const invalidFields = [...form.elements].filter(
    (field) => field.willValidate && !field.validity.valid,
  );
  const shownFields = new Set();
  invalidFields.forEach((field) => {
    if (shownFields.has(field.name)) return;
    shownFields.add(field.name);
    authToast(authFieldMessage(field), "warning");
  });
  return invalidFields.length === 0;
}
function authErrorMessage(error) {
  return error instanceof ApiError
    ? error.message
    : error instanceof Error
      ? error.message
      : "Unable to connect to the service. Please try again.";
}
document.addEventListener("DOMContentLoaded", () => {
  const login = document.querySelector("#loginForm");
  const signup = document.querySelector("#signupForm");
  if (login) login.noValidate = true;
  if (signup) signup.noValidate = true;
  login?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateAuthForm(login)) return;
    setFormBusy(login, true);
    try {
      const fields = new FormData(login);
      const body = new URLSearchParams({
        username: fields.get("email"),
        password: fields.get("password"),
      });
      const response = await api.post("/auth/login", body, {
        auth: false,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      const claims = decodeClaims(response.access_token);
      const role = claims?.user_type === "customer" ? "customer" : claims?.role;
      if (!role || !["admin", "customer", "lineman"].includes(role))
        throw new Error("The account role could not be identified.");
      sessionStorage.setItem("eb_access_token", response.access_token);
      sessionStorage.setItem("eb_refresh_token", response.refresh_token);
      sessionStorage.setItem(
        "eb_user",
        JSON.stringify({ role, id: Number(claims.sub) }),
      );
      await authToast("Welcome back. You are signed in.", "success");
      location.href = "pages/dashboard.html";
    } catch (error) {
      authToast(authErrorMessage(error), "error");
    } finally {
      setFormBusy(login, false);
    }
  });
  signup?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateAuthForm(signup)) return;
    setFormBusy(signup, true);
    try {
      const data = Object.fromEntries(new FormData(signup));
      await api.post("/customers/", data, { auth: false });
      signup.reset();
      bootstrap.Modal.getOrCreateInstance(
        document.querySelector("#signupModal"),
      ).hide();
      await authToast(
        "Your customer account has been created. Sign in to continue.",
        "success",
      );
      bootstrap.Modal.getOrCreateInstance(
        document.querySelector("#loginModal"),
      ).show();
    } catch (error) {
      authToast(authErrorMessage(error), "error");
    } finally {
      setFormBusy(signup, false);
    }
  });
});
