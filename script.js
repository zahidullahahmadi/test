
// ==========================================
// 1. Show / Hide Password
// ==========================================

function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);

    if (!input) return;

    if (input.type === "password") {
        input.type = "text";
        button.textContent = "Hide";
    } else {
        input.type = "password";
        button.textContent = "Show";
    }
}


// ==========================================
// 2. Success Modal
// ==========================================

function showModal(title, message) {
    const modal = document.getElementById("successModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalMessage = document.getElementById("modalMessage");

    if (modal && modalTitle && modalMessage) {
        modalTitle.textContent = title;
        modalMessage.textContent = message;
        modal.style.display = "flex";
    }
}


// ==========================================
// 3. Close Modal
// ==========================================

function closeModal() {
    const modal = document.getElementById("successModal");

    if (modal) {
        modal.style.display = "none";
    }

    if (document.getElementById("registerForm")) {
        window.location.href = "index.html";
    }
}


// ==========================================
// 4. Password Strength
// ==========================================

function passwordScore(password) {
    let score = 0;

    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    return score;
}


// ==========================================
// 5. API URL
// ==========================================

function getApiUrl(path) {
    const hostname = window.location.hostname;

    if (hostname === "localhost" || hostname === "127.0.0.1") {
        return `http://${hostname}:3000${path}`;
    }

    return new URL(path, window.location.origin).href;
}


// ==========================================
// 6. Initialize Website
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const passwordInput = document.getElementById("password");

    const strengthFill = document.getElementById("strengthFill");

    const strengthText = document.getElementById("strengthText");

    const registerForm = document.getElementById("registerForm");

    const loginForm = document.getElementById("loginForm");


    // ==========================================
    // 7. Password Strength Indicator
    // ==========================================

    if (passwordInput && strengthFill && strengthText) {

        passwordInput.addEventListener("input", function () {

            const password = this.value;
            const score = passwordScore(password);

            strengthFill.style.width = (score * 20) + "%";

            if (!password) {

                strengthFill.style.width = "0%";
                strengthText.textContent =
                    "Password must contain at least 12 characters.";

            } else if (score < 3) {

                strengthFill.style.background = "#dc2626";
                strengthText.textContent = "Weak password";

            } else if (score < 5) {

                strengthFill.style.background = "#f59e0b";
                strengthText.textContent = "Medium password";

            } else {

                strengthFill.style.background = "#16a34a";
                strengthText.textContent = "Strong password";
            }

        });
    }


    // ==========================================
    // 8. Registration Form
    // ==========================================

    if (registerForm) {

        registerForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const errorMessage = document.getElementById("errorMessage");

            const submitButton =
                registerForm.querySelector('button[type="submit"]');

            const password = document.getElementById("password").value;

            const confirmPassword =
                document.getElementById("confirmPassword").value;

            errorMessage.textContent = "";

            // Check Password Strength

            if (passwordScore(password) !== 5) {

                errorMessage.textContent =
                    "Password must contain 12 characters, uppercase, lowercase, numbers and symbols.";

                return;
            }

            // Check Password Confirmation

            if (password !== confirmPassword) {

                errorMessage.textContent =
                    "Passwords do not match.";

                return;
            }

            // Collect All Registration Inputs

            const registrationData = {

                fullname:
                    document.getElementById("fullname").value.trim(),

                fname:
                    document.getElementById("fname").value.trim(),

                email:
                    document.getElementById("email").value.trim(),

                phone:
                    document.getElementById("phone").value.trim(),

                jobTitle:
                    document.getElementById("jobTitle").value.trim(),

                organization:
                    document.getElementById("organization").value.trim(),

                address:
                    document.getElementById("address").value.trim(),

                password: password

            };

            const registrationUrl = getApiUrl("/api/register");

            submitButton.disabled = true;
            submitButton.textContent = "Creating Account...";

            try {

                const response = await fetch(registrationUrl, {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(registrationData)

                });

                const result = await response.json();

                if (!response.ok) {

                    errorMessage.textContent =
                        result.message || "Registration failed.";

                    return;
                }

                registerForm.reset();

                if (strengthFill) {
                    strengthFill.style.width = "0%";
                }

                if (strengthText) {
                    strengthText.textContent =
                        "Password must contain at least 12 characters.";
                }

                showModal(
                    "Congratulations!",
                    "Your account and all registration information have been saved successfully."
                );

            } catch (error) {

                console.error("Registration Error:", error);

                errorMessage.textContent =
                    "Could not connect to the server. Please try again.";

            } finally {

                submitButton.disabled = false;
                submitButton.textContent = "Create Account";

            }

        });

    }


    // ==========================================
    // 9. Login Form
    // ==========================================

    if (loginForm) {

        loginForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const errorMessage =
                document.getElementById("errorMessage");

            const submitButton =
                loginForm.querySelector('button[type="submit"]');

            const loginUrl = getApiUrl("/api/login");

            errorMessage.textContent = "";

            submitButton.disabled = true;
            submitButton.textContent = "Signing In...";

            try {

                const response = await fetch(loginUrl, {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        email:
                            document.getElementById("email").value.trim(),

                        password:
                            document.getElementById("password").value

                    })

                });

                const result = await response.json();

                if (!response.ok) {

                    errorMessage.textContent =
                        result.message || "Login failed.";

                    return;
                }

                loginForm.reset();

                window.location.href = "offer.html";

            } catch (error) {

                console.error("Login Error:", error);

                errorMessage.textContent =
                    "Could not connect to the server.";

            } finally {

                submitButton.disabled = false;
                submitButton.textContent = "Sign In";

            }

        });

    }

});


// ==========================================
// 10. Claim Internet Offer
// ==========================================

function claimOffer() {

    const modal = document.getElementById("successModal");

    if (modal) {
        modal.style.display = "flex";
    }

}


// ==========================================
// 11. Return to Home Page
// ==========================================

function continuePage() {
    window.location.href = "index.html";
}
