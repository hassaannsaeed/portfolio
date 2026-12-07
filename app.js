function initDialogs() {
    const drawer = document.querySelector('#mobile-drawer');

    document.querySelectorAll('[data-open-dialog]').forEach((trigger) => {
        const dialog = document.getElementById(trigger.dataset.openDialog);
        if (typeof dialog?.showModal !== 'function') return;

        trigger.hidden = false;
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-controls', dialog.id);
        if (dialog === drawer) document.documentElement.classList.add('has-drawer');

        trigger.addEventListener('click', (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            if (!dialog.open) dialog.showModal();
        });

        dialog.addEventListener('click', (event) => {
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            const outside = event.clientX < bounds.left || event.clientX > bounds.right
                || event.clientY < bounds.top || event.clientY > bounds.bottom;
            if (outside) dialog.close();
        });
    });

    drawer?.querySelectorAll('a:not([download])').forEach((link) => {
        link.addEventListener('click', () => drawer.close());
    });

    matchMedia('(min-width: 768px)').addEventListener('change', ({ matches }) => {
        if (matches && drawer?.open) drawer.close();
    });
}

function openLinkedProject() {
    const item = document.getElementById(window.location.hash.slice(1));
    if (!item?.classList.contains('project-item')) return;
    item.querySelector('details').open = true;
}

function initContact() {
    const emailAddress = document.querySelector('#email-address');
    const copyStatus = document.querySelector('#copy-status');
    const form = document.querySelector('#contact-form');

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

    if (!emailAddress || !form) return;
    form.addEventListener('submit', (event) => {
        event.preventDefault();

        const fields = new FormData(form);
        const name = fields.get('name').trim();
        const email = fields.get('email').trim();
        const message = fields.get('message').trim();

        if (!name || !message) {
            const emptyField = form.elements.namedItem(name ? 'message' : 'name');
            emptyField.value = '';
            emptyField.reportValidity();
            return;
        }

        const subject = encodeURIComponent('Portfolio inquiry from ' + name);
        const body = encodeURIComponent('Name: ' + name + '\r\nEmail: ' + email + '\r\n\r\n' + message.replace(/\r?\n/g, '\r\n'));
        window.location.href = emailAddress.href + '?subject=' + subject + '&body=' + body;
    });
}

async function showPortfolioUpdate() {
    const link = document.querySelector('#latest-commit');
    if (!link) return;

    try {
        const response = await fetch('https://api.github.com/repos/hassaannsaeed/portfolio/commits/main');
        if (!response.ok) return;
        const data = await response.json();
        const message = data.commit?.message?.split('\n')[0].trim();
        const date = new Date(data.commit?.committer?.date);
        if (!message || !Number.isFinite(date.getTime()) || !/^[a-f0-9]{40}$/.test(data.sha)) return;

        const title = link.querySelector('#latest-commit-title');
        const time = link.querySelector('#latest-commit-time');
        title.textContent = message;
        title.title = message;
        time.dateTime = date.toISOString();
        time.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
        time.hidden = false;
        link.querySelector('#latest-commit-dot').hidden = false;
        link.href = 'https://github.com/hassaannsaeed/portfolio/commit/' + data.sha;
    } catch {
        // The GitHub history link also works when the public API is unavailable.
    }
}

initDialogs();
initContact();
openLinkedProject();
showPortfolioUpdate();
window.addEventListener('hashchange', openLinkedProject);

if (matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
    initBallHover();
    initWordJitter();
}

function initBallHover() {
    const card = document.getElementById('contact-cta');
    const canvas = document.getElementById('bubble-canvas');
    if (!card || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, dpr = 1;
    let active = false;
    let rafId = null;
    const pointer = { x: 0, y: 0 };

    const ball = { x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, angle: 0, stretch: 0, sv: 0 };

    function resize() {
        const rect = card.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = rect.width;
        h = rect.height;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function setPointer(e) {
        const rect = card.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
    }

    function drawBall(t) {
        if (ball.r < 0.5) return;
        const r = ball.r * (1 + 0.05 * Math.sin(t / 340));

        ctx.save();
        ctx.translate(ball.x, ball.y);
        ctx.rotate(ball.angle);
        // squash & stretch along the direction of travel
        ctx.scale(1 + ball.stretch, 1 - ball.stretch * 0.7);

        // flat, fully opaque purple circle (no gloss, no shadow, no transparency)
        ctx.fillStyle = '#7203a9';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function frame(t) {
        ctx.clearRect(0, 0, w, h);
        const targetR = active ? Math.min(w, h) * 0.17 : 0;

        // radius: springy pop-in (overshoots slightly), smooth ease-out on leave
        if (active) {
            ball.vr += (targetR - ball.r) * 0.18;
            ball.vr *= 0.78;
        } else {
            ball.vr += (targetR - ball.r) * 0.10;
            ball.vr *= 0.62;
        }
        ball.r = Math.max(0, ball.r + ball.vr);

        // position: soft spring toward the pointer
        ball.vx += (pointer.x - ball.x) * 0.06;
        ball.vy += (pointer.y - ball.y) * 0.06;
        ball.vx *= 0.84;
        ball.vy *= 0.84;
        ball.x += ball.vx;
        ball.y += ball.vy;

        // squash & stretch along travel direction
        const speed = Math.hypot(ball.vx, ball.vy);
        // jelly-like stretch: a spring, so it overshoots and wobbles back into shape
        ball.sv += (Math.min(speed / 38, 0.4) - ball.stretch) * 0.14;
        ball.sv *= 0.8;
        ball.stretch += ball.sv;
        if (speed > 0.4) {
            const a = Math.atan2(ball.vy, ball.vx);
            let diff = a - ball.angle;
            diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            ball.angle += diff * 0.2;
        }

        drawBall(t);

        const settled = !active && ball.r < 0.5 && Math.abs(ball.vr) < 0.05;
        if (settled) {
            ball.r = 0; ball.vr = 0;
            rafId = null;
            ctx.clearRect(0, 0, w, h);
        } else {
            rafId = requestAnimationFrame(frame);
        }
    }

    function start() {
        if (!rafId) rafId = requestAnimationFrame(frame);
    }

    card.addEventListener('pointerenter', (e) => {
        resize();
        setPointer(e);
        if (ball.r < 1) { ball.x = pointer.x; ball.y = pointer.y; ball.vx = 0; ball.vy = 0; }
        active = true;
        start();
    });
    card.addEventListener('pointermove', (e) => {
        setPointer(e);
        if (!active) { active = true; start(); }
    });
    function releaseBall() {
        active = false;
    }
    card.addEventListener('pointerleave', releaseBall);
    card.addEventListener('click', releaseBall);

    window.addEventListener('resize', resize);
    resize();
}

/* ==========================================================================
   7b. ABOUT CARD - WORDS DRIFT RANDOMLY WHILE HOVERED
   Each word wanders a few pixels in a random direction every ~1.1s (CSS handles
   the easing). Moves only via translate/rotate, so layout never changes.
   ========================================================================== */
function initWordJitter() {
    const card = document.getElementById('about');
    if (!card) return;
    const words = Array.from(card.querySelectorAll('.bt'));
    if (!words.length) return;

    let timer = null;
    const rand = (min, max) => min + Math.random() * (max - min);

    function scatter() {
        words.forEach((el) => {
            // sometimes a word rests, so the motion feels organic and not uniform
            if (Math.random() < 0.2) return;
            el.style.setProperty('--jx', rand(-0.14, 0.14).toFixed(3) + 'em');
            el.style.setProperty('--jy', rand(-0.12, 0.12).toFixed(3) + 'em');
            el.style.setProperty('--jr', rand(-5, 5).toFixed(2) + 'deg');
        });
    }

    function settle() {
        words.forEach((el) => {
            el.style.setProperty('--jx', '0px');
            el.style.setProperty('--jy', '0px');
            el.style.setProperty('--jr', '0deg');
        });
    }

    card.addEventListener('pointerenter', () => {
        scatter();
        clearInterval(timer);
        timer = setInterval(scatter, 1100);
    });
    card.addEventListener('pointerleave', () => {
        clearInterval(timer);
        timer = null;
        settle();
    });
}
