document.addEventListener('DOMContentLoaded', () => {
    // ========== Toast Notification System ==========
    const toastContainer = document.getElementById('toast-container');

    // Global click listener for dismissing non-persistent toasts
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.toast')) {
            const toasts = document.querySelectorAll('.toast:not(.persistent)');
            toasts.forEach(t => dismissToast(t));
        }
    });

    function showToast(message, type = 'info', duration = 2000, persistent = false) {
        const toast = document.createElement('div');
        toast.className = `toast ${type} ${persistent ? 'persistent' : ''}`;

        const icons = {
            success: '✓',
            error: '✕',
            info: 'ℹ',
            warning: '⚠'
        };

        toast.innerHTML = `
            <span class="toast-icon">${icons[type] || icons.info}</span>
            <span class="toast-message"></span>
            <button class="toast-close" aria-label="Close">×</button>
        `;

        toast.querySelector(".toast-message").textContent = message;

        // Ensure toastContainer exists before appending
        if (toastContainer) {
            toastContainer.appendChild(toast);
        } else {
            console.error('Toast container not found. Please add a div with id="toast-container" to your HTML.');
            return null; // Return null if container not found
        }

        // Close button functionality
        const closeBtn = toast.querySelector('.toast-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // Prevent triggering global dismiss
                dismissToast(toast);
            });
        }

        // Auto dismiss
        if (!persistent && duration > 0) {
            setTimeout(() => {
                dismissToast(toast);
            }, duration);
        }

        return toast;
    }

    function dismissToast(toast) {
        if (toast && toast.parentNode && !toast.classList.contains('hiding')) { // Check if toast still exists in DOM and not already hiding
            toast.classList.add('hiding');
            setTimeout(() => {
                if (toast.parentNode) { // Check again before removing
                    toast.remove();
                }
            }, 300);
        }
    }

    // ========== Form Validation Utilities ==========
    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    function validatePhone(phone) {
        const re = /^1[3-9]\d{9}$/; // Chinese mobile number
        return re.test(phone);
    }

    function validateDate(dateString) {
        const date = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return date >= today;
    }

    function setFieldError(field, message) {
        const formGroup = field.closest('.form-group');
        if (!formGroup) { // Fallback if .form-group is not found
            field.classList.add('error');
            return;
        }
        field.classList.add('error');
        formGroup.classList.add('has-error');

        let errorMsg = formGroup.querySelector('.error-message');
        if (!errorMsg) {
            errorMsg = document.createElement('span');
            errorMsg.className = 'error-message';
            formGroup.appendChild(errorMsg);
        }
        errorMsg.textContent = message;
    }

    function clearFieldError(field) {
        const formGroup = field.closest('.form-group');
        if (!formGroup) { // Fallback if .form-group is not found
            field.classList.remove('error');
            return;
        }
        field.classList.remove('error');
        field.classList.add('success');
        formGroup.classList.remove('has-error');

        const errorMsg = formGroup.querySelector('.error-message');
        if (errorMsg) {
            errorMsg.textContent = '';
        }
    }

    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    // Simple parallax effect for hero
    const heroBg = document.getElementById('hero-bg');
    window.addEventListener('scroll', () => {
        const scrollValue = window.scrollY;
        if (heroBg) {
            heroBg.style.transform = `translateY(${scrollValue * 0.5}px)`;
        }
    });

    // Intersection Observer for fade-in animations
    const observerOptions = {
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Add animation classes to elements
    const animateElements = document.querySelectorAll('.character-card, .about-text, .section-title');
    animateElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
        observer.observe(el);
    });

    // Reservation Modal Logic
    const modal = document.getElementById('reservation-modal');
    const openModalBtns = document.querySelectorAll('.btn-primary'); // Assuming all primary buttons trigger modal for now, or add specific class
    const closeModalBtn = document.querySelector('.close-modal');
    const reservationForm = document.getElementById('reservation-form');

    // Open modal
    openModalBtns.forEach(btn => {
        // Exclude the retrieve code button explicitly
        if (btn.id !== 'retrieve-code-btn' && !btn.closest('#retrieve-modal') && (btn.textContent.includes('预约') || btn.textContent.includes('购票'))) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                modal.classList.add('show');
            });
        }
    });

    // Close modal
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            modal.classList.remove('show');
        });
    }

    // Close on outside click
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });

    // ========== Enhanced Form Submission with Validation ==========
    if (reservationForm) {
        const submitBtn = document.getElementById('submit-btn');
        const nameField = document.getElementById('name');
        const phoneField = document.getElementById('phone');
        const emailField = document.getElementById('email');
        const ticketsField = document.getElementById('tickets');
        const dateField = document.getElementById('date');

        // Real-time validation
        if (emailField) {
            emailField.addEventListener('blur', () => {
                if (emailField.value && !validateEmail(emailField.value)) {
                    setFieldError(emailField, '请输入有效的邮箱地址');
                } else if (emailField.value) {
                    clearFieldError(emailField);
                }
            });
        }

        if (phoneField) {
            phoneField.addEventListener('blur', () => {
                if (phoneField.value && !validatePhone(phoneField.value)) {
                    setFieldError(phoneField, '请输入有效的手机号码（11位数字）');
                } else if (phoneField.value) {
                    clearFieldError(phoneField);
                }
            });
        }

        if (dateField) {
            dateField.addEventListener('change', () => {
                if (dateField.value && !validateDate(dateField.value)) {
                    setFieldError(dateField, '请选择今天或之后的日期');
                } else if (dateField.value) {
                    clearFieldError(dateField);
                }
            });
        }

        if (submitBtn) {
            submitBtn.addEventListener('click', async (e) => {
                e.preventDefault();

                if (submitBtn.disabled) return; // Prevent double submit

                // Comprehensive validation
                let isValid = true;

                if (nameField) {
                    if (!nameField.value.trim()) {
                        setFieldError(nameField, '请输入您的姓名');
                        isValid = false;
                    } else {
                        clearFieldError(nameField);
                    }
                }

                if (phoneField) {
                    if (!phoneField.value.trim()) {
                        setFieldError(phoneField, '请输入手机号码');
                        isValid = false;
                    } else if (!validatePhone(phoneField.value)) {
                        setFieldError(phoneField, '请输入有效的手机号码（11位数字）');
                        isValid = false;
                    } else {
                        clearFieldError(phoneField);
                    }
                }

                if (emailField) {
                    if (!emailField.value.trim()) {
                        setFieldError(emailField, '请输入邮箱地址');
                        isValid = false;
                    } else if (!validateEmail(emailField.value)) {
                        setFieldError(emailField, '请输入有效的邮箱地址');
                        isValid = false;
                    } else {
                        clearFieldError(emailField);
                    }
                }

                if (ticketsField) {
                    if (!ticketsField.value || ticketsField.value < 1) {
                        setFieldError(ticketsField, '请选择购票数量');
                        isValid = false;
                    } else {
                        clearFieldError(ticketsField);
                    }
                }

                if (dateField) {
                    if (!dateField.value) {
                        setFieldError(dateField, '请选择观影日期');
                        isValid = false;
                    } else if (!validateDate(dateField.value)) {
                        setFieldError(dateField, '请选择今天或之后的日期');
                        isValid = false;
                    } else {
                        clearFieldError(dateField);
                    }
                }

                if (!isValid) {
                    showToast('请检查并修正表单中的错误', 'error');
                    return;
                }

                // Show loading state
                const originalBtnText = submitBtn.innerHTML;
                submitBtn.innerHTML = '<span class="spinner"></span> 提交中...';
                submitBtn.disabled = true;

                const formData = {
                    name: nameField ? nameField.value : '',
                    phone: phoneField ? phoneField.value : '',
                    email: emailField ? emailField.value : '',
                    tickets: ticketsField ? ticketsField.value : '',
                    date: dateField ? dateField.value : ''
                };

                try {
                    const response = await fetch('/api/reserve', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(formData)
                    });

                    const result = await response.json();

                    if (response.ok) {
                        showToast(`演示预约码：${result.code}`, 'success', 0, true); // Persistent toast
                        modal.classList.remove('show');
                        reservationForm.reset();
                        // Clear all success states
                        reservationForm.querySelectorAll('input').forEach(input => {
                            input.classList.remove('success', 'error');
                            const formGroup = input.closest('.form-group');
                            if (formGroup) {
                                formGroup.classList.remove('has-error');
                                const errorMsg = formGroup.querySelector('.error-message');
                                if (errorMsg) errorMsg.textContent = '';
                            }
                        });
                    } else {
                        showToast(`提交失败: ${result.message}`, 'error');
                    }
                } catch (error) {
                    console.error('Error:', error);
                    showToast('网络错误，请检查网络连接后重试', 'error');
                } finally {
                    submitBtn.innerHTML = originalBtnText;
                    submitBtn.disabled = false;
                }
            });
        } else {
            console.error('Submit button not found!');
        }
    } else {
        console.error('Reservation form not found!');
    }

    // ========== Reviews Logic ==========
    const reviewsMarquee = document.getElementById('reviews-marquee');
    const reviewForm = document.getElementById('review-form');

    async function fetchReviews() {
        if (!reviewsMarquee) return;

        try {
            const response = await fetch('/api/reviews');
            if (!response.ok) return;
            const reviews = await response.json();

            // Clear loading state
            reviewsMarquee.innerHTML = '';

            if (reviews.length === 0) {
                reviewsMarquee.innerHTML = '<div class="review-card"><p>暂无评论，快来抢沙发！</p></div>';
                return;
            }

            for (const review of [...reviews, ...reviews]) {
                const card = document.createElement('div');
                card.className = 'review-card';
                const header = document.createElement('div');
                header.className = 'review-header';
                for (const [className, text] of [['review-name', review.name], ['review-date', review.date]]) {
                    const span = document.createElement('span');
                    span.className = className;
                    span.textContent = text;
                    header.appendChild(span);
                }
                const content = document.createElement('div');
                content.className = 'review-content';
                content.textContent = review.content;
                card.append(header, content);
                reviewsMarquee.appendChild(card);
            }

        } catch (error) {
            console.error('Error fetching reviews:', error);
        }
    }

    if (reviewForm) {
        reviewForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const nameInput = document.getElementById('review-name');
            const contentInput = document.getElementById('review-content');
            const submitBtn = reviewForm.querySelector('button');
            const originalText = submitBtn.textContent;

            if (submitBtn.disabled) return;

            if (!contentInput.value.trim()) {
                showToast('请输入评论内容', 'warning');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = '发布中...';

            try {
                const response = await fetch('/api/reviews', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name: nameInput.value.trim() || '匿名用户',
                        content: contentInput.value.trim()
                    })
                });

                const result = await response.json();

                if (response.ok) {
                    showToast('评论发布成功！', 'success');
                    reviewForm.reset();
                    fetchReviews(); // Refresh list
                } else {
                    showToast('发布失败: ' + result.message, 'error');
                }
            } catch (error) {
                showToast('网络错误，请重试', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }

    // Initial fetch
    fetchReviews();

    // ========== Newsletter Logic ==========
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const emailInput = document.getElementById('newsletter-email');
            const submitBtn = newsletterForm.querySelector('button');
            const originalText = submitBtn.textContent;

            if (submitBtn.disabled) return;

            if (!emailInput.value.trim() || !validateEmail(emailInput.value)) {
                showToast('请输入有效的邮箱地址', 'warning');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = '订阅中...';

            try {
                const response = await fetch('/api/subscribe', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: emailInput.value.trim() })
                });

                const result = await response.json();

                if (response.ok) {
                    showToast(result.message, 'success');
                    newsletterForm.reset();
                } else {
                    showToast(result.message, 'error');
                }
            } catch (error) {
                showToast('网络错误，请重试', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }

    // ========== Retrieve Code Logic ==========
    const retrieveBtn = document.getElementById('retrieve-code-btn');
    const retrieveModal = document.getElementById('retrieve-modal');
    const closeRetrieveBtn = document.getElementById('close-retrieve');
    const retrieveForm = document.getElementById('retrieve-form');

    if (retrieveBtn && retrieveModal) {
        retrieveBtn.addEventListener('click', (e) => {
            e.preventDefault();
            retrieveModal.classList.add('show');
        });

        if (closeRetrieveBtn) {
            closeRetrieveBtn.addEventListener('click', () => {
                retrieveModal.classList.remove('show');
            });
        }

        window.addEventListener('click', (e) => {
            if (e.target === retrieveModal) {
                retrieveModal.classList.remove('show');
            }
        });

        if (retrieveForm) {
            retrieveForm.addEventListener('submit', async (e) => {
                e.preventDefault();

                const phoneInput = document.getElementById('retrieve-phone');
                const emailInput = document.getElementById('retrieve-email');
                const submitBtn = retrieveForm.querySelector('button');
                const originalText = submitBtn.textContent;

                if (submitBtn.disabled) return;

                // Client-side validation
                if (!validatePhone(phoneInput.value)) {
                    showToast('请输入有效的手机号码', 'warning');
                    return;
                }
                if (!validateEmail(emailInput.value)) {
                    showToast('请输入有效的邮箱地址', 'warning');
                    return;
                }

                submitBtn.disabled = true;
                submitBtn.textContent = '发送中...';

                try {
                    const response = await fetch('/api/retrieve_code', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            phone: phoneInput.value.trim(),
                            email: emailInput.value.trim()
                        })
                    });

                    const result = await response.json();

                    if (response.ok) {
                        showToast(result.message, 'success');
                        retrieveModal.classList.remove('show');
                        retrieveForm.reset();
                    } else {
                        showToast(result.message, 'error');
                    }
                } catch (error) {
                    showToast('网络错误，请重试', 'error');
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }
            });
        }
    }

    // ========== Placeholder Links Handler ==========
    document.querySelectorAll('a[href="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            if (link.id !== 'retrieve-code-btn' && !link.classList.contains('logo')) {
                showToast('该功能即将上线，敬请期待！', 'info');
            }
        });
    });
});
