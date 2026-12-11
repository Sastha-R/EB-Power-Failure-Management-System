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
document.addEventListener("DOMContentLoaded", () => {
  const login = document.querySelector("#loginForm");
  const signup = document.querySelector("#signupForm");
  login?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!login.reportValidity()) return;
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
      await showSuccess("Welcome back. You are signed in.");
      location.href = "pages/dashboard.html";
    } catch (error) {
      showError(error);
    } finally {
      setFormBusy(login, false);
    }
  });
  signup?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!signup.reportValidity()) return;
    setFormBusy(signup, true);
    try {
      const data = Object.fromEntries(new FormData(signup));
      await api.post("/customers/", data, { auth: false });
      signup.reset();
      bootstrap.Modal.getOrCreateInstance(
        document.querySelector("#signupModal"),
      ).hide();
      await showSuccess(
        "Your customer account has been created. Sign in to continue.",
      );
      bootstrap.Modal.getOrCreateInstance(
        document.querySelector("#loginModal"),
      ).show();
    } catch (error) {
      showError(error);
    } finally {
      setFormBusy(signup, false);
    }
  });
});
