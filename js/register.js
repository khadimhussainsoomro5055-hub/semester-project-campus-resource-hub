const registerForm = document.querySelector("#registerForm");
const verifyEmailButton = document.querySelector("#verifyEmailButton");
const emailVerificationStatus = document.querySelector("#emailVerificationStatus");

if (verifyEmailButton && emailVerificationStatus) {
  verifyEmailButton.addEventListener("click", () => {
    const email = document.querySelector("#email");
    emailVerificationStatus.textContent = email.checkValidity() && email.value.trim()
      ? "Email OTP verification is not configured yet."
      : "Enter a valid university email first.";
  });
}

if (registerForm) {
  registerForm.addEventListener("submit", async event => {
    event.preventDefault();

    const fullname = document.querySelector("#fullname").value.trim();
    const email = document.querySelector("#email").value.trim().toLowerCase();
    const confirmEmail = document.querySelector("#confirm-email").value.trim().toLowerCase();
    const password = document.querySelector("#password").value;
    const confirmPassword = document.querySelector("#confirm-password").value;
    const department = document.querySelector("#department").value;
    const program = document.querySelector("#program").value;
    const semester = document.querySelector("#semester").value;
    const terms = document.querySelector("#terms").checked;

    if (!fullname || !email || !confirmEmail || !password || !confirmPassword || !department || !program || !semester) {
      alert("Please complete all required fields.");
      return;
    }
    if (email !== confirmEmail) return alert("Email addresses do not match.");
    if (password !== confirmPassword) return alert("Passwords do not match.");
    if (password.length < 8) return alert("Password must contain at least 8 characters.");
    if (!terms) return alert("Please accept the terms and conditions.");

    const button = registerForm.querySelector('button[type="submit"]');
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Creating Account...";

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ fullname, email, password, department, program, semester })
      });
      const result = await response.json();
      if (!response.ok) {
        const detail = result.errors?.[0]?.msg;
        throw new Error(detail || result.message || "Registration failed.");
      }
      alert("Registration successful. A welcome email has been sent if SMTP is configured.");
      window.location.assign(result.redirect || "/index.html");
    } catch (error) {
      alert(error.message);
      button.disabled = false;
      button.textContent = originalText;
    }
  });
}