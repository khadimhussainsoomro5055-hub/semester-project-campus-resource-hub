const loginForm = document.querySelector("#loginForm");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const togglePassword = document.querySelector("#togglePassword");
const rememberCheckbox = document.querySelector("#remember");
const loginMessage = document.querySelector("#loginMessage");
const forgotPassword = document.querySelector("#forgotPassword");
const resetSection = document.querySelector("#resetSection");
const resetForm = document.querySelector("#resetForm");
const resetMessage = document.querySelector("#resetMessage");
const backToLogin = document.querySelector("#backToLogin");

function message(element, text, success = false) {
  if (!element) return;
  element.textContent = text;
  element.hidden = !text;
  element.classList.toggle("success", success);
}

if (togglePassword) {
  togglePassword.addEventListener("click", () => {
    const visible = passwordInput.type === "password";
    passwordInput.type = visible ? "text" : "password";
    togglePassword.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    togglePassword.setAttribute("aria-pressed", String(visible));
  });
}

const savedEmail = localStorage.getItem("rememberedEmail");

if (savedEmail && emailInput && rememberCheckbox) {
  emailInput.value = savedEmail;
  rememberCheckbox.checked = true;
}

if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    message(loginMessage, "");

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    if (!email || !password) 
      return message(loginMessage, "Enter your university email and password.");

    const button = document.querySelector("#signInButton");

    button.disabled = true;
    button.textContent = "Signing In...";

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password })
      });

      const result = await response.json();

      if (!response.ok) 
        throw new Error(result.message || "Unable to sign in.");

      if (rememberCheckbox.checked) 
        localStorage.setItem("rememberedEmail", email);
      
      else 
        localStorage.removeItem("rememberedEmail");

      window.location.assign(result.redirect || "/index.html");

    } catch (error) {
      message(loginMessage, error.message);
      button.disabled = false;
      button.textContent = "Sign In";
    }
  });
}

if (forgotPassword && resetSection) {
  forgotPassword.addEventListener("click", () => {
    loginForm.hidden = true;
    resetSection.hidden = false;
    document.querySelector("#resetEmail").value = emailInput.value.trim();
  });
}

if (backToLogin) {
  backToLogin.addEventListener("click", () => {
    resetSection.hidden = true;
    loginForm.hidden = false;
    resetForm.reset();
    message(resetMessage, "");
  });
}

if (resetForm) {
  resetForm.addEventListener("submit", async event => {
    
    event.preventDefault();
    
    const email = document.querySelector("#resetEmail").value.trim().toLowerCase();
    
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email })
      });

      const result = await response.json();

      if (!response.ok) 
        throw new Error(result.message || "Unable to send reset email.");
      message(resetMessage, result.message, true);

    } catch (error) {
      message(resetMessage, error.message);
    }
  });
}