/* Saarthi: AI trading mentor for Save Your Trade (TEST ONLY).
   Nothing happens for normal users. To turn it on for yourself, open the app once as
   https://saveyourtrade.in/?saarthi=on   (turn off: ?saarthi=off).
   Even then the server only answers emails listed in the MENTOR_EMAILS secret. */
(function () {
  'use strict';
  var FLAG = 'sy-saarthi', HIST = 'sy-saarthi-chat', OKK = 'sy-saarthi-ok';
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; }
  }
  try {
    var qp = new URLSearchParams(location.search).get('saarthi');
    if (qp === 'on') ls(FLAG, '1');
    if (qp === 'off') { ls(FLAG, null); try { sessionStorage.removeItem(OKK); } catch (e) {} }
  } catch (e) {}
  if (ls(FLAG) !== '1') return;

  var allowed = false, pinging = false, lastPing = 0, busy = false, root = null, hist = [];
  try { allowed = sessionStorage.getItem(OKK) === '1'; } catch (e) {}

  /* ---------- logo: a chariot wheel (Saarthi = charioteer) with a growth arrow ---------- */
  var lid = 0;
  function logo(size) {
    var id = 'sgG' + (++lid);
    var sp = '';
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      sp += '<line x1="' + (22 + Math.cos(a) * 3.2).toFixed(2) + '" y1="' + (27 + Math.sin(a) * 3.2).toFixed(2) +
        '" x2="' + (22 + Math.cos(a) * 9).toFixed(2) + '" y2="' + (27 + Math.sin(a) * 9).toFixed(2) + '"/>';
    }
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#63b36e"/><stop offset="1" stop-color="#2c7a3d"/></linearGradient></defs>' +
      '<rect width="48" height="48" rx="14" fill="url(#' + id + ')"/>' +
      '<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="22" cy="27" r="10.5" stroke-width="2.4"/><g stroke-width="1.5">' + sp + '</g>' +
      '<path d="M29.5 19.5 40 9" stroke-width="3"/><path d="M32.5 9H40v7.5" stroke-width="3"/></g>' +
      '<circle cx="22" cy="27" r="2.4" fill="#fff"/></svg>';
  }

  /* ---------- css ---------- */
  var css = '@property --sg-a{syntax:"<angle>";initial-value:0deg;inherits:false}' +
    '#sg-root{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:99999;background:var(--bg);color:var(--text);font-family:var(--font);display:flex;flex-direction:column;animation:sg-in .22s ease}' +
    '@keyframes sg-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    '#sg-root *{box-sizing:border-box}' +
    '.sg-top{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;background:var(--surface);border-bottom:1px solid var(--line)}' +
    '.sg-ib{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:var(--text);flex:none}' +
    '.sg-ib:active{background:var(--surface2)}.sg-ib svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    '.sg-ttl{flex:1;min-width:0;line-height:1.2}.sg-ttl b{font-size:16px;font-weight:600}.sg-ttl span{display:block;font-size:12px;color:var(--muted)}' +
    '.sg-ctl{font-size:12px;color:var(--muted);padding:8px 10px;border-radius:10px}.sg-ctl.warn{color:var(--red);background:var(--red-bg)}' +
    '.sg-body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px 12px 8px;display:flex;flex-direction:column;gap:12px;-webkit-overflow-scrolling:touch}' +
    '.sg-hero{text-align:center;padding:26px 14px 6px}.sg-hero svg{filter:drop-shadow(0 6px 16px var(--green-line))}' +
    '.sg-hero h2{margin:14px 0 6px;font-size:20px;font-weight:600}.sg-hero p{margin:0 auto;max-width:320px;font-size:14px;line-height:1.55;color:var(--muted)}' +
    '.sg-row{display:flex;gap:8px;align-items:flex-end}.sg-row.u{justify-content:flex-end}.sg-av{flex:none;width:28px;height:28px}.sg-av svg{width:28px;height:28px;display:block}' +
    '.sg-b{max-width:86%;padding:10px 13px;border-radius:16px;font-size:14.5px;line-height:1.55;word-wrap:break-word;overflow-wrap:anywhere}' +
    '.sg-b p{margin:0 0 8px}.sg-b p:last-child{margin-bottom:0}.sg-b ul{margin:0 0 8px;padding-left:18px}.sg-b li{margin:3px 0}.sg-b ul:last-child{margin-bottom:0}' +
    '.sg-u{background:var(--btn-grad);color:#fff;border-bottom-right-radius:4px}' +
    '.sg-a{position:relative;background:var(--surface);border:1px solid var(--line);border-bottom-left-radius:4px;box-shadow:var(--shadow)}' +
    '.sg-a.err{border-color:var(--red-line);background:var(--red-bg)}' +
    /* glow while Saarthi is replying */
    '.sg-a.glow{border-color:transparent;animation:sg-pulse 1.8s ease-in-out infinite}' +
    '.sg-a.glow::before{content:"";position:absolute;inset:-2px;border-radius:inherit;padding:2px;pointer-events:none;' +
    'background:conic-gradient(from var(--sg-a),transparent 0 50%,var(--green) 72%,#9be8a8 86%,transparent 100%);' +
    '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:sg-spin 1.7s linear infinite}' +
    '@keyframes sg-spin{to{--sg-a:360deg}}' +
    '@keyframes sg-pulse{0%,100%{box-shadow:0 0 0 0 var(--green-line),0 0 10px 0 var(--green-bg)}50%{box-shadow:0 0 0 3px var(--green-bg),0 0 24px 3px var(--green-line)}}' +
    '.sg-dots{display:inline-flex;gap:4px;margin-right:8px;vertical-align:middle}.sg-dots i{width:6px;height:6px;border-radius:50%;background:var(--green);animation:sg-bounce 1.1s ease-in-out infinite}' +
    '.sg-dots i:nth-child(2){animation-delay:.15s}.sg-dots i:nth-child(3){animation-delay:.3s}' +
    '@keyframes sg-bounce{0%,80%,100%{opacity:.3;transform:scale(.8)}40%{opacity:1;transform:scale(1.1)}}' +
    '.sg-think{color:var(--muted);font-size:13.5px}' +
    '.sg-chips{display:flex;gap:8px;overflow-x:auto;padding:8px 12px 2px;scrollbar-width:none}.sg-chips::-webkit-scrollbar{display:none}' +
    '.sg-chip{flex:none;border:1px solid var(--green-line);background:var(--green-bg);color:var(--green-d);font-size:13px;padding:8px 13px;border-radius:99px;white-space:nowrap}' +
    '.sg-chip:active{opacity:.7}' +
    '.sg-in{display:flex;gap:8px;align-items:flex-end;padding:8px 12px calc(env(safe-area-inset-bottom,0px) + 10px);background:var(--bg)}' +
    '.sg-in textarea{flex:1;resize:none;max-height:110px;min-height:44px;border:1px solid var(--line);background:var(--surface);color:var(--text);border-radius:22px;padding:11px 16px;font:inherit;font-size:15px;line-height:1.4;outline:none}' +
    '.sg-in textarea:focus{border-color:var(--green)}' +
    '.sg-send{flex:none;width:44px;height:44px;border-radius:50%;background:var(--btn-grad);color:#fff;display:grid;place-items:center;border:1px solid var(--btn-bd)}' +
    '.sg-send:disabled{opacity:.45}.sg-send svg{width:20px;height:20px;stroke:#fff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '@media (prefers-reduced-motion:reduce){.sg-a.glow,.sg-a.glow::before,.sg-dots i,#sg-root{animation:none}.sg-a.glow{box-shadow:0 0 0 3px var(--green-bg)}}';
  var st = document.createElement('style'); st.id = 'sg-css'; st.textContent = css; document.head.appendChild(st);

  /* ---------- small helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function md(text) {
    var out = '', inList = false, para = [];
    function flush() { if (para.length) { out += '<p>' + para.join('<br>') + '</p>'; para = []; } }
    String(text).split('\n').forEach(function (raw) {
      var line = esc(raw.trim()).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      var m = /^(?:-|\*|•)\s+(.*)$/.exec(line);
      if (m) { flush(); if (!inList) { out += '<ul>'; inList = true; } out += '<li>' + m[1] + '</li>'; }
      else { if (inList) { out += '</ul>'; inList = false; } if (line) para.push(line); else flush(); }
    });
    flush(); if (inList) out += '</ul>';
    return out;
  }
  function loadHist() { try { hist = JSON.parse(ls(HIST) || '[]'); if (!Array.isArray(hist)) hist = []; } catch (e) { hist = []; } }
  function saveHist() { hist = hist.slice(-40); ls(HIST, JSON.stringify(hist)); }
  function fnClient() { return (typeof sb !== 'undefined' && sb && sb.functions) ? sb : null; }
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) { var t = setTimeout(function () { rej(new Error('timeout')); }, ms); p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); }); });
  }
  function invoke(body) {
    var c = fnClient();
    if (!c) return Promise.reject(new Error('not-ready'));
    return withTimeout(c.functions.invoke('ai-mentor', { body: body }), 60000).then(function (r) {
      if (r && r.error) {
        var ctx = r.error.context;
        if (ctx && typeof ctx.json === 'function') return ctx.json().then(function (j) { var e = new Error((j && j.error) || 'failed'); e.code = j && j.code; throw e; }, function () { throw new Error('failed'); });
        throw new Error('failed');
      }
      return r.data;
    });
  }

  /* ---------- the trader's closed trades (real only, no paper) ---------- */
  function collect() {
    if (typeof S === 'undefined' || !S || !Array.isArray(S.trades)) return null;
    var paper = function (t) { try { return typeof isPaper === 'function' ? isPaper(t) : String(t.ref || '').indexOf('PAPER-') === 0; } catch (e) { return false; } };
    var l = S.trades.filter(function (t) { return !paper(t) && t.date && +t.entry > 0 && +t.exit > 0 && +t.qty > 0; });
    l.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : String(b.time || '') > String(a.time || '') ? 1 : -1; });
    return l.slice(0, 800).map(function (t) {
      var note = String(t.note || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '').replace(/\d[\d\s-]{6,}\d/g, '').slice(0, 140);
      return { d: t.date, t: String(t.time || '').slice(0, 8), xt: String(t.exitTime || '').slice(0, 8), sd: t.side, en: +t.entry, ex: +t.exit, q: +t.qty,
        sym: String(t.scripName || '').slice(0, 30), su: String(t.setup || '').slice(0, 30), sl: +t.sl || 0, mis: String(t.mistake || '').slice(0, 80),
        md: String(t.maintain || '').slice(0, 10), rv: String(t.revenge || '').slice(0, 10), ot: String(t.overTrading || '').slice(0, 10), rb: String(t.ruleBreak || '').slice(0, 10), n: note };
    });
  }

  /* ---------- access check (server decides) ---------- */
  function ping(cb) {
    if (allowed) return cb && cb();
    if (pinging || Date.now() - lastPing < 20000) return;
    if (!fnClient()) return;
    pinging = true; lastPing = Date.now();
    invoke({ action: 'ping' }).then(function (d) {
      pinging = false;
      if (d && d.allowed) { allowed = true; try { sessionStorage.setItem(OKK, '1'); } catch (e) {} cb && cb(); }
    }, function () { pinging = false; });
  }

  /* ---------- Settings row ---------- */
  function inject() {
    var tour = document.querySelector('[data-act="tour-open"]');
    if (!tour || !tour.parentNode) return;
    if (tour.parentNode.querySelector('[data-sg="open"]')) return;
    if (!allowed) { ping(inject); return; }
    var b = document.createElement('button');
    b.className = 'li'; b.setAttribute('data-sg', 'open'); b.type = 'button';
    b.innerHTML = logo(26) + '<span class="grow">Saarthi<span class="lsub" style="color:var(--muted);font-weight:400">Your AI trading mentor</span></span>' +
      '<span class="r" style="color:var(--green-d);background:var(--green-bg);padding:4px 11px;border-radius:99px;font-size:11px;font-weight:500">Beta</span>';
    tour.parentNode.insertBefore(b, tour);
  }
  var raf = 0;
  new MutationObserver(function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; try { inject(); } catch (e) {} }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('[data-sg="open"]');
    if (t) { e.preventDefault(); e.stopPropagation(); openChat(); }
  }, true);

  /* ---------- chat screen ---------- */
  var QUICK = [
    ['How is my trading behaviour?', 'How is my overall trading behaviour? Be honest and specific.'],
    ['Where am I losing money?', 'Where exactly am I losing money, and what is the habit behind it?'],
    ['Winners vs losers: hold time', 'How does my hold time differ between winning and losing trades, and what does it say about me?'],
    ['Check revenge trading', 'Do I revenge trade or re-enter too fast after a loss? Show it from my data.'],
    ['Weekly review', 'Give me a review of my last 7 days compared with my overall pattern, and one thing to fix next week.']
  ];
  var ICO_BACK = '<svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>';
  var ICO_SEND = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';
  var ICO_UP = '<svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>';

  function bodyEl() { return root.querySelector('.sg-body'); }
  function nearBottom() { var b = bodyEl(); return b.scrollHeight - b.scrollTop - b.clientHeight < 140; }
  function toBottom() { var b = bodyEl(); b.scrollTop = b.scrollHeight; }
  function addRow(kind, html, extra) {
    var r = document.createElement('div'); r.className = 'sg-row' + (kind === 'u' ? ' u' : '');
    if (kind === 'a') r.innerHTML = '<div class="sg-av">' + logo(28) + '</div>';
    var b = document.createElement('div'); b.className = 'sg-b ' + (kind === 'u' ? 'sg-u' : 'sg-a') + (extra ? ' ' + extra : ''); b.innerHTML = html;
    r.appendChild(b); bodyEl().appendChild(r); return b;
  }
  function renderAll() {
    var b = bodyEl(); b.innerHTML = '';
    if (!hist.length) {
      b.innerHTML = '<div class="sg-hero">' + logo(64) + '<h2>Namaste, I am Saarthi</h2><p>I study your own trades and tell you what your behaviour says: where you lose, where you win and what to fix. Ask me anything about your trading. I do not give live-trade or stock advice.</p></div>';
    }
    hist.forEach(function (m) { addRow(m.r === 'u' ? 'u' : 'a', m.r === 'u' ? '<p>' + esc(m.c) + '</p>' : md(m.c), m.e ? 'err' : ''); });
    toBottom();
  }
  function setBusy(v) {
    busy = v;
    var s = root.querySelector('.sg-send'); if (s) s.disabled = v;
    var c = root.querySelector('.sg-chips'); if (c) c.style.display = v ? 'none' : '';
  }
  var STATUS = ['Reading your trades…', 'Looking for patterns…', 'Thinking it through…'];

  function reveal(bubble, text, done) {
    var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) {}
    var toks = text.split(/(\s+)/), step = Math.max(2, Math.ceil(toks.length / 70)), i = 0;
    if (reduce) { bubble.innerHTML = md(text); return done(); }
    (function tick() {
      i = Math.min(toks.length, i + step);
      var stick = nearBottom();
      bubble.innerHTML = md(toks.slice(0, i).join(''));
      if (stick) toBottom();
      if (i < toks.length) setTimeout(tick, 28); else done();
    })();
  }

  function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    var trades = collect();
    var hero = root.querySelector('.sg-hero'); if (hero) hero.remove();
    hist.push({ r: 'u', c: text }); saveHist();
    addRow('u', '<p>' + esc(text) + '</p>'); toBottom();
    setBusy(true);
    var bub = addRow('a', '<span class="sg-dots"><i></i><i></i><i></i></span><span class="sg-think">' + STATUS[0] + '</span>', 'glow');
    toBottom();
    var si = 0, tm = setInterval(function () { si = (si + 1) % STATUS.length; var t = bub.querySelector('.sg-think'); if (t) t.textContent = STATUS[si]; }, 2200);
    function fail(msg) {
      clearInterval(tm); bub.classList.remove('glow'); bub.classList.add('err'); bub.innerHTML = '<p>' + esc(msg) + '</p>';
      hist.push({ r: 'a', c: msg, e: 1 }); saveHist(); setBusy(false); toBottom();
    }
    if (trades === null) return fail('I could not read your trades yet. Open the app fully, wait for your trades to load and try again.');
    var msgs = hist.filter(function (m) { return !m.e; }).slice(-12).map(function (m) { return { role: m.r === 'u' ? 'user' : 'assistant', content: m.c }; });
    invoke({ action: 'chat', messages: msgs, trades: trades }).then(function (d) {
      clearInterval(tm);
      var reply = (d && d.reply) || '';
      if (!reply) return fail('I could not answer that. Please try again.');
      hist.push({ r: 'a', c: reply }); saveHist();
      bub.innerHTML = ''; /* glow stays on while the answer is written out */
      reveal(bub, reply, function () { bub.classList.remove('glow'); setBusy(false); toBottom(); });
    }, function (e) {
      var m = e && e.code === 'busy' ? 'I am a little busy right now. Please try again in a minute.'
        : e && e.code === 'not_allowed' ? 'Saarthi is not available for this account.'
        : e && e.code === 'auth' ? 'Please log in again.'
        : e && e.message === 'timeout' ? 'That took too long. Please try again.'
        : 'Something went wrong. Please try again.';
      fail(m);
    });
  }

  function openChat() {
    if (root) return;
    loadHist();
    root = document.createElement('div'); root.id = 'sg-root';
    root.innerHTML =
      '<div class="sg-top"><button class="sg-ib" data-s="close" aria-label="Back">' + ICO_BACK + '</button>' + logo(36) +
      '<div class="sg-ttl"><b>Saarthi</b><span>Your AI trading mentor · Beta</span></div>' +
      '<button class="sg-ctl" data-s="clear">Clear</button></div>' +
      '<div class="sg-body"></div>' +
      '<div class="sg-chips">' + QUICK.map(function (q, i) { return '<button class="sg-chip" data-q="' + i + '">' + esc(q[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="sg-in"><textarea rows="1" placeholder="Ask Saarthi about your trading…" aria-label="Message"></textarea><button class="sg-send" data-s="send" aria-label="Send">' + ICO_UP + '</button></div>';
    document.body.appendChild(root);
    document.documentElement.style.overflow = 'hidden';
    renderAll();
    var ta = root.querySelector('textarea'), clr = root.querySelector('[data-s="clear"]'), clrT = 0;
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(110, ta.scrollHeight) + 'px'; });
    ta.addEventListener('keydown', function (e) {
      var fine = false; try { fine = matchMedia('(pointer:fine)').matches; } catch (x) {}
      if (e.key === 'Enter' && !e.shiftKey && fine) { e.preventDefault(); go(); }
    });
    function go() { var v = ta.value; ta.value = ''; ta.style.height = 'auto'; send(v); }
    root.addEventListener('click', function (e) {
      var t = e.target.closest('[data-s],[data-q]'); if (!t) return;
      var s = t.getAttribute('data-s'), q = t.getAttribute('data-q');
      if (q != null) { send(QUICK[+q][1]); return; }
      if (s === 'close') closeChat();
      else if (s === 'send') go();
      else if (s === 'clear') {
        if (busy) return;
        if (!clr.classList.contains('warn')) { clr.classList.add('warn'); clr.textContent = 'Tap again to clear'; clrT = setTimeout(function () { clr.classList.remove('warn'); clr.textContent = 'Clear'; }, 3000); }
        else { clearTimeout(clrT); hist = []; saveHist(); renderAll(); clr.classList.remove('warn'); clr.textContent = 'Clear'; }
      }
    });
    /* keep the input above the phone keyboard */
    var vv = window.visualViewport;
    function fit() { if (!root) return; if (vv) { root.style.height = vv.height + 'px'; root.style.top = vv.offsetTop + 'px'; } }
    if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); root._fit = fit; fit(); }
    document.addEventListener('keydown', escKey);
  }
  function escKey(e) { if (e.key === 'Escape') closeChat(); }
  function closeChat() {
    if (!root) return;
    var vv = window.visualViewport; if (vv && root._fit) { vv.removeEventListener('resize', root._fit); vv.removeEventListener('scroll', root._fit); }
    document.removeEventListener('keydown', escKey);
    root.remove(); root = null; busy = false;
    document.documentElement.style.overflow = '';
  }
})();
