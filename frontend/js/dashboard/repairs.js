let repairsCache = [];

function repairFilterControls(employees) {
  return `<form class="filter-toolbar" data-filter-form="repairs"><select class="form-select form-select-sm" name="lineman_id"><option value="">All linemen</option>${employees
    .map((employee) => `<option value="${employee.id}" ${String(repairFilters.lineman_id) === String(employee.id) ? "selected" : ""}>${esc(employee.username)}</option>`)
    .join("")}</select>` +
    `<input class="form-control form-control-sm" name="complaint_id" type="number" min="1" placeholder="Complaint ID" value="${esc(repairFilters.complaint_id)}">` +
    `<button class="btn btn-sm btn-outline-primary">Apply</button></form>`;
}
async function loadRepairs() {
  activeView = "repairs";
  $("#primaryAction").innerHTML = "";
  setPage(
    "Repair records",
    "Review completed field repairs.",
    "SERVICE RECORDS",
  );
  setLoading();
  try {
    const params = new URLSearchParams({
      skip: String(repairPage * pageSize),
      limit: String(pageSize),
    });
    Object.entries(repairFilters).forEach(([key, value]) => {
      if (value !== "") params.set(key, value);
    });
    const [page, employees] = await Promise.all([
      api.getPage(`/repairs/?${params}`),
      api.get("/employees/?limit=100&offset=0&role=LINEMAN"),
    ]);
    const repairs = page.data;
    repairsCache = repairs;
    const rows = repairs.map(
      (r) =>
        `<tr><td class="record-title">${esc(r.complaint_id)}</td><td>${esc(r.lineman_id)}</td>` +
        `<td>${esc(r.issue_found)}</td><td>${esc(r.repair_description)}</td>` +
        `<td>${esc(dateText(r.repair_completed_at))}</td><td>${iconButton("eye", "View repair details", "repair-detail", r.id)}</td></tr>`,
    );
    $("#workspace").innerHTML = tablePanel(
      "Completed repairs",
      "Repair details recorded by linemen",
      [
        "Complaint ID",
        "Lineman ID",
        "Issue found",
        "Repair description",
        "Completed",
        "Actions",
      ],
      rows,
      {
        tools: repairFilterControls(employees),
        pagination: pageControls("repairs", page.total, repairPage),
        emptyTitle: "No repairs recorded",
        emptyText: "Completed repair records will appear here.",
      },
    );
  } catch (error) {
    showError(error);
  }
}
function repairImageContent(item) {
  const imagePath = String(item.repair_image_path || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  if (!imagePath)
    return '<p class="small text-secondary mt-3 mb-0">No repair image available</p>';

  const imageUrl = `${API_BASE_URL}/${imagePath
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/")}`;
  return `<img id="repairDetailImage" class="image-preview" src="${esc(imageUrl)}" alt="Repair image">`;
}
function repairDetail(item) {
  $("#detailModal .modal-title").textContent = "Repair details";
  $("#detailBody").innerHTML =
    `<div class="info-grid"><div class="info-item"><small>Complaint ID</small><strong>${esc(item.complaint_id)}</strong></div>` +
    `<div class="info-item"><small>Lineman ID</small><strong>${esc(item.lineman_id)}</strong></div>` +
    `<div class="info-item"><small>Issue found</small><strong>${esc(item.issue_found)}</strong></div>` +
    `<div class="info-item"><small>Completed</small><strong>${esc(dateText(item.repair_completed_at))}</strong></div>` +
    `<div class="info-item" style="grid-column:1/-1"><small>Repair description</small><strong>${esc(item.repair_description)}</strong></div>` +
    `${item.remarks ? `<div class="info-item" style="grid-column:1/-1"><small>Remarks</small><strong>${esc(item.remarks)}</strong></div>` : ""}</div>${repairImageContent(item)}`;
  const repairImage = $("#repairDetailImage");
  repairImage?.addEventListener(
    "error",
    () => {
      const fallback = document.createElement("p");
      fallback.className = "small text-secondary mt-3 mb-0";
      fallback.textContent = "No repair image available";
      repairImage.replaceWith(fallback);
    },
    { once: true },
  );
  bootstrap.Modal.getOrCreateInstance($("#detailModal")).show();
}
function completeRepair(id) {
  showModal(
    "Record repair completion",
    `${input("Issue found", "issue_found", "text", "", true, 'minlength="5"')}` +
      `<div class="mb-3"><label class="form-label">Repair description</label><textarea class="form-control" name="repair_description" minlength="5" required></textarea></div>` +
      `<div class="mb-3"><label class="form-label">Remarks (optional)</label><textarea class="form-control" name="remarks"></textarea></div>` +
      `<div class="mb-3"><label class="form-label">Repair image (optional; upload is available after completion)</label>` +
        `<input class="form-control" name="image" type="file" accept=".jpg,.jpeg,.png"></div>`,
    "Complete repair",
    async (data) => {
      await api.post(`/repairs/${id}/complete`, {
        issue_found: data.get("issue_found"),
        repair_description: data.get("repair_description"),
        remarks: data.get("remarks") || null,
      });
      const file = data.get("image");
      if (file?.size) await api.upload(`/repairs/${id}/image`, file);
      await showSuccess("Repair details recorded.");
      await loadView(activeView);
    },
  );
}
