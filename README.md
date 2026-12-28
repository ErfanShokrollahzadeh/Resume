# Resume Project

## Introduction

This project is a personal resume website for Erfan Shokrollahzadeh. It showcases his skills, work samples, certificates, and contact information. The website is built using HTML, CSS, and JavaScript.

## Installation

To install and run this project locally, follow these steps:

1. Clone the repository:
   ```bash
   git clone https://github.com/ErfanShokrollahzadeh/Resume.git
   ```

2. Navigate to the project directory:
   ```bash
   cd Resume
   ```

3. Open the `index.html` file in your preferred web browser.

## Usage

To use this project, simply open the `index.html` file in your web browser. You can navigate through the different sections of the resume, view work samples, and contact Erfan Shokrollahzadeh using the provided contact information.

## Contact

For any inquiries or questions, please contact Erfan Shokrollahzadeh at:

- Email: erfan.shokr300@gmail.com
- Telegram: [ERFANsorena80](https://t.me/ERFANsorena80)
- Instagram: [erfan_shokrollahzadeh](https://www.instagram.com/erfan_shokrollahzadeh)
- Twitter: [erfan_shokr](https://twitter.com/erfan_shokr)
- LinkedIn: [Erfan Shokrollahzadeh](https://www.linkedin.com/in/erfan-shokrollahzadeh-babb95216/)
- Skype: [XgJedj6R3jL3](https://join.skype.com/invite/XgJedj6R3jL3)
- GitHub: [ErfanShokrollahzadeh](https://github.com/ErfanShokrollahzadeh)
- Stack Overflow: [Erfan Shokrollahzadeh](https://stackoverflow.com/users/18267139/erfan-shokrollahzadeh?tab=profile)
- Facebook: [Erfan Shokrollahzadeh](https://www.facebook.com/profile.php?id=100082935861062)

## Work sample performance

Work sample cards use compressed WebP previews from `assets/img/portfolio-thumbs/`.
Keep the original screenshot when adding a project, and reference it through
`data-zoom-src` (gallery) or the original lightbox link (home page). Give the
preview its intrinsic width and height, use `decoding="async"`, and use
`loading="lazy"` below the first row. Videos use `preload="none"` until they
approach the viewport; their original sources are unchanged.

Check the gallery's asset paths and progressive-loading configuration with:

```bash
python3 -m unittest discover -s tests -v
```

## Contact form and Gmail delivery

All ten forms (light/dark, Persian/English, one-page, and home pages) share
`assets/js/contact-form.js`. This sends directly to EmailJS's documented
browser-compatible REST API using the existing public key, service and
template. The Gmail connection was verified with a test message on 2026-12-28.

If delivery stops, open the [EmailJS dashboard](https://dashboard.emailjs.com/):
- In **Email Services**, check that the existing Gmail connection is active.
- In **Email Templates**, keep the recipient fixed to your own Gmail address.
  Set Reply-To to `{{email}}` (or `{{reply_to}}`), subject to `{{subject}}`,
  and include `{{name}}`, `{{time}}`, and `{{message}}` in the body.
- In **Account/Security**, allow the site's production origin
  `https://erfanshokrollahzadeh.github.io`. Consider EmailJS's server-side
  CAPTCHA and rate-limit options for public forms; the client checks are
  not a substitute for provider-side anti-abuse controls.

Never put Gmail app passwords, SMTP passwords or private API keys in client
JavaScript. The old, unused Node mailer was removed; revoke any previously
committed Gmail app password in your Google account.

Run the contact-form regression tests:

```bash
python3 -m unittest discover -s tests -v
node --test tests/contact-form.test.js
```
