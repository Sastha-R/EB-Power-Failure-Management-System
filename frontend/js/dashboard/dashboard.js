async function loadView(view) {
  activeView = view;
  switch (view) {
    case "employees":
      return loadEmployees();
    case "customers":
      return loadCustomers();
    case "repairs":
      return loadRepairs();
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
        setStats([]);
        if (user.role === "admin") {
          const params = new URLSearchParams({
            skip: String(complaintPage * pageSize),
            limit: String(pageSize),
          });
          Object.entries(complaintFilters).forEach(([key, value]) => {
            if (value !== "") params.set(key, value);
          });
          const [page, employees] = await Promise.all([
            api.getPage(`/complaints/?${params}`),
            api.get("/employees/?limit=100&offset=0&role=LINEMAN&is_active=true"),
          ]);
          complaintsCache = page.data;
          $("#workspace").innerHTML = complaintTable(
            complaintsCache,
            true,
            "Complaint register",
            false,
            {
              tools: complaintFilterControls(employees),
              pagination: pageControls("complaints", page.total, complaintPage),
            },
          );
        } else {
          complaintsCache = await api.get(
            user.role === "customer" ? "/complaints/my" : "/complaints/assigned",
          );
          const filters = user.role === "customer"
            ? customerComplaintFilters
            : linemanComplaintFilters;
          const filteredComplaints = filterComplaintRows(complaintsCache, filters);
          $("#workspace").innerHTML = complaintTable(
            filteredComplaints,
            false,
            "Complaint register",
            user.role === "lineman",
            {
              tools: personalComplaintFilterControls(user.role) +
                (user.role === "customer"
                  ? '<button class="btn btn-sm btn-primary" data-action="new-complaint"><i class="bi bi-plus-lg me-1"></i>New complaint</button>'
                  : ""),
            },
          );
        }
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
        `<a href="#${view}" class="side-link ${view === activeView ? "active" : ""}" ` +
          `data-view="${view}"><i class="bi bi-${icon}"></i>${esc(label)}</a>`,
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
  $("#logoutBtn").addEventListener("click", async () => {
    const answer = await confirmAction("Are you sure you want to sign out?");
    if (!answer.isConfirmed) return;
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
        if (kind === "repair-detail") {
          const item = repairsCache.find((repair) => repair.id === Number(id));
          if (item) repairDetail(item);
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
      else if (page.dataset.page === "customers")
        customerPage = Math.max(0, customerPage + delta);
      else if (page.dataset.page === "complaints")
        complaintPage = Math.max(0, complaintPage + delta);
      else if (page.dataset.page === "repairs")
        repairPage = Math.max(0, repairPage + delta);
      await loadView(page.dataset.page);
    }
  });
  document.addEventListener("change", (event) => {
    const form = event.target.closest("[data-filter-form]");
    if (!form) return;
    const pages = {
      employees: () => (employeePage = 0),
      customers: () => (customerPage = 0),
      complaints: () => (complaintPage = 0),
      repairs: () => (repairPage = 0),
    };
    pages[form.dataset.filterForm]?.();
  });
  document.addEventListener("input", (event) => {
    const form = event.target.closest("[data-filter-form]");
    if (!form) return;
    const pages = {
      employees: () => (employeePage = 0),
      customers: () => (customerPage = 0),
      complaints: () => (complaintPage = 0),
      repairs: () => (repairPage = 0),
    };
    pages[form.dataset.filterForm]?.();
  });
  document.addEventListener("submit", async (event) => {
    const form = event.target.closest("[data-filter-form]");
    if (!form) return;
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    const type = form.dataset.filterForm;
    if (type === "employees") employeeFilters = values;
    if (type === "customers") customerFilters = values;
    if (type === "complaints") complaintFilters = values;
    if (type === "repairs") repairFilters = values;
    if (type === "customer-complaints") customerComplaintFilters = values;
    if (type === "lineman-complaints") linemanComplaintFilters = values;
    await loadView(type.endsWith("-complaints") ? "complaints" : type);
  });
});
