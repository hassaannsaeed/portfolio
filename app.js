const mobileMenu = document.querySelector('.mobile-menu');

if (mobileMenu) {
    mobileMenu.addEventListener('click', (event) => {
        const link = event.target.closest('a');
        if (!link || link.hasAttribute('download')) return;

        mobileMenu.open = false;
        if (link.pathname === window.location.pathname && link.hash) {
            document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
        }
    });

    document.addEventListener('click', (event) => {
        if (!mobileMenu.contains(event.target)) mobileMenu.open = false;
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && mobileMenu.open) {
            mobileMenu.open = false;
            mobileMenu.querySelector('summary').focus();
        }
    });

    window.matchMedia('(max-width: 46rem)').addEventListener('change', () => {
        mobileMenu.open = false;
    });
}

const emailAddress = document.querySelector('#email-address');
const copyStatus = document.querySelector('#copy-status');
const contactForm = document.querySelector('#contact-form');

if (copyStatus && navigator.clipboard?.writeText) {
    document.querySelectorAll('[data-copy-from]').forEach((button) => {
        const source = document.getElementById(button.dataset.copyFrom);
        button.hidden = false;
        button.addEventListener('click', async () => {
            copyStatus.textContent = '';
            try {
                await navigator.clipboard.writeText(source.textContent.trim().replace(/\s+/g, ' '));
                copyStatus.textContent = 'Copied to clipboard.';
            } catch {
                copyStatus.textContent = 'Select the contact text to copy it.';
            }
        });
    });
}

if (emailAddress && contactForm) {
    contactForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const fields = new FormData(contactForm);
        const name = fields.get('name').trim();
        const email = fields.get('email').trim();
        const message = fields.get('message').trim();
        const messageField = contactForm.elements.namedItem('message');

        if (!name || !message) {
            const emptyField = name ? messageField : contactForm.elements.namedItem('name');
            emptyField.value = '';
            emptyField.reportValidity();
            return;
        }

        const subject = encodeURIComponent('Portfolio inquiry from ' + name);
        const body = encodeURIComponent('Name: ' + name + '\r\nEmail: ' + email + '\r\n\r\n' + message.replace(/\r?\n/g, '\r\n'));
        window.location.href = emailAddress.href + '?subject=' + subject + '&body=' + body;
    });

    contactForm.hidden = false;
}
