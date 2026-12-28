/* Single contact-form handler for the static portfolio (no SMTP secrets). */
(function () {
    'use strict';

    // Existing EmailJS account; the public key identifies a predefined template.
    // The destination is fixed in the EmailJS dashboard, never in visitor input.
    const config = {
        endpoint: 'https://api.emailjs.com/api/v1.0/email/send',
        serviceId: 'service_97uc2lq',
        templateId: 'template_mllqf5a',
        publicKey: 'XdTDwuULXQ2B1FbVu',
        fallbackEmail: 'erfan.shokr300@gmail.com'
    };
    const copy = {
        en: {
            pending: 'Sending your message…',
            success: 'Thank you! Your message has been sent successfully.',
            invalid: 'Please enter your name, a valid email address, and a message.',
            error: 'We could not confirm delivery. Your message is still here; please try again shortly or email ',
            limited: 'Please wait a moment before sending another message.',
            subject: 'Portfolio contact message'
        },
        fa: {
            pending: 'در حال ارسال پیام…',
            success: 'سپاس! پیام شما با موفقیت ارسال شد.',
            invalid: 'لطفاً نام، ایمیل معتبر و متن پیام خود را وارد کنید.',
            error: 'ارسال پیام تأیید نشد. متن پیام حفظ شده است؛ لطفاً دوباره تلاش کنید یا مستقیماً ایمیل بزنید: ',
            limited: 'لطفاً کمی صبر کنید و سپس دوباره پیام ارسال کنید.',
            subject: 'پیام جدید از سایت شخصی'
        }
    };

    document.querySelectorAll('form[data-contact-form]').forEach(function (form) {
        const labels = copy[form.dataset.contactForm] || copy.en;
        const status = form.querySelector('[data-contact-status]');
        const button = form.querySelector('button[type="submit"]');
        let sending = false;
        let lastAttempt = -Infinity;

        function show(message, state, fallback) {
            status.textContent = message;
            status.dataset.state = state;
            if (fallback) {
                const link = document.createElement('a');
                link.href = 'mailto:' + config.fallbackEmail;
                link.textContent = config.fallbackEmail;
                status.appendChild(link);
            }
            status.hidden = false;
        }

        form.addEventListener('submit', async function (event) {
            event.preventDefault();
            if (sending) return;
            const data = new FormData(form);
            const value = key => String(data.get(key) || '').trim();
            const name = value('name');
            const email = value('email');
            const subject = value('subject') || labels.subject;
            const message = value('message');

            if (!form.checkValidity() || !name || !email || !message ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
                name.length > 100 || email.length > 254 ||
                subject.length > 200 || message.length > 5000 || value('website')) {
                show(labels.invalid, 'error');
                return;
            }
            if (Date.now() - lastAttempt < 2000) {
                show(labels.limited, 'error');
                return;
            }

            sending = true;
            lastAttempt = Date.now();
            button.disabled = true;
            form.setAttribute('aria-busy', 'true');
            show(labels.pending, 'pending');
            // Prevent edits during sending so a successful reset cannot discard new input.
            const fields = Array.from(form.querySelectorAll('input:not([type="hidden"]), textarea'))
                .map(field => ({ field, readOnly: field.readOnly }));
            fields.forEach(({ field }) => { field.readOnly = true; });
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 20000);

            try {
                const response = await fetch(config.endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'omit',
                    signal: controller.signal,
                    body: JSON.stringify({
                        service_id: config.serviceId,
                        template_id: config.templateId,
                        user_id: config.publicKey,
                        template_params: {
                            // Support the existing template's fields as well as EmailJS defaults.
                            name,
                            from_name: name,
                            email,
                            reply_to: email,
                            subject,
                            time: new Date().toLocaleString(),
                            // Guarantee the address and subject are visible even if the template
                            // currently only displays its `message` variable.
                            message: 'Reply email: ' + email + '\nSubject: ' + subject + '\n\n' + message
                        }
                    })
                });
                if (!response.ok) {
                    if (response.status === 429) {
                        show(labels.limited, 'error');
                        return;
                    }
                    throw new Error('EmailJS returned ' + response.status);
                }
                form.reset();
                show(labels.success, 'success');
            } catch (error) {
                // A network timeout may mean the provider received the request; do not auto-retry.
                show(labels.error, 'error', true);
            } finally {
                clearTimeout(timeout);
                fields.forEach(({ field, readOnly }) => { field.readOnly = readOnly; });
                form.removeAttribute('aria-busy');
                button.disabled = false;
                sending = false;
            }
        });
    });
}());
