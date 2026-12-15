function complaintFieldValidationMessage(field) {
  const labels = {
    door_no: "Door / house number",
    street: "Street",
    district: "District",
    pincode: "PIN code",
    failure_type: "Failure type",
    description: "Description",
    priority: "Priority",
    contact_number: "Contact number",
  };
  const label = labels[field.name] || "This field";

  if (field.validity.valueMissing) return `${label} is required.`;
  if (field.validity.patternMismatch && field.title) return field.title;
  if (field.validity.tooShort && field.name === "description")
    return "Description must contain at least 10 characters.";
  if (field.validity.tooShort && field.name === "contact_number")
    return "Contact number must contain 10 digits.";
  if (field.validity.tooLong) return `${label} is too long.`;
  return `Please enter a valid ${label.toLowerCase()}.`;
}
function showComplaintValidationToasts(fields) {
  let container = $("#authToastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "authToastContainer";
    container.className = "auth-toast-container";
    container.setAttribute("aria-live", "polite");
    container.setAttribute("aria-atomic", "false");
    document.body.append(container);
  }

  const shownFields = new Set();
  fields.forEach((field) => {
    if (shownFields.has(field.name)) return;
    shownFields.add(field.name);

    const toastElement = document.createElement("div");
    toastElement.className = "toast auth-toast auth-toast--warning";
    toastElement.setAttribute("role", "alert");
    toastElement.setAttribute("aria-live", "assertive");
    toastElement.setAttribute("aria-atomic", "true");

    const content = document.createElement("div");
    content.className = "d-flex align-items-start";
    const text = document.createElement("div");
    text.className = "toast-body";
    text.textContent = complaintFieldValidationMessage(field);
    const close = document.createElement("button");
    close.type = "button";
    close.className = "btn-close ms-auto me-2 mt-2";
    close.setAttribute("data-bs-dismiss", "toast");
    close.setAttribute("aria-label", "Close");
    content.append(text, close);
    toastElement.append(content);
    container.append(toastElement);

    const toast = new bootstrap.Toast(toastElement, { delay: 4000 });
    toastElement.addEventListener(
      "hidden.bs.toast",
      () => toastElement.remove(),
      { once: true },
    );
    toast.show();
  });
}
function showModal(title, content, submitLabel, onSubmit) {
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML =
    `<form id="workForm">${content}<div class="d-flex justify-content-end gap-2 mt-4">` +
    `<button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>` +
    `<button type="submit" class="btn btn-primary">${esc(submitLabel)}</button></div></form>`;
  const form = $("#workForm");
  const useToastValidation = Boolean(
    form.elements.namedItem("contact_number"),
  );
  if (useToastValidation) form.noValidate = true;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (useToastValidation) {
      const invalidFields = [...form.elements].filter(
        (field) => field.willValidate && !field.validity.valid,
      );
      if (invalidFields.length) {
        showComplaintValidationToasts(invalidFields);
        return;
      }
    } else if (!form.reportValidity()) {
      return;
    }
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    button.innerHTML =
      '<span class="spinner-border spinner-border-sm me-2"></span>Saving';
    try {
      await onSubmit(new FormData(form));
      bootstrap.Modal.getOrCreateInstance($("#workModal")).hide();
    } catch (error) {
      showError(error);
    } finally {
      button.disabled = false;
      button.textContent = submitLabel;
    }
  });
  bootstrap.Modal.getOrCreateInstance($("#workModal")).show();
}
const input = (
  label,
  name,
  type = "text",
  value = "",
  required = true,
  attrs = "",
) =>
  `<div class="mb-3"><label class="form-label">${esc(label)}</label>` +
  `<input class="form-control" name="${esc(name)}" type="${type}" value="${esc(value)}" ${required ? "required" : ""} ${attrs}></div>`;
function complaintForm(item = {}) {
  return (
    `<div class="row g-2"><div class="col-md-4">${input("Door / house no.", "door_no", "text", item.door_no || "", true, 'maxlength="20"')}</div>` +
    `<div class="col-md-8">${input("Street", "street", "text", item.street || "", true, 'maxlength="150"')}</div>` +
    `<div class="col-md-8">${input("District", "district", "text", item.district || "", true, 'maxlength="100"')}</div>` +
    `<div class="col-md-4">${input("PIN code", "pincode", "text", item.pincode || "", true, 'pattern="[1-9][0-9]{5}" title="Enter a 6-digit PIN code starting with 1–9"')}</div>` +
    `<div class="col-md-6"><label class="form-label">Failure type</label><select class="form-select" name="failure_type" required><option value="">Choose a type</option>` +
    `${["Power outage", "Voltage fluctuation", "Broken wire", "Transformer issue", "Other"].map((type) => `<option ${item.failure_type === type ? "selected" : ""}>${type}</option>`).join("")}</select></div>` +
    `<div class="col-12">${input("Describe the issue", "description", "text", item.description || "", true, 'minlength="10"')}</div></div>`
  );
}
function complaintCreationFields() {
  return `<div class="row g-2 mt-1"><div class="col-md-6"><label class="form-label">Priority</label><select class="form-select" name="priority" required><option value="LOW">LOW</option><option value="MEDIUM" selected>MEDIUM</option><option value="HIGH">HIGH</option></select></div><div class="col-md-6"><label class="form-label">Contact number</label><input class="form-control" name="contact_number" type="tel" inputmode="numeric" minlength="10" maxlength="10" pattern="[6-9][0-9]{9}" title="Enter a 10-digit phone number starting with 6, 7, 8, or 9" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,10)" required><div class="form-text">Enter 10 digits, starting with 6–9.</div></div></div>`;
}
function complaintImageContent(item) {
  const imagePath = String(item.image_path || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  if (!imagePath)
    return '<p class="small text-secondary mt-3 mb-0">No complaint image available</p>';

  const imageUrl = `${API_BASE_URL}/${imagePath
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/")}`;
  return `<img id="complaintDetailImage" class="image-preview" src="${esc(imageUrl)}" alt="Complaint image">`;
}
function complaintDetail(item) {
  $("#detailModal .modal-title").textContent = "Complaint details";
  $("#detailBody").innerHTML =
    `<div class="d-flex justify-content-between align-items-start mb-3"><div><div class="eyebrow">${esc(item.complaint_number)}</div><div class="mt-2">${statusBadge(item.status)}</div></div><div class="text-end text-secondary small">${esc(dateText(item.created_at))}</div></div><div class="info-grid"><div class="info-item"><small>Failure type</small><strong>${esc(item.failure_type)}</strong></div><div class="info-item"><small>Priority</small><strong>${esc(item.priority)}</strong></div><div class="info-item"><small>Service address</small><strong>${esc(locationText(item))}</strong></div><div class="info-item"><small>Last updated</small><strong>${esc(dateText(item.updated_at))}</strong></div><div class="info-item" style="grid-column:1/-1"><small>Description</small><strong>${esc(item.description)}</strong></div></div>${complaintImageContent(item)}`;
  const complaintImage = $("#complaintDetailImage");
  complaintImage?.addEventListener(
    "error",
    () => {
      const fallback = document.createElement("p");
      fallback.className = "small text-secondary mt-3 mb-0";
      fallback.textContent = "No complaint image available";
      complaintImage.replaceWith(fallback);
    },
    { once: true },
  );
  bootstrap.Modal.getOrCreateInstance($("#detailModal")).show();
}
