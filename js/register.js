
const registerForm = document.querySelector("#registerForm");
const verifyEmailButton = document.querySelector("#verifyEmailButton");
const emailVerificationStatus = document.querySelector("#emailVerificationStatus");
const emailInput = document.querySelector("#email");
const otpInput = document.querySelector("#email-otp");

let emailVerified = false;


// EMAIL OTP VERIFICATION

if (verifyEmailButton && emailVerificationStatus) {

    verifyEmailButton.addEventListener("click", async () => {

        const email = emailInput.value.trim().toLowerCase();

        if (!emailInput.checkValidity() || !email) {
            emailVerificationStatus.textContent = "Enter a valid university email first.";
            return;
        }

        const isSending = verifyEmailButton.textContent.trim() === "Send OTP";

        if (!isSending && !otpInput.value.trim()) {
            emailVerificationStatus.textContent = "Enter the verification code sent to your email.";
            return;
        }

        verifyEmailButton.disabled = true;

        emailVerificationStatus.textContent = isSending ? "Sending verification code..." : "Verifying code...";

        try {

            const response = await fetch(
                isSending ? "/api/auth/signup-otp" : "/api/auth/verify-signup-otp",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    credentials: "same-origin",

                    body: JSON.stringify(
                        isSending ? { email } : {
                              email,
                              otp: otpInput.value.trim()
                            }
                    )
                }
            );

            const result = await response.json();

            if (emailInput.value.trim().toLowerCase() !== email) {
                return;
            }

            if (!response.ok) {

                if (response.status === 410 || response.status === 429) {
                    verifyEmailButton.textContent = "Send OTP";
                    otpInput.value = "";
                }

                throw new Error(
                    result.message || "Email verification failed."
                );
            }

            if (isSending) {
                verifyEmailButton.textContent = "Verify OTP";
            } else {
                emailVerified = true;
                emailInput.readOnly = true;
                otpInput.readOnly = true;

                verifyEmailButton.textContent = "Email Verified";
            }
            emailVerificationStatus.textContent = result.message;

        } catch (error) {
            emailVerificationStatus.textContent = error.message;
        } finally {
            verifyEmailButton.disabled = emailVerified;
        }
    });

    emailInput.addEventListener("input", () => {

        if (!emailVerified && verifyEmailButton.textContent.trim() !== "Send OTP") {

            verifyEmailButton.textContent = "Send OTP";
            otpInput.value = "";

            emailVerificationStatus.textContent = "";
        }
    });
}

// REGISTRATION FORM SUBMISSION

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

        if (email !== confirmEmail) {
            return alert("Email addresses do not match.");
        }

        if (!emailVerified) {
            return alert("Please verify your email address before creating an account.");
        }
  
        if (password !== confirmPassword) {
            return alert("Passwords do not match.");
        }

        if (password.length < 8) {
            return alert("Password must contain at least 8 characters.");
        }

        if (!terms) {
            return alert("Please accept the terms and conditions.");
        }

        const button = registerForm.querySelector('button[type="submit"]');
        const originalText = button.textContent;

        button.disabled = true;
        button.textContent = "Creating Account...";

        try {

            const response = await fetch("/api/auth/register", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "same-origin",

                body: JSON.stringify({
                    fullname,
                    email,
                    password,
                    department,
                    program,
                    semester
                })
            });

            const result = await response.json();

            if (!response.ok) {

                const detail = result.errors?.[0]?.msg;

                throw new Error(detail || result.message || "Registration failed.");
            }

            alert(result.message || "Registration successful. Please sign in.");

            window.location.assign(result.redirect || "/login.html");

        } catch (error) {

            alert(error.message);

            button.disabled = false;
            button.textContent = originalText;
        }
    });
}
