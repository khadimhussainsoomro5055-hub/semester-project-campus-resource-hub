const contentType = document.getElementById("content-type");
const resourceTitle = document.getElementById("resource-title");
const resourceLink = document.getElementById("resource-link");
const reason = document.getElementById("reason");
const description = document.getElementById("description");
const reportForm = document.querySelector(".report-form-panel form");

reportForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!reportForm.reportValidity()) return;

  const rawId = resourceLink.value.trim();
  const idMatch = rawId.match(/\d+/);
  const submitButton = reportForm.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;
  try {
    const result = await apiFetch("/api/users/reports", {
      method: "POST",
      body: {
        contentType: contentType.value,
        title: resourceTitle.value.trim(),
        itemId: idMatch ? idMatch[0] : "",
        reason: reason.value,
        details: description.value.trim()
      }
    });
    showMessage(result.message);
    reportForm.reset();
  } catch (error) {
    showMessage(error.message);
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});
