/* Behaviour shared by the pages that carry the nav and the contact form.
 *
 * index.html and timeline/index.html are hand-written static pages with no
 * template language, so this was two byte-identical copies of the same 64
 * lines kept in step by hand: _partials/ syncs their markup but has never
 * covered their JavaScript, and nothing failed the build when the two drifted.
 * This file is the one copy.
 *
 * Loaded with `defer`, so the document is parsed before any of it runs and
 * getElementById can be trusted at top level. Each block then bails out if its
 * element is absent — cv/ and meet-maxx/ carry neither the burger nor the
 * form, and adding this file to them has to stay harmless.
 */

// MediaQueryList gained addEventListener in Safari 14; Safari 13 has only
// addListener, and a call to the missing method there threw at the top level
// and stopped everything below it in this file (the form, the slideshows).
const onMediaChange = (mq, fn) => mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn);

// :focus-visible arrived in Safari 15.4; before that, matches() throws on it,
// so the handlers that ask failed every time they ran. Safari does not focus a
// link or button on click, so there any focus that does arrive came from the
// keyboard, and counts.
const focusVisible = el => { try { return el.matches(':focus-visible'); } catch (e) { return true; } };

(function () {
  // mobile menu — a disclosure. Routing every change through setMenu() keeps
  // aria-expanded from drifting out of step with the class, which is what it did
  // before: the menu opened but was always announced as collapsed.
  const burger = document.getElementById('burger');
  const menu = document.getElementById('mobileMenu');
  if (!burger || !menu) return;
  const setMenu = (open) => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  // Escape hands focus back to the burger — without it a keyboard can only leave
  // the menu by tabbing through every link in it.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (menu.classList.contains('open') && !menu.contains(e.target) && !burger.contains(e.target)) setMenu(false);
  });
  // .burger is inside the 880px media query but .mobile-menu.open is not, so
  // widening past it would strand an open menu on screen with nothing to close it.
  onMediaChange(window.matchMedia('(min-width:881px)'), (e) => { if (e.matches) setMenu(false); });
})();

(function () {
  // contact form → Web3Forms
  const contactForm = document.getElementById('contactForm');
  if (!contactForm) return;
  let sending = false;
  // After a send the button reads "Sent ✓" until a new message is started: the
  // first keystroke in the form puts its own label back.
  const sendBtn = contactForm.querySelector('button[type=submit]');
  const LABEL = sendBtn ? sendBtn.textContent : 'Send message';
  let sent = false;
  contactForm.addEventListener('input', () => {
    if (!sent || sending) return;
    sent = false;
    sendBtn.textContent = LABEL;
  });
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    // One message at a time: a second click, or Enter in a field, while one is
    // on its way would send it again.
    if (sending) return;
    const form = e.target;
    const note = document.getElementById('formNote');
    const btn = form.querySelector('button[type=submit]');

    // One place to set the result, so text and colour can never disagree. They
    // used to: the success wording sat in the markup and only the failure path
    // rewrote it, so a send that failed and then succeeded still read "something
    // went wrong" in red under a "Sent" button.
    // note is role="status", so unhide before writing — a live region has to be
    // exposed at the moment its text changes for the result to be announced.
    const FAILED = 'Something went wrong — please email maxx@maxxturing.com instead.';
    const SENT = 'Thanks — your message has been received and you\'ll hear back soon 👍';
    const showNote = (msg, ok) => {
      note.className = 'form-note mono ' + (ok ? 'is-ok' : 'is-err');
      note.hidden = false;
      note.textContent = msg;
    };

    // A sent message flies off as a paper plane: out of the button, a dip, then
    // away off the top of the page, leaving a dotted trail. Fixed to the
    // viewport above the nav so nothing clips it. Not for reduced motion.
    const flyPlane = () => {
      if (!btn.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const r = btn.getBoundingClientRect();
      const s = 28;
      const plane = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      plane.setAttribute('viewBox', '0 0 512 512');
      plane.setAttribute('aria-hidden', 'true');
      plane.innerHTML = '<path d="M498.1 5.6c10.1 7 15.4 19.1 13.5 31.2l-64 416c-1.5 9.7-7.4 18.2-16 23s-18.9 5.4-28 1.6L284 427.7l-68.5 74.1c-8.9 9.7-22.9 12.9-35.2 8.1S160 493.2 160 480V396.4c0-4 1.5-7.8 4.2-10.7L331.8 202.8c5.8-6.3 5.6-16-.4-22s-15.7-6.4-22-.7L106 360.8 17.7 316.6C7.1 311.3 .3 300.7 0 288.9s5.9-22.8 16.1-28.7l448-256c10.7-6.1 23.9-5.5 34 1.4z"/>';
      plane.style.cssText = `position:fixed;z-index:61;left:${r.right - s - 10}px;top:${r.top - s + 6}px;width:${s}px;height:${s}px;fill:#FBEFE4;pointer-events:none;`;
      document.body.appendChild(plane);
      const d = Math.max(r.top + 160, innerWidth - r.left) + 120;
      const flight = plane.animate([
        { transform: 'translate(0,0) rotate(0deg) scale(0)', easing: 'cubic-bezier(.2,.9,.3,1.3)' },
        { transform: 'translate(0,-12px) rotate(-8deg) scale(1)', offset: .12, easing: 'ease-in-out' },
        { transform: 'translate(52px,10px) rotate(20deg) scale(1)', offset: .32, easing: 'ease-in-out' },
        { transform: `translate(${d * .3}px,${-d * .16}px) rotate(-4deg) scale(1)`, offset: .58, easing: 'ease-in' },
        { transform: `translate(${d}px,${-d * .8}px) rotate(-14deg) scale(.85)` }
      ], { duration: 1800, fill: 'forwards' });
      // the trail: a dot from the tail every other frame while it flies
      let frame = 0, raf = 0;
      (function trail() {
        const b = plane.getBoundingClientRect();
        if (frame++ % 2 === 0 && frame > 8) {
          const dot = document.createElement('i');
          dot.setAttribute('aria-hidden', 'true');
          dot.style.cssText = `position:fixed;z-index:60;left:${b.left + b.width * .2}px;top:${b.bottom - b.height * .3}px;width:3.5px;height:3.5px;border-radius:50%;background:#FBEFE4;pointer-events:none;`;
          document.body.appendChild(dot);
          dot.animate([{ opacity: .75 }, { opacity: 0 }], { duration: 1000 }).finished.then(() => dot.remove());
        }
        if (b.bottom > 0 && b.left < innerWidth) raf = requestAnimationFrame(trail);
      })();
      flight.finished.then(() => { cancelAnimationFrame(raf); plane.remove(); });
    };

    // aria-disabled, not disabled, which would take keyboard focus off the button
    sending = true;
    sent = false;
    btn.setAttribute('aria-disabled', 'true');
    note.hidden = true;   // clears the error from an earlier try
    btn.textContent = 'Sending…';
    try {
      // Visitor ID from the analytics partial, when there is one.
      if (typeof mtVid === 'string' && mtVid && !form.elements.ref) {
        const ref = document.createElement('input');
        ref.type = 'hidden'; ref.name = 'ref'; ref.value = mtVid;
        form.appendChild(ref);
      }
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      });
      const data = await res.json();
      if (data.success) {
        // Counted in GA, where contact_form_sent is a key event, and tagged in
        // Clarity so the recordings of people who got in touch are easy to find.
        if (typeof gtag === 'function') gtag('event', 'contact_form_sent');
        if (typeof clarity === 'function') clarity('event', 'contact_form_sent');
        if (typeof window.mtAct === 'function') window.mtAct('contact form: sent');
        showNote(SENT, true);
        form.querySelectorAll('input,textarea').forEach(i => { if (i.type !== 'hidden' && i.type !== 'checkbox') i.value = ''; });
        btn.textContent = 'Sent \u2713';
        sent = true;
        flyPlane();
      } else {
        showNote(FAILED, false);
        btn.textContent = LABEL;
      }
    } catch (err) {
      showNote(FAILED, false);
      btn.textContent = LABEL;
    } finally {
      sending = false;
      btn.removeAttribute('aria-disabled');
    }
  });
})();

(function () {
  // Cookie settings. The footer link opens a dialog explaining what Google
  // Analytics, Microsoft Clarity and the site's own record collect, with
  // one switch, on by default.
  // Switching it off stores "ga-consent" = "denied" (the analytics partial
  // reads it on every page), turns both off for this page and clears their
  // cookies. Switching it back on starts them on this page too.
  const btn = document.getElementById('gaOpt');
  if (!btn) return;
  // Without <dialog> (Safari before 15.4, Firefox before 98) the button leads
  // to the privacy notice instead of doing nothing: it says what is collected
  // and how to object. On the notice itself there is nowhere further to go.
  if (typeof HTMLDialogElement !== 'function' || !('showModal' in HTMLDialogElement.prototype)) {
    btn.removeAttribute('aria-haspopup');
    if (location.pathname !== '/privacy/') btn.addEventListener('click', () => { location.href = '/privacy/'; });
    return;
  }
  const isOff = () => { try { return localStorage.getItem('ga-consent') === 'denied'; } catch (e) { return false; } };
  const clearCookies = () => {
    const host = location.hostname.split('.');
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => n.startsWith('_ga') || n === '_clck' || n === '_clsk' || n === 'mt_vid').forEach(n => {
      for (let k = 0; k < host.length; k++) {
        document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${host.slice(k).join('.')}`;
      }
      document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    });
    try { localStorage.removeItem('mt-vid'); } catch (e) {}
  };
  const dlg = document.createElement('dialog');
  dlg.className = 'cookie-dlg';
  dlg.setAttribute('aria-labelledby', 'cookieDlgTitle');
  dlg.innerHTML =
    '<form method="dialog">' +
    '<button class="cookie-x" value="cancel" aria-label="Close">\u00d7</button>' +
    '<h3 id="cookieDlgTitle">Cookie settings</h3>' +
    '<p>This site uses <strong>Google Analytics</strong> to see how it is used: which pages are read, for how long, and roughly where visitors are, to city level. ' +
    'Its cookies recognise a returning browser, and Google processes the data. Nothing is used for advertising.</p>' +
    '<p>It also records visits with <strong>Microsoft Clarity</strong>: clicks, scrolling and mouse movement, with anything typed into forms hidden. Microsoft processes that data.</p>' +
    '<p>Like most websites, it also keeps standard visit logs, including IP address, with a cookie and device identifier that recognise a returning browser.</p>' +
    '<label class="cookie-row"><span><b>Analytics cookies</b><small>Google Analytics, Microsoft Clarity and this site</small></span>' +
    '<input type="checkbox" role="switch" id="cookieGa"></label>' +
    '<p class="cookie-fine">Videos, Instagram posts, maps and the booking page come from YouTube, Instagram, Google and Calendly, which may set their own cookies once they load. ' +
    'Your choice is remembered in this browser and can be changed here at any time. <a href="/privacy/">Privacy notice</a></p>' +
    '<div class="cookie-btns"><button class="btn" value="save">Save</button></div>' +
    '</form>';
  document.body.appendChild(dlg);
  const box = dlg.querySelector('#cookieGa');
  // returnValue keeps the last close's value, and the spec leaves it there when
  // Escape closes the dialog: clear it, so backing out never counts as Save
  btn.addEventListener('click', () => { box.checked = !isOff(); dlg.returnValue = ''; dlg.showModal(); });
  dlg.addEventListener('close', () => {
    if (dlg.returnValue !== 'save') return;
    const off = !box.checked, wasOff = isOff();
    try { off ? localStorage.setItem('ga-consent', 'denied') : localStorage.removeItem('ga-consent'); } catch (e) {}
    if (typeof gtag === 'function') gtag('consent', 'update', { analytics_storage: off ? 'denied' : 'granted' });
    // Back on after being off: start what a page load would have (mtStart,
    // in the analytics partial). Saving an unchanged "on" starts nothing.
    // Switching off deleted the stored visitor ID, so drop the copy in memory
    // too, or this page would save the old ID again; a new one is made.
    if (!off && wasOff && typeof mtStart === 'function') {
      if (typeof mtVid === 'string') mtVid = '';
      mtStart();
    }
    if (off && typeof clarity === 'function') clarity('stop');
    if (off) {
      clearCookies();
      // and stop this page sending its visitor ID with a contact message: the
      // analytics partial set mtVid at load, and a failed send may have left
      // the ref field in the form already
      if (typeof mtVid === 'string') mtVid = '';
      document.querySelectorAll('form input[name="ref"]').forEach(r => r.remove());
    }
  });
  // a click on the backdrop closes without saving
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close('cancel'); });
})();

(function () {
  // The logo decodes itself on hover or keyboard focus: each letter flickers
  // through random characters and settles in turn, left to right, a nod to the
  // name. The nav is monospaced, so nothing shifts while it runs, and the
  // link's accessible name is pinned so a screen reader never reads the noise.
  // Not for reduced motion.
  const logo = document.querySelector('.nav .logo');
  if (!logo) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const texts = [];
  const walk = (el) => el.childNodes.forEach(n => n.nodeType === 3 ? texts.push({ n, text: n.data }) : walk(n));
  walk(logo);
  logo.setAttribute('aria-label', logo.textContent.trim());
  const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789#%&*';
  let timer = 0;
  const decode = () => {
    if (timer || calm.matches) return;
    const t0 = performance.now();
    timer = setInterval(() => {
      const t = performance.now() - t0;
      let k = 0, done = true;
      texts.forEach(({ n, text }) => {
        n.data = [...text].map(ch => {
          if (ch === '.' || t >= 160 + k++ * 60) return ch;
          done = false;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }).join('');
      });
      if (done) { clearInterval(timer); timer = 0; }
    }, 50);
  };
  logo.addEventListener('pointerenter', decode);
  logo.addEventListener('focus', () => { if (focusVisible(logo)) decode(); });
})();

(function () {
  // An easter egg: the Konami code (up up down down left right left right B A)
  // launches a fleet of rockets up and off the page, each trailing a streak,
  // on every page that loads this file (home, timeline, 404). Its styles are
  // inline so it needs nothing from site.css. Keys typed into a form field
  // don't count. Not for reduced motion.
  const CODE = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a';
  const ROCKET = 'M156.6 384.9L125.7 354c-8.5-8.5-11.5-20.8-7.7-32.2c3-8.9 7-20.5 11.8-33.8L24 288c-8.6 0-16.6-4.6-20.9-12.1s-4.2-16.7 .2-24.1l52.5-88.5c13-21.9 36.5-35.3 61.9-35.3l82.3 0c2.4-4 4.8-7.7 7.2-11.3C289.1-4.1 411.1-8.1 483.9 5.3c11.6 2.1 20.6 11.2 22.8 22.8c13.4 72.9 9.3 194.8-111.4 276.7c-3.5 2.4-7.3 4.8-11.3 7.2v82.3c0 25.4-13.4 49-35.3 61.9l-88.5 52.5c-7.4 4.4-16.6 4.5-24.1 .2s-12.1-12.2-12.1-20.9V380.8c-14.1 4.9-26.4 8.9-35.7 11.9c-11.2 3.6-23.4 .5-31.8-7.8zM384 168a40 40 0 1 0 0-80 40 40 0 1 0 0 80z';
  let keys = [];
  document.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    keys = keys.concat(e.key.length === 1 ? e.key.toLowerCase() : e.key).slice(-10);
    if (keys.join(' ') === CODE) { keys = []; launch(); }
  });
  function launch() {
    if (!document.body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colours = ['#FF8A33', '#FBEFE4', '#FF8A33', '#E0743A'];
    for (let k = 0; k < 16; k++) {
      const s = 20 + Math.random() * 18;
      const ship = document.createElement('div');
      ship.setAttribute('aria-hidden', 'true');
      ship.style.cssText = `position:fixed;z-index:70;pointer-events:none;width:${s}px;height:${s}px;` +
        `left:${(Math.random() * 1.1 - .25) * innerWidth}px;top:${innerHeight + 20 + Math.random() * 60}px;color:${colours[k % colours.length]};`;
      // the streak hangs off the tail (bottom left) and points back down the path
      ship.innerHTML = `<span style="position:absolute;left:12%;top:88%;width:3px;height:${s * 4}px;margin-left:-1.5px;border-radius:2px;` +
        `background:linear-gradient(currentColor,transparent);opacity:.7;transform:rotate(45deg);transform-origin:50% 0;"></span>` +
        `<svg viewBox="0 0 512 512" style="position:absolute;inset:0;width:100%;height:100%;fill:currentColor;"><path d="${ROCKET}"/></svg>`;
      document.body.appendChild(ship);
      const d = innerHeight + innerWidth * .2 + 200;
      ship.animate([
        { transform: 'translate(0,0)' },
        { transform: `translate(${d}px,${-d}px)` }
      ], { duration: 1500 + Math.random() * 1300, delay: Math.random() * 900, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'backwards' })
        .finished.then(() => ship.remove());
    }
  }
})();

// The footer's copyright year, kept current: the HTML carries the year the
// page was last edited, and this replaces it with this year.
document.querySelectorAll('.this-year').forEach(el => { el.textContent = new Date().getFullYear(); });

(function () {
  // Rotating photo stages: speaking and communities (with thumbnails) and the
  // three case studies (without), on the home, workshops and COO pages. A stage
  // the page doesn't have is skipped. Each moves on by itself every `every` ms, but
  // holds still while a mouse is over it or its thumbnails, or keyboard focus
  // is on a thumbnail, so nothing changes under someone reading a caption or
  // aiming at a thumbnail; and it never moves by itself for visitors who ask
  // for reduced motion (a thumbnail still switches the photo). Keyboard focus
  // counts only when :focus-visible, since Chrome focuses a clicked button
  // and Safari does not, and a click should not stop the stage for good. Its
  // pause button stops it until pressed again.
  // Only the photo on show, the one fading out and the one due next are
  // displayed (.on, .ld); site.css hides the rest, so their loading="lazy"
  // keeps them from downloading until their turn comes.
  const rotateCalm = matchMedia('(prefers-reduced-motion:reduce)');
  function initRotator(stageId, thumbsId, capId, every = 4500){
    const stage = document.getElementById(stageId);
    if (!stage) return;
    const imgs = [...stage.querySelectorAll('img')];
    const strip = thumbsId ? document.getElementById(thumbsId) : null;
    const thumbs = strip ? [...strip.querySelectorAll('.sp-thumb')] : [];
    const cap = document.getElementById(capId);
    const hold = new Set();
    let i = 0, timer = 0, tidy = 0;
    // the load/error pair a thumbnail click is waiting on. Only one at a time:
    // any later show() drops it, and when it fires both halves come off, so
    // clicks on a photo that is still loading no longer pile listeners up
    let waiting = null;
    const unwait = () => {
      if (!waiting) return;
      waiting.im.removeEventListener('load', waiting.go);
      waiting.im.removeEventListener('error', waiting.go);
      waiting = null;
    };
    const after = () => (i+1) % imgs.length;
    // display a photo at opacity 0, laid out at once so that it fades in
    function prime(k){
      const im = imgs[k];
      if (im.classList.contains('on') || im.classList.contains('ld')) return;
      im.classList.add('ld');
      void im.offsetWidth;
    }
    function primeNext(){ if (timer) prime(after()); }
    // a thumbnail waits for its photo, so the old one stays up meanwhile; the
    // timer doesn't, so an offscreen stage turns without downloading anything
    function show(n, wait){
      unwait();
      i = n;
      thumbs.forEach((t,k)=>{
        t.classList.toggle('on', k===n);
        if (k===n) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      const im = imgs[n];
      prime(n);
      const swap = () => {
        if (i !== n) return;
        imgs.forEach(x => { if (x.classList.contains('on')) x.classList.add('ld'); });
        imgs.forEach((x,k)=>x.classList.toggle('on', k===n));
        if (cap) cap.textContent = im.dataset.cap;
        primeNext();
        clearTimeout(tidy);
        tidy = setTimeout(() => imgs.forEach((x,k) => x.classList.toggle('ld', k === i || (!!timer && k === after()))), 900);
      };
      if (!wait || (im.complete && im.naturalWidth)) swap();
      else {
        const go = () => { unwait(); swap(); };
        waiting = { im, go };
        im.addEventListener('load', go);
        im.addEventListener('error', go);
      }
    }
    function next(){ show(after()); }
    function stop(){ clearInterval(timer); timer = 0; }
    // a pause button, so the stage can be stopped without a mouse: from the
    // keyboard, on a touchscreen or with a screen reader. Hidden for visitors
    // who ask for reduced motion, since then the stage never moves by itself
    const pause = imgs.length > 1 ? document.createElement('button') : null;
    if (pause){
      pause.type = 'button';
      pause.className = 'sp-pause';
      pause.setAttribute('aria-label', 'Pause slideshow');
      pause.setAttribute('aria-pressed', 'false');
      pause.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="i-pause" d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/><path class="i-play" d="M4.5 2.5l9 5.5-9 5.5z"/></svg>';
      pause.addEventListener('click', () => {
        const held = !hold.has('button');
        if (held) hold.add('button'); else hold.delete('button');
        pause.setAttribute('aria-pressed', held);
        start();
      });
      stage.appendChild(pause);
    }
    function start(){
      stop();
      if (pause) pause.hidden = rotateCalm.matches;
      if (!hold.size && !rotateCalm.matches && imgs.length > 1) timer = setInterval(next, every);
      primeNext();
    }
    thumbs.forEach((t,k)=>t.addEventListener('click', ()=>{ show(k, true); start(); }));
    [stage, strip].forEach(el => {
      if (!el) return;
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hold.add(el); stop(); } });
      el.addEventListener('pointerleave', () => { if (hold.delete(el)) start(); });
      el.addEventListener('focusin', e => { if (focusVisible(e.target)) { hold.add('focus'); stop(); } });
      el.addEventListener('focusout', e => {
        if (stage.contains(e.relatedTarget) || (strip && strip.contains(e.relatedTarget))) return;
        if (hold.delete('focus')) start();
      });
    });
    onMediaChange(rotateCalm, start);
    start();
  }
  initRotator('spStage','spThumbs','spCap');
  initRotator('commStage','commThumbs','commCap');
  // the case studies sit beside text being read as evidence: a slower turn
  initRotator('cbpStage', null, 'cbpCap', 6000);
  initRotator('accStage', null, 'accCap', 6000);
  initRotator('cfeStage', null, 'cfeCap', 6000);
})();
