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
    const customers = await api.get(
      `/customers/?limit=${pageSize}&offset=${customerPage * pageSize}`,
    );
    const rows = customers.map(
      (c) =>
        `<tr><td><span class="record-title">${esc(c.username)}</span><div class="small text-secondary">${esc(c.customer_code)}</div></td><td>${esc(c.email)}</td><td>${esc(c.phone_number)}</td><td>${esc(c.district)} Â· ${esc(c.pincode)}</td><td>${c.is_active ? '<span class="status-badge status-repair_completed">Active</span>' : '<span class="status-badge">Inactive</span>'}</td><td>${c.is_active ? iconButton("person-slash", "Deactivate customer", "deactivate-customer", c.id) : iconButton("person-check", "Activate customer", "activate-customer", c.id)}</td></tr>`,
    );
    $("#workspace").innerHTML = tablePanel(
      "Customer directory",
      "Customer accounts and account status",
      ["Customer", "Email", "Phone", "District", "Status", "Actions"],
      rows,
      {
        pagination: pageControls("customers", customers.length, customerPage),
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
function loadProfile() {
  activeView = "profile";
  $("#primaryAction").innerHTML = "";
  setPage(
    "My account",
    "Your account identity and service access.",
    "CUSTOMER ACCOUNT",
  );
  setStats([]);
  $("#workspace").innerHTML =
    `<section class="panel customer-profile"><div class="profile-avatar"><i class="bi bi-person"></i></div><div><h5>Customer account</h5><p>Signed in customer Â· Account ID ${esc(user.id)}</p></div></section><div class="alert alert-light border mt-3 small"><i class="bi bi-info-circle me-2"></i>Personal contact and address details are not returned by an authenticated customer profile endpoint in the current API.</div>`;
}