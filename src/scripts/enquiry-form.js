// The forms on /contact/ and /getintouch/: labels that float above a filled field, checks, and sending.
const PROBLEMS = { required: 'is required', validation: 'is not valid' };

function clearMessages(form) {
  form.parentNode.querySelectorAll('.kb-adv-form-message').forEach((el) => el.remove());
  form.querySelectorAll('.has-error').forEach((el) => {
    el.classList.remove('has-error');
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
}

function box(tag, kind, text) {
  const el = document.createElement(tag);
  el.className = `kb-adv-form-message kb-adv-form-${kind}`;
  el.textContent = text;
  return el;
}

function showFieldErrors(form, errors) {
  for (const { field, type } of errors) {
    const input = form.elements[field];
    if (!input) continue;
    const message = box('div', 'warning', `${input.dataset.label} ${PROBLEMS[type]}`);
    message.classList.add('kb-adv-form-error-msg');
    message.id = `${field}-error`;
    input.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', message.id);
    input.after(message);
  }
}

function showNotice(form, kind, text) {
  const notice = box('div', kind, text);
  notice.setAttribute('role', kind === 'success' ? 'status' : 'alert');
  notice.tabIndex = -1;
  if (kind === 'success') form.after(notice);
  else form.before(notice);
  notice.focus();
}

async function send(form) {
  clearMessages(form);
  const button = form.querySelector('.kb-adv-form-submit-button');
  const { 'h-captcha-response': captcha, 'g-recaptcha-response': _, ...fields } = Object.fromEntries(new FormData(form));
  const spinner = document.createElement('div');
  spinner.className = 'kb-adv-form-loading';
  spinner.innerHTML = '<div class="kb-adv-form-loading-spin"><div></div><div></div><div></div><div></div></div>';
  form.append(spinner);
  button.disabled = true;
  try {
    const response = await fetch('/api/enquiry', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...fields, captcha, form: form.dataset.form }),
    });
    const answer = await response.json();
    if (response.ok) {
      form.reset();
      form.querySelectorAll('.kb-form-field-focus').forEach((el) => el.classList.remove('kb-form-field-focus'));
    } else showFieldErrors(form, answer.errors ?? []);
    showNotice(form, response.ok ? 'success' : 'warning', answer.message);
  } catch {
    showNotice(form, 'warning', 'We could not send your enquiry. Please email enquiries@energymatrix.com.au or call us.');
  } finally {
    button.disabled = false;
    spinner.remove();
    window.hcaptcha?.reset?.();
  }
}

for (const form of document.querySelectorAll('form.kb-advanced-form')) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    send(form);
  });
  for (const input of form.querySelectorAll('.kb-adv-form-text-type-input input')) {
    const label = () => input.parentNode.classList.toggle('kb-form-field-focus', input === document.activeElement || input.value !== '');
    input.addEventListener('focus', label);
    input.addEventListener('blur', label);
    if (input.value) label();
  }
}
