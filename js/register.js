const form = document.querySelector("#registerForm");
const emailInput = document.querySelector("#email");
const otpInput = document.querySelector("#email-otp");
const otpButton = document.querySelector("#send-otp-button");
const otpMessage = document.querySelector("#otp-message");

otpButton?.addEventListener("click", async () => {
    const email = emailInput.value.trim().toLowerCase();
    if (!email) return alert("Enter your university email address first.");
    if (!/^[^\s@]+@iba-suk\.edu\.pk$/.test(email)) {
        otpMessage.textContent = "Use your official Sukkur IBA email ending in @iba-suk.edu.pk.";
        otpMessage.classList.add("error");
        return;
    }

    otpButton.disabled = true;
    const original = otpButton.textContent;
    otpButton.textContent = "Sending...";
    try {
        const response = await fetch("/api/auth/send-registration-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ email })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not send OTP.");
        otpMessage.textContent = data.message;
        otpMessage.classList.remove("error");
        otpMessage.classList.add("success");
        otpButton.textContent = "OTP Sent";
    } catch (error) {
        alert(error.message);
        otpButton.disabled = false;
        otpButton.textContent = original;
    }
});

emailInput?.addEventListener("input", () => {
    otpButton.disabled = false;
    otpButton.textContent = "Send OTP";
    otpMessage.textContent = "Please use your official Sukkur IBA email address.";
    otpMessage.classList.remove("error", "success");
});

form?.addEventListener("submit", async event => {
    event.preventDefault();
    const fullname = document.querySelector("#fullname").value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const confirmEmail = document.querySelector("#confirm-email").value.trim().toLowerCase();
    const password = document.querySelector("#password").value;
    const confirmPassword = document.querySelector("#confirm-password").value;
    const department = document.querySelector("#department").value;
    const program = document.querySelector("#program").value;
    const semester = document.querySelector("#semester").value;
    const phone = document.querySelector("#phone").value.trim();
    const otp = otpInput.value.trim();

    if (!fullname || !email || !confirmEmail || !password || !confirmPassword ||
        !department || !program || !semester) {
        return alert("Please complete all required fields.");
    }
    if (email !== confirmEmail) return alert("Email addresses do not match.");
    if (!/^[^\s@]+@iba-suk\.edu\.pk$/.test(email)) {
        return alert("Use your official Sukkur IBA email ending in @iba-suk.edu.pk.");
    }
    if (password !== confirmPassword) return alert("Passwords do not match.");
    if (password.length < 8) return alert("Password must contain at least 8 characters.");
    if (!/^\d{6}$/.test(otp)) return alert("Enter the 6-digit OTP sent to your university email.");
    if (!document.querySelector("#terms").checked) return alert("Please accept the terms and conditions.");

    const button = form.querySelector('button[type="submit"]');
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Creating Account...";
    try {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ fullname, email, password, department, program, semester, phone, otp })
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.errors?.[0]?.msg || data.message || "Registration failed.");
        }
        alert("Registration successful. You are now signed in.");
        location.assign(data.redirect || "/index.html");
    } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = original;
    }
});
