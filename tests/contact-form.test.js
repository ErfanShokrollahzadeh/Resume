/* Unit tests without network requests or real emails. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname, '../assets/js/contact-form.js'), 'utf8');

function harness(values, fetchImpl, locale = 'en') {
    let handler;
    let resetCount = 0;
    const requests = [];
    const fields = [{ readOnly: false }, { readOnly: false }, { readOnly: false }];
    const attrs = {};
    const button = { disabled: false };
    const status = {
        hidden: true,
        dataset: {},
        textContent: '',
        appendChild(link) { this.link = link; }
    };
    const form = {
        dataset: { contactForm: locale },
        querySelector(selector) { return selector === '[data-contact-status]' ? status : button; },
        querySelectorAll() { return fields; },
        addEventListener(type, listener) { assert.equal(type, 'submit'); handler = listener; },
        checkValidity() { return true; },
        setAttribute(key, value) { attrs[key] = value; },
        removeAttribute(key) { delete attrs[key]; },
        reset() { resetCount++; }
    };
    const document = {
        querySelectorAll(selector) { assert.equal(selector, 'form[data-contact-form]'); return [form]; },
        createElement() { return {}; }
    };
    const context = {
        document, AbortController, setTimeout, clearTimeout,
        FormData: class { get(key) { return values[key]; } },
        fetch: async (url, options) => {
            requests.push({ url, body: JSON.parse(options.body), options });
            return fetchImpl();
        }
    };
    vm.runInNewContext(script, context);
    return {
        status, button, fields, attrs, requests,
        get resetCount() { return resetCount; },
        submit() {
            return handler({ preventDefault() {} });
        }
    };
}
const valid = { name: 'Visitor', email: 'visitor@example.com', subject: 'Project inquiry', message: 'Hello', website: '' };

test('success sends one request with reply address, subject and original message', async () => {
    const h = harness(valid, async () => ({ ok: true, status: 200 }));
    await h.submit();
    assert.equal(h.requests.length, 1);
    const { url, body, options } = h.requests[0];
    assert.equal(url, 'https://api.emailjs.com/api/v1.0/email/send');
    assert.equal(options.method, 'POST');
    assert.equal(body.template_params.reply_to, valid.email);
    assert.equal(body.template_params.email, valid.email);
    assert.equal(body.template_params.subject, valid.subject);
    assert.match(body.template_params.message, /visitor@example\.com[\s\S]*Project inquiry[\s\S]*Hello/);
    assert.ok(!('to_email' in body.template_params));
    assert.equal(h.resetCount, 1);
    assert.equal(h.status.dataset.state, 'success');
    assert.equal(h.button.disabled, false);
    assert.ok(h.fields.every(field => !field.readOnly));
});

test('network failure preserves form values and offers direct email', async () => {
    const h = harness(valid, async () => { throw new Error('offline'); });
    await h.submit();
    assert.equal(h.resetCount, 0);
    assert.equal(h.status.dataset.state, 'error');
    assert.match(h.status.link.href, /^mailto:/);
    assert.equal(h.button.disabled, false);
    assert.ok(!('aria-busy' in h.attrs));
});

test('provider failure is not treated as success', async () => {
    const h = harness(valid, async () => ({ ok: false, status: 422 }));
    await h.submit();
    assert.equal(h.resetCount, 0);
    assert.equal(h.status.dataset.state, 'error');
});

test('invalid visitor data and honeypot submissions never reach provider', async () => {
    for (const data of [{ ...valid, email: 'invalid' }, { ...valid, message: '   ' }, { ...valid, website: 'spam' }]) {
        const h = harness(data, () => { throw new Error('unexpected network request'); });
        await h.submit();
        assert.equal(h.requests.length, 0);
        assert.equal(h.status.dataset.state, 'error');
    }
});

test('duplicate clicks during delivery do not send two requests', async () => {
    let resolve;
    const h = harness(valid, () => new Promise(r => { resolve = r; }));
    const first = h.submit();
    assert.equal(h.button.disabled, true);
    await h.submit();
    assert.equal(h.requests.length, 1);
    resolve({ ok: true, status: 200 });
    await first;
    assert.equal(h.resetCount, 1);
});

test('home-page forms use an appropriate default subject and Persian feedback', async () => {
    const h = harness({ ...valid, subject: '' }, async () => ({ ok: true, status: 200 }), 'fa');
    await h.submit();
    assert.equal(h.requests[0].body.template_params.subject, 'پیام جدید از سایت شخصی');
    assert.match(h.status.textContent, /موفقیت/);
});
