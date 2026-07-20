document.addEventListener('DOMContentLoaded', () => {
    if (api.isLoggedIn()) {
        window.location.href = 'feed.html';
        return;
    }

    // Register Form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = registerForm.querySelector('button[type="submit"]');
            const originalText = btn.innerHTML;

            try {
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
                btn.disabled = true;

                const data = {
                    fullName: document.getElementById('fullName').value.trim(),
                    username: document.getElementById('username').value.trim(),
                    email: document.getElementById('email').value.trim(),
                    password: document.getElementById('password').value
                };

                const confirmPassword = document.getElementById('confirmPassword').value;

                if (data.password !== confirmPassword) {
                    showToast('Passwords do not match!', 'error');
                    return;
                }

                if (data.password.length < 6) {
                    showToast('Password must be at least 6 characters!', 'error');
                    return;
                }

                const result = await api.register(data);
                localStorage.setItem('token', result.token);
                api.saveUser(result.user);
                showToast('Account created successfully', 'success');

                setTimeout(() => {
                    window.location.href = 'feed.html';
                }, 1000);

            } catch (error) {
                showToast(error.message, 'error');
            } finally {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });
    }

    // Login Form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = loginForm.querySelector('button[type="submit"]');
            const originalText = btn.innerHTML;

            try {
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
                btn.disabled = true;

                const data = {
                    email: document.getElementById('email').value.trim(),
                    password: document.getElementById('password').value
                };

                const result = await api.login(data);
                localStorage.setItem('token', result.token);
                api.saveUser(result.user);
                showToast('Welcome back', 'success');

                setTimeout(() => {
                    window.location.href = 'feed.html';
                }, 1000);

            } catch (error) {
                showToast(error.message, 'error');
            } finally {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });
    }

    // Password Toggle
    document.querySelectorAll('.toggle-password').forEach(toggle => {
        toggle.addEventListener('click', () => {
            const input = toggle.previousElementSibling;
            if (input.type === 'password') {
                input.type = 'text';
                toggle.classList.replace('fa-eye', 'fa-eye-slash');
            } else {
                input.type = 'password';
                toggle.classList.replace('fa-eye-slash', 'fa-eye');
            }
        });
    });
});

function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}