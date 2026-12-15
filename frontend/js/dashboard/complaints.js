async function openAssign(complaintId) {
  try {
    const active = (await api.get("/employees/?limit=100&offset=0")).filter(
      (e) => e.is_active && e.role === "lineman",
    );
    if (!active.length)
      throw new Error("There are no active linemen available to assign.");
    showModal(
      "Assign complaint",
      `<input type="hidden" name="complaint_id" value="${esc(complaintId)}">` +
        `<div class="mb-3"><label class="form-label">Lineman</label><select class="form-select" name="lineman_id" required><option value="">Select a lineman</option>${active
          .map(
            (e) =>
              `<option value="${esc(e.id)}">${esc(e.username)} - ${esc(e.employee_code)}</option>`,
          )
          .join("")}</select></div>` +
        `${input("Assignment remarks (optional)", "remarks", "text", "", false)}`,
      "Assign complaint",
      async (data) => {
        await api.post("/complaints/assign", {
          complaint_id: Number(data.get("complaint_id")),
          lineman_id: Number(data.get("lineman_id")),
          remarks: data.get("remarks") || null,
        });
        await showSuccess("Complaint assigned successfully.");
        await loadView(activeView);
      },
    );
  } catch (error) {
    showError(error);
  }
}


function newComplaint() {
  showModal(
    "Register a complaint",
    complaintForm() +
      complaintCreationFields() +
      `<div class="mb-2"><label class="form-label">Evidence image (optional)</label>` +
      `<input class="form-control" name="image" type="file" accept=".jpg,.jpeg,.png"></div>`,
    "Submit complaint",
    async (data) => {
      const image = data.get("image");
      const body = {};
      [
        "door_no",
        "street",
        "district",
        "pincode",
        "failure_type",
        "description",
      ].forEach((key) => (body[key] = data.get(key)));
      body.priority = data.get("priority");
      body.contact_number = data.get("contact_number");
      const result = await api.post("/complaints/", body);
      if (image?.size)
        await api.upload(`/complaints/${result.id}/image`, image);
      await showSuccess("Your complaint has been submitted.");
      await loadView(activeView);
    },
  );
}


function editComplaint(id) {
  const item = complaintsCache.find((c) => c.id === Number(id));
  if (!item) return;
  showModal(
    "Edit pending complaint",
    complaintForm(item),
    "Save changes",
    async (data) => {
      const body = {};
      [
        "door_no",
        "street",
        "district",
        "pincode",
        "failure_type",
        "description",
      ].forEach((key) => (body[key] = data.get(key)));
      await api.patch(`/complaints/${id}`, body);
      await showSuccess("Complaint details updated.");
      await loadView(activeView);
    },
  );
}


function uploadComplaintImage(id) {
  showModal(
    "Add complaint image",
    '<div class="mb-3"><label class="form-label">Select a JPG or PNG image</label>' +
      '<input class="form-control" name="image" type="file" accept=".jpg,.jpeg,.png" required></div>',
    "Upload image",
    async (data) => {
      await api.upload(`/complaints/${id}/image`, data.get("image"));
      await showSuccess("Complaint image uploaded.");
      await loadView(activeView);
    },
  );
}


async function closeComplaint(id) {
  const answer = await confirmAction(
    "Close this complaint after confirming the repair is complete?",
  );
  if (!answer.isConfirmed) return;
  try {
    await api.patch(`/complaints/${id}/close`);
    await showSuccess("Complaint closed successfully.");
    await loadView(activeView);
  } catch (error) {
    showError(error);
  }
}
