function pageControls(type, count, page) {
  const totalPages = Math.ceil(count / pageSize);
  return `<div class="pagination-row"><span>Page ${count ? page + 1 : 0} of ${totalPages} · ${count} record${count === 1 ? "" : "s"}</span>` +
    `<div class="btn-group"><button class="btn btn-sm btn-outline-secondary" data-page="${type}" data-direction="prev" ${page === 0 ? "disabled" : ""}>Previous</button>` +
    `<button class="btn btn-sm btn-outline-secondary" data-page="${type}" data-direction="next" ${page + 1 >= totalPages ? "disabled" : ""}>Next</button></div></div>`;
}
function employeeFilterControls() {
  return `<form class="filter-toolbar" data-filter-form="employees"><input class="form-control form-control-sm" name="search" placeholder="Search name" value="${esc(employeeFilters.search)}">` +
    `<select class="form-select form-select-sm" name="is_active"><option value="">All statuses</option>` +
    `<option value="true" ${employeeFilters.is_active === "true" ? "selected" : ""}>Active</option>` +
    `<option value="false" ${employeeFilters.is_active === "false" ? "selected" : ""}>Inactive</option></select>` +
    `<select class="form-select form-select-sm" name="role"><option value="">All roles</option>` +
    `<option value="ADMIN" ${employeeFilters.role === "ADMIN" ? "selected" : ""}>Admin</option>` +
    `<option value="LINEMAN" ${employeeFilters.role === "LINEMAN" ? "selected" : ""}>Lineman</option></select>` +
    `<button class="btn btn-sm btn-outline-primary">Apply</button></form>`;
}
async function loadEmployees() {
  activeView = "employees";
  $("#primaryAction").innerHTML =
    '<button class="btn btn-primary" data-action="new-employee"><i class="bi bi-plus-lg me-1"></i>Add lineman</button>';
  setPage("Employees", "Manage lineman accounts and active status.", "PEOPLE");
  setLoading();
  try {
    const params = new URLSearchParams({
      limit: String(pageSize),
      offset: String(employeePage * pageSize),
    });
    Object.entries(employeeFilters).forEach(([key, value]) => {
      if (value !== "") params.set(key, value);
    });
    const page = await api.getPage(`/employees/?${params}`);
    employeesCache = page.data;
    const rows = employeesCache.map(
      (e) =>
        `<tr><td><span class="record-title">${esc(e.username)}</span><div class="small text-secondary">${esc(e.employee_code)}</div></td>` +
        `<td>${esc(e.email)}</td><td>${esc(e.phone_number)}</td><td>${esc(e.role)}</td>` +
        `<td>${e.is_active ? '<span class="status-badge status-repair_completed">Active</span>' : '<span class="status-badge">Inactive</span>'}</td>` +
        `<td>${e.is_active ? iconButton("person-slash", "Deactivate employee", "deactivate-employee", e.id) : iconButton("person-check", "Activate employee", "activate-employee", e.id)}</td></tr>`,
    );
    $("#workspace").innerHTML = tablePanel(
      "Employee directory",
      "Active and inactive employee accounts",
      ["Employee", "Email", "Phone", "Role", "Status", "Actions"],
      rows,
      {
        tools: employeeFilterControls(),
        pagination: pageControls("employees", page.total, employeePage),
        emptyTitle: "No employees found",
        emptyText: "Add a lineman account to get started.",
      },
    );
  } catch (error) {
    showError(error);
    $("#workspace").innerHTML = emptyState(
      "Unable to load employees",
      "Please try again.",
    );
  }
}
function newEmployee() {
  showModal(
    "Add lineman account",
    `${input("Username", "username", "text", "", true, 'minlength="3" maxlength="50"')}` +
      `${input("Email", "email", "email")}` +
      `${input("password", "password", "password", "", true, 'minlength="8" maxlength="100"')}` +
      `<div class="row"><div class="col-md-6">${input("Phone number", "phone_number", "tel", "", true, 'pattern="[6-9][0-9]{9}"')}</div>` +
      `<div class="col-md-6">${input("Door / house no.", "door_no", "text", "", true, 'maxlength="20"')}</div>` +
      `<div class="col-md-8">${input("Street", "street", "text", "", true, 'maxlength="150"')}</div>` +
      `<div class="col-md-4">${input("District", "district", "text", "", true, 'maxlength="100"')}</div>` +
      `<div class="col-md-6">${input("PIN code", "pincode", "text", "", true, 'pattern="[1-9][0-9]{5}"')}</div></div>` +
      `<p class="small text-secondary mb-0">New employee accounts are created with the lineman role by the existing API.</p>`,
    "Create employee",
    async (data) => {
      const body = Object.fromEntries(
        [
          "username",
          "email",
          "password",
          "phone_number",
          "door_no",
          "street",
          "district",
          "pincode",
        ].map((k) => [k, data.get(k)]),
      );
      await api.post("/employees/", body);
      await showSuccess("Lineman account created.");
      await loadView("employees");
    },
  );
}
async function deactivate(kind, id) {
  const answer = await confirmAction(
    `This will deactivate this ${kind} account.`,
  );
  if (!answer.isConfirmed) return;
  try {
    await api.delete(
      `/${kind === "employee" ? "employees" : "customers"}/${id}`,
    );
    await showSuccess(`${kind} account deactivated.`);
    await loadView(kind === "employee" ? "employees" : "customers");
  } catch (error) {
    showError(error);
  }
}
async function activate(kind, id) {
  const answer = await confirmAction(
    `This will reactivate this ${kind} account.`,
  );
  if (!answer.isConfirmed) return;
  try {
    const resource = kind === "employee" ? "employees" : "customers";
    await api.patch(`/${resource}/${id}/activate`, {});
    await showSuccess(`${kind} account activated.`);
    await loadView(resource);
  } catch (error) {
    showError(error);
  }
}
