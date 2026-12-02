
// ====================================
// Campus Resource Hub - Login Page
// Frontend Demo using localStorage
// ====================================

// Get HTML elements
let loginForm = document.querySelector("#loginForm");
let emailInput = document.querySelector("#email");
let passwordInput = document.querySelector("#password");

let togglePassword = document.querySelector("#togglePassword");
let rememberCheckbox = document.querySelector("#remember");

let emailError = document.querySelector("#emailError");
let passwordError = document.querySelector("#passwordError");
let loginMessage = document.querySelector("#loginMessage");

let signInButton = document.querySelector("#signInButton");

let forgotPassword = document.querySelector("#forgotPassword");
let resetSection = document.querySelector("#resetSection");
let resetForm = document.querySelector("#resetForm");
let resetMessage = document.querySelector("#resetMessage");
let backToLogin = document.querySelector("#backToLogin");


// ====================================
// 1. University Email Validation
// ====================================

function validIBAEmail(email) {
    return /^[^\s@]+@iba\.edu\.pk$/i.test(email);
}


// ====================================
// 2. Display Form Messages
// ====================================

function showMessage(element, message, success = false) {

    element.textContent = message;
    element.hidden = message === "";

    if (success) {
        element.classList.add("success");
    } else {
        element.classList.remove("success");
    }
}


// ====================================
// 3. Display Field Errors
// ====================================

function showFieldError(input, errorElement, message) {

    errorElement.textContent = message;

    let inputBox = input.closest(".input-box");

    if (message !== "") {
        inputBox.classList.add("has-error");
        input.setAttribute("aria-invalid", "true");
    } else {
        inputBox.classList.remove("has-error");
        input.setAttribute("aria-invalid", "false");
    }
}


// ====================================
// 4. Clear Previous Errors
// ====================================

function clearErrors() {

    showFieldError(emailInput, emailError, "");
    showFieldError(passwordInput, passwordError, "");

    showMessage(loginMessage, "");
}


// ====================================
// 5. Show / Hide Password
// ====================================

if (togglePassword) {

    togglePassword.addEventListener("click", function () {

        let showPassword = passwordInput.type === "password";

        if (showPassword) {
            passwordInput.type = "text";
            togglePassword.setAttribute("aria-label", "Hide password");
            togglePassword.setAttribute("aria-pressed", "true");
        } else {
            passwordInput.type = "password";
            togglePassword.setAttribute("aria-label", "Show password");
            togglePassword.setAttribute("aria-pressed", "false");
        }

    });

}


// ====================================
// 6. Remember Email
// ====================================

let rememberedEmail = localStorage.getItem("rememberedEmail");

if (rememberedEmail) {
    emailInput.value = rememberedEmail;
    rememberCheckbox.checked = true;
}


// ====================================
// 7. Clear Errors When Typing
// ====================================

emailInput.addEventListener("input", function () {
    clearErrors();
});

passwordInput.addEventListener("input", function () {
    clearErrors();
});


// ====================================
// 8. Login Form
// ====================================

if (loginForm) {

    loginForm.addEventListener("submit", function (event) {

        event.preventDefault();

        clearErrors();

        let email = emailInput.value.trim().toLowerCase();
        let password = passwordInput.value;

        let valid = true;

        // Check email
        if (email === "") {

            showFieldError(
                emailInput,
                emailError,
                "Please enter your university email."
            );

            valid = false;

        } else if (!validIBAEmail(email)) {

            showFieldError(
                emailInput,
                emailError,
                "Please enter a valid @iba.edu.pk email address."
            );

            valid = false;
        }

        // Check password
        if (password.trim() === "") {

            showFieldError(
                passwordInput,
                passwordError,
                "Please enter your password."
            );

            valid = false;
        }

        if (!valid) {
            return;
        }

        // Get registered users
        let users = getData("users");

        if (!Array.isArray(users)) {
            users = [];
        }

        // Find matching user
        let foundUser = users.find(function (user) {

            return (
                typeof user.email === "string" &&
                user.email.trim().toLowerCase() === email &&
                user.password === password
            );

        });

        // Wrong credentials
        if (!foundUser) {

            showMessage(
                loginMessage,
                "Incorrect email or password. Please try again."
            );

            return;
        }

        // Remember email only
        if (rememberCheckbox.checked) {

            localStorage.setItem("rememberedEmail", email);

        } else {

            localStorage.removeItem("rememberedEmail");
        }

        // Save logged-in user
        // Keep the dashboard's existing storage key
        let loggedInUser = Object.assign({}, foundUser);

        delete loggedInUser.password;

        localStorage.setItem(
            "loggedInUser",
            JSON.stringify(loggedInUser)
        );

        // Show loading state
        signInButton.disabled = true;
        signInButton.textContent = "Signing In...";

        // Open dashboard
        if (foundUser.role === "admin") {
    window.location.href = "admin.html";
} else {
    window.location.href = "index.html";
}

    });

}


// ====================================
// 9. Open Forgot Password Form
// ====================================

if (forgotPassword) {

    forgotPassword.addEventListener("click", function () {

        clearErrors();

        loginForm.hidden = true;
        resetSection.hidden = false;

        document.querySelector("#resetEmail").value =
            emailInput.value.trim();

        document.querySelector("#resetEmail").focus();

    });

}


// ====================================
// 10. Back to Login
// ====================================

if (backToLogin) {

    backToLogin.addEventListener("click", function () {

        resetSection.hidden = true;
        loginForm.hidden = false;

        resetForm.reset();

        showMessage(resetMessage, "");

        emailInput.focus();

    });

}


// ====================================
// 11. Reset Password (Demo Only)
// ====================================

if (resetForm) {

    resetForm.addEventListener("submit", function (event) {

        event.preventDefault();

        showMessage(resetMessage, "");

        let resetEmail = document
            .querySelector("#resetEmail")
            .value.trim()
            .toLowerCase();

        let newPassword = document
            .querySelector("#resetPassword")
            .value;

        // Validate email
        if (!validIBAEmail(resetEmail)) {

            showMessage(
                resetMessage,
                "Please enter a valid @iba.edu.pk email."
            );

            return;
        }

        // Validate password
        if (newPassword.length < 8) {

            showMessage(
                resetMessage,
                "Password must be at least 8 characters."
            );

            return;
        }

        // Get registered users
        let users = getData("users");

        if (!Array.isArray(users)) {
            users = [];
        }

        // Find registered account
        let foundUser = users.find(function (user) {

            return (
                typeof user.email === "string" &&
                user.email.trim().toLowerCase() === resetEmail
            );

        });

        if (!foundUser) {

            showMessage(
                resetMessage,
                "No registered account found with this email."
            );

            return;
        }

        // Update demo password
        foundUser.password = newPassword;

        saveData("users", users);

        // Return to login
        backToLogin.click();

        emailInput.value = resetEmail;

        showMessage(
            loginMessage,
            "Password updated successfully. Sign in with your new password.",
            true
        );

    });

}
