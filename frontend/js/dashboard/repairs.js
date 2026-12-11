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
    const repairs = await api.get("/repairs/");
    const rows = repairs.map(
      (r) =>
        `<tr><td class="record-title">${esc(r.complaint_id)}</td><td>${esc(r.lineman_id)}</td><td>${esc(r.issue_found)}</td><td>${esc(r.repair_description)}</td><td>${esc(dateText(r.repair_completed_at))}</td><td>${r.repair_image_path ? esc(r.repair_image_path) : "â€”"}</td></tr>`,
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
        "Image",
      ],
      rows,
      {
        emptyTitle: "No repairs recorded",
        emptyText: "Completed repair records will appear here.",
      },
    );
  } catch (error) {
    showError(error);
  }
}
function completeRepair(id) {
  showModal(
    "Record repair completion",
    `${input("Issue found", "issue_found", "text", "", true, 'minlength="5"')}<div class="mb-3"><label class="form-label">Repair description</label><textarea class="form-control" name="repair_description" minlength="5" required></textarea></div><div class="mb-3"><label class="form-label">Remarks (optional)</label><textarea class="form-control" name="remarks"></textarea></div><div class="mb-3"><label class="form-label">Repair image (optional; upload is available after completion)</label><input class="form-control" name="image" type="file" accept=".jpg,.jpeg,.png"></div>`,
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