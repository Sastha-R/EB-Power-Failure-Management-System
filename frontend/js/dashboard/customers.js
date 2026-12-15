function customerFilterControls() {
  return `<form class="filter-toolbar" data-filter-form="customers"><input class="form-control form-control-sm" name="search" placeholder="Search name" value="${esc(customerFilters.search)}">` +
    `<input class="form-control form-control-sm" name="area" placeholder="District / area" value="${esc(customerFilters.area)}">` +
    `<button class="btn btn-sm btn-outline-primary">Apply</button></form>`;
}


async function loadCustomers() {
  activeView = "customers";
  $("#primaryAction").innerHTML = "";
  setPage(
    "Customers",
    "View customer accounts and manage active status.",
    "PEOPLE",
  );
  setLoading();
  try {
    const params = new URLSearchParams({
      limit: String(pageSize),
      offset: String(customerPage * pageSize),
    });
    Object.entries(customerFilters).forEach(([key, value]) => {
      if (value !== "") params.set(key, value);
    });
    const page = await api.getPage(`/customers/?${params}`);
    const customers = page.data;
    const rows = customers.map(
      (c) =>
        `<tr><td><span class="record-title">${esc(c.username)}</span><div class="small text-secondary">${esc(c.customer_code)}</div></td>` +
        `<td>${esc(c.email)}</td><td>${esc(c.phone_number)}</td>` +
        `<td>${esc(c.district)}-${esc(c.pincode)}</td>` +
        `<td>${c.is_active ? '<span class="status-badge status-repair_completed">Active</span>' : '<span class="status-badge">Inactive</span>'}</td>` +
        `<td>${c.is_active ? iconButton("person-slash", "Deactivate customer", "deactivate-customer", c.id) : iconButton("person-check", "Activate customer", "activate-customer", c.id)}</td></tr>`,
    );
    $("#workspace").innerHTML = tablePanel(
      "Customer directory",
      "Customer accounts and account status",
      ["Customer", "Email", "Phone", "District", "Status", "Actions"],
      rows,
      {
        tools: customerFilterControls(),
        pagination: pageControls("customers", page.total, customerPage),
        emptyTitle: "No customers found",
        emptyText: "Registered customers will appear here.",
      },
    );
  } catch (error) {
    showError(error);
    $("#workspace").innerHTML = emptyState(
      "Unable to load customers",
      "Please try again.",
    );
  }
}
