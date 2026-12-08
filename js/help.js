const faqSearch = document.querySelector(".faq-search input");
const faqItems = document.querySelectorAll(".faq-item");
const messageInput = document.getElementById("message");
const subjectInput = document.getElementById("subject");
const messageCount = document.querySelector(".message-count");
const supportForm = messageInput.closest("form");

faqSearch.addEventListener("input", () => {
  const searchText = faqSearch.value.trim().toLowerCase();
  faqItems.forEach(item => {
    item.hidden = !item.textContent.toLowerCase().includes(searchText);
  });
});

messageInput.addEventListener("input", () => {
  messageCount.textContent = `${messageInput.value.length} / 500 characters`;
});

supportForm.addEventListener("submit", async event => {
  event.preventDefault();
  const message = messageInput.value.trim();
  if (!subjectInput.value || !message) {
    showMessage("Choose a subject and enter your message.");
    return;
  }
  if (message.length > 500) {
    showMessage("Message cannot exceed 500 characters.");
    return;
  }

  const button = supportForm.querySelector(".send-message-button");
  button.disabled = true;
  try {
    const result = await apiFetch("/api/users/support-messages", {
      method: "POST",
      body: { subject: subjectInput.value, message }
    });
    showMessage(result.message);
    supportForm.reset();
    messageCount.textContent = "Maximum 500 characters";
  } catch (error) {
    showMessage(error.message);
  } finally {
    button.disabled = false;
  }
});
