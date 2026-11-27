/* Balanseverket. Navigation, motion kit and scenes from the 8B "Refactor" template (MIT), plus the contact form. */

/* navigation: solid bar after 24 px, hides on the way down, full-screen menu, Tjenester disclosure */
(() => {
  const header = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const openButton = header.querySelector('.nav__menu');
  const closeButton = menu.querySelector('.menu__close');
  const drop = header.querySelector('.drop');
  let last = window.scrollY, travel = 0;
  const onScroll = () => {
    const y = window.scrollY, delta = y - last;
    last = y;
    header.classList.toggle('is-solid', y > 24);
    if (Math.sign(delta) !== Math.sign(travel)) travel = 0;
    travel += delta;
    if (y < 120 || travel < -6) header.classList.remove('is-hidden');
    else if (travel > 6) { header.classList.add('is-hidden'); if (drop) drop.open = false; }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  const setMenu = open => {
    menu.hidden = !open;
    openButton.setAttribute('aria-expanded', String(open));
    if (open) { window.motionKit?.wheel?.stop(); closeButton.focus(); } else { window.motionKit?.wheel?.start(); openButton.focus(); }
  };
  openButton.addEventListener('click', () => setMenu(true));
  closeButton.addEventListener('click', () => setMenu(false));
  menu.addEventListener('keydown', event => { if (event.key === 'Escape') setMenu(false); });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { menu.hidden = true; openButton.setAttribute('aria-expanded', 'false'); window.motionKit?.wheel?.start(); }));
  if (drop) {
    document.addEventListener('click', event => { if (!drop.contains(event.target)) drop.open = false; });
    drop.addEventListener('keydown', event => { if (event.key === 'Escape') { drop.open = false; drop.querySelector('summary').focus(); } });
  }
})();

/* contact form: until a form service is chosen, it opens the visitor's own e-mail program with the message filled in */
(() => {
  const form = document.querySelector('.contact__form');
  if (!form) return;
  const topic = form.elements.topic;
  const wanted = new URLSearchParams(location.search).get('tema');
  if (wanted && topic) [...topic.options].forEach(option => { if (option.dataset.key === wanted) option.selected = true; });
  const done = form.querySelector('.contact__done');
  const copy = form.querySelector('.contact__copy');
  const message = () => {
    const f = form.elements;
    return {
      subject: `Henvendelse via balanseverket.no: ${f.topic.value}`,
      body: [
        `Navn: ${f.name.value}`,
        `E-post: ${f.email.value}`,
        `Barnehage, skole, kommune eller annet: ${f.place.value}`,
        `Gjelder: ${f.topic.value}`,
        '',
        f.message.value
      ].join('\n')
    };
  };
  const mailto = () => {
    const { subject, body } = message();
    return `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  form.mailto = mailto; // lets a test read the link without opening an e-mail program
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    done.hidden = false;
    location.href = mailto();
  });
  /* fallback for webmail users: copy the composed message */
  copy.addEventListener('click', async () => {
    const { subject, body } = message();
    const label = copy.querySelector('.m-btn-2__label');
    try {
      await navigator.clipboard.writeText(`Til: ${form.dataset.to}\nEmne: ${subject}\n\n${body}`);
      label.textContent = 'Kopiert';
    } catch {
      label.textContent = 'Kunne ikke kopiere. Skriv til post@balanseverket.no';
    }
  });
})();

/* bv: tabs – one perspective at a time; without JavaScript every panel simply shows */
document.querySelectorAll('.tabs').forEach(box => {
  const tabs = [...box.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const show = (index, focus) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => show(i));
    tab.addEventListener('keydown', event => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step) { event.preventDefault(); show((i + step + tabs.length) % tabs.length, true); }
    });
  });
  box.classList.add('is-js');
  show(0);
});

/* bv: split statements into words so they can light up one by one while scrolling */
if (document.documentElement.hasAttribute('data-8b-live')) {
  document.querySelectorAll('[data-words]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((word, i) => `<span class="w" style="--wi:${(i / Math.max(1, words.length - 1)).toFixed(3)}">${word.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>`).join(' ');
  });
}

/* motion kit (template): numbering, enter classes, smooth wheel, pausing loops off screen */
(() => {
const live = document.documentElement.hasAttribute('data-8b-live');
const measures = new Set();
let queued = false;
const run = fn => { try { fn(); } catch (error) { console.error('[motion-kit] measure failed', error); } };
const remeasure = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; measures.forEach(run); });
};
window.motionKit = {
  live,
  box(element) {
    let x = 0, y = 0, node = element;
    while (node) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
    return { x, y, w: element.offsetWidth, h: element.offsetHeight };
  },
  set(element, vars) { for (const [name, value] of Object.entries(vars)) element.style.setProperty(name, String(value)); },
  measure(fn) { if (!live) return; measures.add(fn); run(fn); },
  scene(id, fn) {
    if (!live) return;
    try { fn(); } catch (error) { console.error(`[motion-kit] scene ${id} failed; its section stays static`, error); }
  }
};
if (!live) return;
const number = () => document.querySelectorAll('[data-8b-items]').forEach(group => {
  let items;
  try { items = [...group.querySelectorAll(group.getAttribute('data-8b-items'))]; } catch { return; }
  items.forEach((item, index) => { item.style.setProperty('--i', index); item.style.setProperty('--n', items.length); });
});
number();
measures.add(number);
new ResizeObserver(remeasure).observe(document.body);
document.fonts.ready.then(remeasure);
addEventListener('load', remeasure);
})();
(() => {
const kit = window.motionKit;
if (!kit.live || !matchMedia('(pointer: fine)').matches) return;
let target = scrollY, current = scrollY, last = 0, running = false, paused = false;
const inner = (node, dy) => {
  for (; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    if (!/(auto|scroll)/.test(getComputedStyle(node).overflowY) || node.scrollHeight <= node.clientHeight) continue;
    if (dy > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 0) return true;
  }
  return false;
};
const step = now => {
  current += (target - current) * (1 - Math.exp(-5.3 * Math.min(0.05, (now - last) / 1000)));
  last = now;
  if (Math.abs(target - current) < 0.5) current = target;
  scrollTo({ top: current, behavior: 'instant' });
  if (current !== target) requestAnimationFrame(step); else running = false;
};
addEventListener('wheel', event => {
  if (paused || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || inner(event.target, event.deltaY)) return;
  event.preventDefault();
  if (!running) target = current = scrollY;
  const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? innerHeight : 1;
  target = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, target + event.deltaY * unit * 0.95));
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
}, { passive: false });
kit.wheel = { stop() { paused = true; }, start() { paused = false; } };
})();
(() => {
const kit = window.motionKit;
if (!kit.live) return;
const at = element => {
  const own = parseFloat(element.getAttribute('data-8b-enter'));
  return own >= 0 && own <= 100 ? own / 100 : 0.88;
};
let pending = [...document.querySelectorAll('[data-8b-motion]')].map(element => ({ element, y: 0, at: at(element) }));
let queued = false;
const check = () => {
  queued = false;
  pending = pending.filter(item => {
    if (item.y > scrollY + innerHeight * item.at) return true;
    item.element.classList.add('is-in');
    return false;
  });
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
kit.measure(() => { pending.forEach(item => { item.y = kit.box(item.element).y; }); queue(); });
addEventListener('scroll', queue, { passive: true });
})();

/* scene: the four steps of a collaboration slide sideways while the page is held (template "course") */
motionKit.scene('course', () => {
  const section = document.getElementById('course');
  if (!section) return;
  const stage = section.querySelector('.course__stage');
  const track = section.querySelector('.course__track');
  const planes = [...track.querySelectorAll('.mod__planes')];
  motionKit.measure(() => {
    const width = stage.clientWidth;
    const distance = innerWidth > 900 ? Math.max(0, track.offsetWidth - width) : 0;
    motionKit.set(section, { '--course-distance': `${distance}px`, '--course-run': `${Math.round(distance * 1.15)}px` });
    planes.forEach(item => {
      const left = item.closest('.mod').offsetLeft;
      const start = distance ? (left - width) / distance : -2;
      const end = distance ? (left - width * 0.35) / distance : -1;
      const from = Math.min(Math.max(start, 0), 0.999);
      const to = Math.max(Math.min(end, 1), from + 0.001);
      const rest = at => 1 - Math.min(1, Math.max(0, (at - start) / (end - start)));
      motionKit.set(item, { '--course-plane-from': `${from * 100}%`, '--course-plane-to': `${to * 100}%`, '--course-plane-left': rest(from), '--course-plane-rest': rest(to) });
    });
  });
});

/* scene: cards dealt from one stack (template "fees") */
motionKit.scene('plans', () => {
  document.querySelectorAll('.plans').forEach(group => {
    const plans = [...group.querySelectorAll('.plan')];
    motionKit.measure(() => {
      const pivot = plans[Math.floor(plans.length / 2)];
      plans.forEach((plan, index) => motionKit.set(plan, { '--plan-x': `${pivot.offsetLeft - plan.offsetLeft}px`, '--plan-y': `${pivot.offsetTop - plan.offsetTop + index * 10}px`, '--plan-r': `${(index - 1) * 4}deg` }));
    });
  });
});
