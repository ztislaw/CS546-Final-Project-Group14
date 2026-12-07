(function () {
    function AuthErr(message) {
        const err = new Error(message);
        err.status = 400;
        return err;
    }

    const isPW = str => /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^a-zA-Z0-9\s])\S+$/.test(str);

    function authEmailVal(email) {
        if (email === undefined || email === null || typeof email !== "string" || email.trim().length === 0) {
            throw AuthErr("email must be supplied and a string");
        }
        email = email.toLowerCase().trim()
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) throw AuthErr("You must input an email")
        const domain = email.split('@')[1];
        if (domain !== "stevens.edu") throw AuthErr("email must be part of the Stevens domain");
        return email
    }

    function authPasswordVal(password) {
        if (password === undefined || password === null || typeof password !== "string") throw AuthErr("password must be supplied and a string");
        if (password.length < 8) throw AuthErr("password must have 8 or more chars");
        if (!isPW(password)) throw AuthErr("password must contain a capital, lowercase, a digit, and a special character with no spaces");
        return password;
    }

    function authLoginVal(login) {
        if (login === undefined || login === null || typeof login !== "string" || login.length === 0) throw AuthErr("login must be supplied and a non-empty string");
        return login
    }

    function showError(message) {
        const errorEl = document.getElementById('error-message');
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.hidden = false;
        }
    }

    function clearError() {
        const errorEl = document.getElementById('error-message');
        if (errorEl) {
            errorEl.textContent = '';
            errorEl.hidden = true;
        }
    }

    function clearStatus() {
        const statusEl = document.getElementById('status-message')
        if (statusEl) {
            statusEl.textContent = '';
            statusEl.hidden = true;
        }
    }

    const registerForm = document.getElementById("register-form")
    const signinForm = document.getElementById("login-form")
    const resendForm = document.getElementById("resend-form")

    if (registerForm) {
        registerForm.addEventListener("submit", (event) => {
            clearError()
            try {
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;
                const confirmPassword = document.getElementById('confirmPassword').value;

                authEmailVal(email);
                authPasswordVal(password);
                if (confirmPassword !== password) {
                    throw new Error('Password and Confirm Password must match.');
                }
            } catch (e) {
                event.preventDefault();
                showError(e.message);
            }
        })
    }

    if (signinForm) {
        signinForm.addEventListener("submit", (event) => {
            clearError();
            try {
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;

                authEmailVal(email);
                authLoginVal(password);
            } catch (e) {
                event.preventDefault();
                showError(e.message);
            }
        })
    }

    if (resendForm) {
        resendForm.addEventListener("submit", (event) => {
            clearError();
            clearStatus();
            try {
                const email = document.getElementById('email').value;

                authEmailVal(email);
            } catch (e) {
                event.preventDefault();
                showError(e.message);
            }
        })
    }
}());