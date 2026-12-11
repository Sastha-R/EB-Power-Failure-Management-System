async function loadView(view) {
  activeView = view;
  switch (view) {
    case "employees":
      return loadEmployees();
    case "customers":
      return loadCustomers();
    case "repairs":
      return loadRepairs();
    case "profile":
      return loadProfile();
    case "complaints":
      setPage(
        user.role === "customer"
          ? "My complaints"
          : user.role === "lineman"
            ? "Assigned complaints"
            : "Complaints",
        roleConfig[user.role].subtitle,
        "SERVICE REQUESTS",
      );
      setLoading();
      try {
        complaintsCache = await api.get(
          user.role === "customer"
            ? "/complaints/my"
            : user.role === "lineman"
              ? "/complaints/assigned"
              : "/complaints/",
        );
        setStats([]);
        $("#workspace").innerHTML = complaintTable(
          complaintsCache,
          user.role === "admin",
          "Complaint register",
          user.role === "lineman",
        );
      } catch (error) {
        showError(error);
      }
      return;
    default:
      return loadOverview();
  }
}
function renderNavigation() {
  const config = roleConfig[user.role];
  $("#navRole").textContent = user.role[0].toUpperCase() + user.role.slice(1);
  // $("#avatar").textContent = user.role[0].toUpperCase();
  $("#sideLinks").innerHTML = config.links
    .map(
      ([view, icon, label]) =>
        `<a href="#${view}" class="side-link ${view === activeView ? "active" : ""}" data-view="${view}"><i class="bi bi-${icon}"></i>${esc(label)}</a>`,
    )
    .join("");
}
document.addEventListener("DOMContentLoaded", async () => {
  try {
    user = JSON.parse(sessionStorage.getItem("eb_user") || "null");
    if (
      !user ||
      !sessionStorage.getItem("eb_access_token") ||
      !roleConfig[user.role]
    )
      throw new Error("Please sign in to continue.");
  } catch {
    clearAuth();
    location.href = "../index.html";
    return;
  }
  renderNavigation();
  await loadOverview();
  $("#logoutBtn").addEventListener("click", () => {
    clearAuth();
    location.href = "../index.html";
  });
  $("#sidebarToggle").addEventListener("click", () =>
    $("#sidebar").classList.toggle("open"),
  );
  document.addEventListener("click", async (event) => {
    const nav = event.target.closest("[data-view]");
    if (nav) {
      event.preventDefault();
      const view = nav.dataset.view;
      if (roleConfig[user.role].links.some((link) => link[0] === view)) {
        renderNavigation();
        await loadView(view);
        renderNavigation();
        $("#sidebar").classList.remove("open");
      }
      return;
    }
    const action = event.target.closest("[data-action]");
    if (action) {
      const { action: kind, id } = action.dataset;
      try {
        if (kind === "new-complaint") newComplaint();
        if (kind === "detail") {
          const item = complaintsCache.find((c) => c.id === Number(id));
          if (item) complaintDetail(item);
        }
        if (kind === "assign") await openAssign(id);
        if (kind === "close") await closeComplaint(id);
        if (kind === "edit-complaint") editComplaint(id);
        if (kind === "complaint-image") uploadComplaintImage(id);
        if (kind === "repair") completeRepair(id);
        if (kind === "new-employee") newEmployee();
        if (kind === "deactivate-employee") await deactivate("employee", id);
        if (kind === "deactivate-customer") await deactivate("customer", id);
        if (kind === "activate-employee") await activate("employee", id);
        if (kind === "activate-customer") await activate("customer", id);
      } catch (error) {
        showError(error);
      }
      return;
    }
    const page = event.target.closest("[data-page]");
    if (page && !page.disabled) {
      const delta = page.dataset.direction === "next" ? 1 : -1;
      if (page.dataset.page === "employees")
        employeePage = Math.max(0, employeePage + delta);
      else customerPage = Math.max(0, customerPage + delta);
      await loadView(page.dataset.page);
    }
  });
});
