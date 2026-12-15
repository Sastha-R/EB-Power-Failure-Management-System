const $ = (selector) => document.querySelector(selector);
let user,
  activeView = "overview",
  employeesCache = [],
  complaintsCache = [],
  customerPage = 0,
  employeePage = 0,
  complaintPage = 0,
  repairPage = 0,
  employeeFilters = { search: "", is_active: "", role: "" },
  customerFilters = { search: "", area: "" },
  complaintFilters = { status: "", priority: "", area: "", assigned_to: "" },
  repairFilters = { lineman_id: "", complaint_id: "" },
  customerComplaintFilters = { status: "", priority: "", area: "" },
  linemanComplaintFilters = { status: "", priority: "", area: "" };
const pageSize = 10;
const esc = (value) =>
  String(value ?? "â€”").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const dateText = (value) => (value ? new Date(value).toLocaleString() : "â€”");
const locationText = (item) =>
  [item.door_no, item.street, item.district, item.pincode]
    .filter(Boolean)
    .join(", ");
function statusBadge(value) {
  const key = String(value || "unknown").toLowerCase();
  return `<span class="status-badge status-${esc(key)}">${esc(
    String(value || "Unknown").replaceAll("_", " "),
  )}</span>`;
}
function iconButton(icon, label, action, id) {
  return `<button class="btn-icon me-1" title="${esc(label)}" aria-label="${esc(
    label,
  )}" data-action="${action}" data-id="${esc(id)}"><i class="bi bi-${icon}"></i></button>`;
}
function emptyState(title, description) {
  return `<div class="empty-state"><i class="bi bi-inbox"></i><h6>${esc(title)}</h6><div>${esc(description)}</div></div>`;
}
function tablePanel(title, description, headings, rows, options = {}) {
  const tools = options.tools || "";
  return (
    `<section class="panel"><div class="panel-head"><div><h5>${esc(title)}</h5><p>${esc(description)}</p></div>${tools}</div>` +
    (rows.length
      ? `<div class="panel-body"><div class="table-responsive"><table class="table"><thead><tr>${headings
          .map((head) => `<th>${esc(head)}</th>`)
          .join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>${options.pagination || ""}</div>`
      : emptyState(
          options.emptyTitle || "Nothing to show yet",
          options.emptyText || "Records will appear here when available.",
        )) +
    `</section>`
  );
}
function statCard(label, value, icon) {
  return `<div class="col-6 col-xl-3"><div class="stat-card"><div class="stat-icon"><i class="bi bi-${icon}"></i></div><div class="stat-label">${esc(
    label,
  )}</div><div class="stat-value">${esc(value)}</div></div></div>`;
}
