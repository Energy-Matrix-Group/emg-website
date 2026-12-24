// "EMG in numbers" counts up once, when it first comes into view.
const section = document.querySelector('.animated-emg-section');

function ordinal(n) {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

// "4th" steps through 1st, 2nd, 3rd.
function countPlaces(el, last, delay) {
  Object.assign(el.style, { transition: 'opacity 0.35s ease, transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)', opacity: '0', transform: 'translateY(8px)' });
  setTimeout(() => {
    Object.assign(el.style, { opacity: '1', transform: 'translateY(0px)' });
    let step = 0;
    const tick = () => {
      step += 1;
      el.textContent = ordinal(Math.min(step, last));
      if (step < last) setTimeout(tick, 260);
    };
    tick();
  }, delay);
}

// ">100" and "~45%" count from 0 and keep the signs around the number.
function countNumber(el, text) {
  const number = parseFloat(text.replace(/[^\d.]/g, ''));
  if (Number.isNaN(number)) return;
  const [before] = text.match(/^\D*/);
  const [after] = text.match(/\D*$/);
  const step = number / (2500 / 16);
  let current = 0;
  const tick = () => {
    current += step;
    el.textContent = `${before}${current < number ? Math.floor(current) : number}${after}`;
    if (current < number) requestAnimationFrame(tick);
  };
  tick();
}

if (section) {
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    let places = 0;
    for (const el of section.querySelectorAll('.kt-blocks-info-box-title')) {
      const text = el.textContent.trim();
      if (/^\d+\s*(st|nd|rd|th)$/i.test(text)) {
        countPlaces(el, parseInt(text, 10), places * 140);
        places += 1;
      } else countNumber(el, text);
    }
  }, { threshold: 0.25 }).observe(section);
}
