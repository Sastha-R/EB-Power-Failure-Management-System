function setPage(title, subtitle, eyebrow = "OVERVIEW") {
  $("#pageTitle").textContent = title;
  $("#pageSubtitle").textContent = subtitle;
  $("#pageEyebrow").textContent = eyebrow;
}
function setStats(items) {
  $("#statCards").innerHTML = items.map((item) => statCard(...item)).join("");
}
function setLoading() {
  $("#workspace").innerHTML =
    '<div class="panel loading-state"><span class="spinner-border spinner-border-sm me-2"></span>Loading service dataâ€¦</div>';
}
async function loadOverview() {
  activeView = "overview";
  $("#primaryAction").innerHTML =
    user.role === "customer"
      ? '<button class="btn btn-primary" data-action="new-complaint"><i class="bi bi-plus-lg me-1"></i>New complaint</button>'
      : "";
  if (user.role === "admin") {
    setPage("Operations overview", roleConfig.admin.subtitle);
    setLoading();
    try {
      const [stats, complaints] = await Promise.all([
        api.get("/reports/complaints/statistics"),
        api.get("/complaints/"),
      ]);
      complaintsCache = complaints;
      setStats([
        ["All complaints", stats.total_complaints, "clipboard2-pulse"],
        ["Pending", stats.pending, "hourglass-split"],
        ["Assigned", stats.assigned, "person-check"],
        ["Repair completed", stats.repair_completed, "tools"],
      ]);
      $("#workspace").innerHTML = complaintTable(
        complaints.slice(0, 8),
        true,
        "Recent complaints",
      );
    } catch (error) {
      showError(error);
      $("#workspace").innerHTML = emptyState(
        "Unable to load overview",
        "Refresh the page to try again.",
      );
    }
  } else if (user.role === "customer") {
    setPage("My service dashboard", roleConfig.customer.subtitle);
    setLoading();
    try {
      const complaints = await api.get("/complaints/my");
      complaintsCache = complaints;
      const counts = { pending: 0, assigned: 0, complete: 0 };
      complaints.forEach((c) => {
        if (c.status === "PENDING") counts.pending++;
        else if (c.status === "ASSIGNED") counts.assigned++;
        else counts.complete++;
      });
      setStats([
        ["My requests", complaints.length, "clipboard2-pulse"],
        ["Awaiting assignment", counts.pending, "hourglass-split"],
        ["In progress", counts.assigned, "person-workspace"],
        ["Resolved / closed", counts.complete, "check2-circle"],
      ]);
      $("#workspace").innerHTML = complaintTable(
        complaints.slice(0, 8),
        false,
        "Recent complaints",
      );
    } catch (error) {
      showError(error);
      $("#workspace").innerHTML = emptyState(
        "Unable to load complaints",
        "Refresh the page to try again.",
      );
    }
  } else {
    setPage("Field work overview", roleConfig.lineman.subtitle);
    setLoading();
    try {
      const complaints = await api.get("/complaints/assigned");
      complaintsCache = complaints;
      const assigned = complaints.filter((c) => c.status === "ASSIGNED").length;
      setStats([
        ["Assigned to me", complaints.length, "clipboard2-pulse"],
        ["Ready for repair", assigned, "tools"],
        ["Repair completed", complaints.length - assigned, "check2-circle"],
      ]);
      $("#workspace").innerHTML = complaintTable(
        complaints,
        false,
        "My assigned complaints",
        true,
      );
    } catch (error) {
      showError(error);
      $("#workspace").innerHTML = emptyState(
        "Unable to load assignments",
        "Refresh the page to try again.",
      );
    }
  }
}
function complaintFilterControls(employees) {
  return `<form class="filter-toolbar" data-filter-form="complaints">
  <select class="form-select form-select-sm" name="status"><option value="">All statuses</option>${[
    "PENDING",
    "ASSIGNED",
    "REPAIR_COMPLETED",
    "CLOSED",
  ]
    .map(
      (value) =>
        `<option value="${value}" ${complaintFilters.status === value ? "selected" : ""}>${value.replaceAll("_", " ")}</option>`,
    )
    .join(
      "",
    )}</select><input class="form-control form-control-sm" name="priority" placeholder="Priority" value="${esc(complaintFilters.priority)}">
    <input class="form-control form-control-sm" name="area" placeholder="Area / street / PIN" value="${esc(complaintFilters.area)}">
    <select class="form-select form-select-sm" name="assigned_to"><option value="">All linemen</option>${employees
      .map(
        (employee) =>
          `<option value="${employee.id}" ${String(complaintFilters.assigned_to) === String(employee.id) ? "selected" : ""}>${esc(employee.username)}</option>`,
      )
      .join(
        "",
      )}</select><button class="btn btn-sm btn-outline-primary">Apply</button></form>`;
}

function personalComplaintFilterControls(role) {
  const filters =
    role === "customer" ? customerComplaintFilters : linemanComplaintFilters;
  const filterType =
    role === "customer" ? "customer-complaints" : "lineman-complaints";
  return `<form class="filter-toolbar" data-filter-form="${filterType}">
  <select class="form-select form-select-sm" name="status">
  <option value="">All statuses</option>${[
    "PENDING",
    "ASSIGNED",
    "REPAIR_COMPLETED",
    "CLOSED",
  ]
    .map(
      (value) =>
        `<option value="${value}"` +
        `\x20
  ${filters.status === value ? "selected" : ""}>${value.replaceAll("_", " ")}</option>`,
    )
    .join("")}</select>
  <select class="form-select form-select-sm" name="priority"><option value="">All priorities</option>${[
    "LOW",
    "MEDIUM",
    "HIGH",
    "NORMAL",
  ]
    .map(
      (value) =>
        `<option value="${value}" ${filters.priority === value ? "selected" : ""}>${value}</option>`,
    )
    .join("")}</select>
  <input class="form-control form-control-sm" name="area" placeholder="Area / street / PIN" value="${
    esc(filters.area)}"><button class="btn btn-sm btn-outline-primary">Apply</button></form>`;
}

function filterComplaintRows(rows, filters) {
  const area = filters.area.trim().toLowerCase();
  return rows.filter(
    (item) =>
      (!filters.status || item.status === filters.status) &&
      (!filters.priority ||
        String(item.priority).toUpperCase() === filters.priority) &&
      (!area || locationText(item).toLowerCase().includes(area)),
  );
}

function complaintTable(list, admin, title, lineman = false, options = {}) {
  const rows = list.map(
    (item) =>
      `<tr><td><span class="record-title">${esc(
        item.complaint_number,
      )}</span></td>${admin ? `<td>${esc(item.customer_id)}</td>` : ""}<td>${esc(
        item.failure_type,
      )}</td><td>${esc(locationText(item))}</td><td>${statusBadge(item.status)}</td><td>${esc(
        new Date(item.created_at).toLocaleDateString(),
      )}</td><td class="record-actions">${iconButton(
        "eye",
        "View details",
        "detail",
        item.id,
      )}${
        admin && item.status === "PENDING"
          ? iconButton("person-plus", "Assign lineman", "assign", item.id)
          : ""
      }${
        admin && item.status === "REPAIR_COMPLETED"
          ? iconButton("check2-circle", "Close complaint", "close", item.id)
          : ""
      }${
        !admin && !lineman && item.status === "PENDING"
          ? iconButton("pencil", "Edit complaint", "edit-complaint", item.id) +
            iconButton("image", "Add image", "complaint-image", item.id)
          : ""
      }${
        lineman && item.status === "ASSIGNED"
          ? `<button class="btn btn-sm btn-primary" data-action="repair" data-id="${esc(item.id)}">Complete repair</button>`
          : ""
      }</td></tr>`,
  );
  const headers = [
    "Complaint",
    "Failure",
    "Location",
    "Status",
    "Submitted",
    "Actions",
  ];
  if (admin) headers.splice(1, 0, "Customer");
  const defaultTools = admin
    ? `<button class="btn btn-sm btn-outline-primary" data-view="complaints">All complaints</button>`
    : user.role === "customer"
      ? '<button class="btn btn-sm btn-primary" data-action="new-complaint"><i class="bi bi-plus-lg me-1"></i>New complaint</button>'
      : "";
  return tablePanel(
    title,
    `${list.length} record${list.length === 1 ? "" : "s"}`,
    headers,
    rows,
    {
      tools: options.tools ?? defaultTools,
      pagination: options.pagination,
      emptyTitle: "No complaints yet",
      emptyText: "New service requests will appear here.",
    },
  );
}
