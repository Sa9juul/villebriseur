// Login- og kontoformularer (Account og Partner login).
// Login er endnu ikke koblet på (det kommer med Shopify), så login og
// "Create account" sender intet – de viser blot en besked. Partneransøgningen
// sendes til Formspree (data-endpoint på formularen).
(function () {
  document.querySelectorAll('form[data-auth]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      form.querySelectorAll('input[type="password"]').forEach((i) => { i.value = ''; });
      form.querySelector('.auth-msg').textContent = 'Login is coming soon. Please check back later.';
    });
  });

  const apply = document.querySelector('form[data-apply]');
  if (apply) {
    const msg = apply.querySelector('.auth-msg');
    apply.addEventListener('submit', async (e) => {
      e.preventDefault();
      const missing = [...apply.querySelectorAll('[required]')].find((el) => !el.value.trim());
      if (missing) { msg.textContent = 'Please fill in the required fields.'; missing.focus(); return; }
      const email = apply.querySelector('input[type="email"]');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        msg.textContent = 'Please enter a valid email address.'; email.focus(); return;
      }
      const data = { type: 'Partner application', _subject: 'New partner application – Villebriseur' };
      new FormData(apply).forEach((v, k) => { data[k] = String(v).trim(); });
      const endpoint = apply.dataset.endpoint;
      const btn = apply.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        if (endpoint) {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(data),
          });
          if (!res.ok) throw new Error(res.status);
        }
        apply.classList.add('is-done');
        msg.textContent = "Thank you. We've received your application and will be in touch.";
      } catch (err) {
        msg.textContent = 'Something went wrong. Please try again.';
      } finally {
        btn.disabled = false;
      }
    });
  }
})();
