// The forms on /contact/ and /getintouch/: labels that float above a filled field, and sending. GitHub Pages has nothing
// that can send an email, so the form opens the visitor's own email app with their enquiry written out.
const TO = 'enquiries@energymatrix.com.au';

function showNotice(form, text) {
  form.parentNode.querySelectorAll('.kb-adv-form-message').forEach((el) => el.remove());
  const notice = document.createElement('div');
  notice.className = 'kb-adv-form-message kb-adv-form-success';
  notice.textContent = text;
  notice.setAttribute('role', 'status');
  notice.tabIndex = -1;
  form.after(notice);
  notice.focus();
}

// The email: each filled field on its own line, by the name the visitor sees.
function enquiryLink(form) {
  const lines = [...form.elements].filter((el) => el.dataset.label && el.value.trim()).map((el) => `${el.dataset.label}: ${el.value.trim()}`);
  const value = (name) => form.elements[name]?.value.trim() ?? '';
  const subject = `Website enquiry from ${value('first_name')} ${value('last_name')}, ${value('company')}`;
  return `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n'))}`;
}

for (const form of document.querySelectorAll('form.kb-advanced-form')) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    window.location.href = enquiryLink(form);
    showNotice(form, `Your enquiry should now be open in your email app. Press send there to finish. If nothing opened, please email ${TO}.`);
  });
  for (const input of form.querySelectorAll('.kb-adv-form-text-type-input input')) {
    const label = () => input.parentNode.classList.toggle('kb-form-field-focus', input === document.activeElement || input.value !== '');
    input.addEventListener('focus', label);
    input.addEventListener('blur', label);
    if (input.value) label();
  }
}
