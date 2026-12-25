/* 하이퍼클래스 랜딩 한국어/English 전환 v1.3.0 (2026-12-25)
 * 대상: hyperclass.ai, benjamin.consulting 의 GHL 사이트 페이지(사이트 머리말 코드에 이 스크립트 한 줄).
 *   <script src="https://cdn.jsdelivr.net/gh/benjaminhyperclass/hyperclass-help-ko@cdn/js/site-i18n.js"></script>
 * 언어 결정 순서: 주소 ?lang=en|ko(저장됨) → localStorage.hcSiteLang → 브라우저 언어(ko* 면 한국어, 그 밖은 English).
 * English 일 때만 사전(js/site-en/<호스트>.json — 한국어 원문 → English, 공백 정규화 키)을 받아 글자·속성·제목·메타를 바꾼다.
 * 오른쪽 위 'KO | EN' 버튼 — 머리글 메뉴(SLOTS, 예: hyperclass.ai 로그인 옆)가 보이면 그 안에, 없거나 숨겨지면 화면 오른쪽 위에 고정. 한국어로 돌아갈 때는 새로고침(원문 복원이 확실하다).
 * 사전은 GitHub raw cdn 브랜치에서 매번 재검증(no-cache) — 사전을 고치면 머리말 코드 수정 없이 5분 안에 반영된다.
 * 사전에 없는 문장은 한국어로 남는다(페이지를 고치면 사전도 갱신 — scripts 없이 js/site-en/*.json 만 고친다).
 */
(function () {
  'use strict';
  if (window.__hcSiteI18n) return;
  var KEY = 'hcSiteLang';
  var host = location.hostname.replace(/^www\./, '');
  var me = document.currentScript && document.currentScript.src || '';
  var BASE = me ? me.replace(/js\/site-i18n\.js(?:[?#].*)?$/, '') : 'https://cdn.jsdelivr.net/gh/benjaminhyperclass/hyperclass-help-ko@cdn/';
  var api = window.__hcSiteI18n = { v: '1.3.0', host: host, lang: null, hits: 0, misses: 0 };

  function getLang() {
    var m = location.search.match(/[?&]lang=(en|ko)\b/);
    if (m) { try { localStorage.setItem(KEY, m[1]); } catch (e) {} return m[1]; }
    try { var s = localStorage.getItem(KEY); if (s === 'en' || s === 'ko') return s; } catch (e) {}
    return /^ko\b/i.test(navigator.language || navigator.userLanguage || '') ? 'ko' : 'en';
  }
  var lang = api.lang = getLang();

  /* ---- 전환 버튼 ---- */
  function button() {
    if (!document.body || document.getElementById('hc-site-lang')) return;
    var b = document.createElement('div');
    b.id = 'hc-site-lang'; b.setAttribute('translate', 'no'); b.className = 'notranslate';
    b.setAttribute('role', 'group'); b.setAttribute('aria-label', lang === 'en' ? 'Language' : '언어');
    b.style.cssText = 'z-index:2147483000;display:flex;flex:none;gap:2px;padding:3px;border-radius:999px;' +
      'background:rgba(255,255,255,.94);border:1px solid rgba(16,24,40,.14);box-shadow:0 2px 8px rgba(16,24,40,.12);' +
      'font:600 12px/1 Pretendard,-apple-system,"Segoe UI",sans-serif;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)';
    [['ko', 'KO', '한국어'], ['en', 'EN', 'English']].forEach(function (o) {
      var a = document.createElement('button');
      a.type = 'button'; a.textContent = o[1]; a.title = o[2]; a.setAttribute('aria-label', o[2]);
      a.setAttribute('aria-pressed', String(lang === o[0]));
      a.style.cssText = 'border:0;cursor:pointer;min-width:36px;height:28px;padding:0 10px;border-radius:999px;font:inherit;' +
        (lang === o[0] ? 'background:#111827;color:#fff' : 'background:transparent;color:#475467');
      a.addEventListener('click', function () {
        if (lang === o[0]) return;
        try { localStorage.setItem(KEY, o[0]); } catch (e) {}
        var u = location.href.replace(/([?&])lang=(en|ko)&?/, '$1').replace(/[?&]$/, '');
        if (u !== location.href) location.replace(u); else location.reload();
      });
      b.appendChild(a);
    });
    document.body.appendChild(b);
    place(); window.addEventListener('resize', place);
    [500, 1500, 3000, 6000].forEach(function (t) { setTimeout(place, t); });
  }
  // 머리글 안 자리: 보이는 첫 번째 것 앞에 넣는다(사이트별로 추가).
  var SLOTS = ['.hc-login-g'];
  function slot() {
    for (var i = 0; i < SLOTS.length; i++) {
      var e = document.querySelector(SLOTS[i]);
      if (e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden') return e;
    }
    return null;
  }
  function place() {
    var b = document.getElementById('hc-site-lang'); if (!b) return;
    var s = slot();
    if (s) {
      if (b.parentNode !== s) s.insertBefore(b, s.firstChild);
      b.style.position = 'static'; b.style.top = b.style.right = ''; b.style.marginRight = '12px'; b.style.alignSelf = 'center';
      b.style.boxShadow = 'none';
    } else {
      if (b.parentNode !== document.body) document.body.appendChild(b);
      b.style.position = 'fixed'; b.style.top = '14px'; b.style.right = '14px'; b.style.marginRight = '';
      b.style.boxShadow = '0 2px 8px rgba(16,24,40,.12)';
    }
  }
  function whenBody(fn) {
    if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn);
  }
  whenBody(button);
  if (lang !== 'en') return;

  /* ---- English: 사전 받기 전까지 화면을 잠시 가린다(최대 2.5초) ---- */
  document.documentElement.lang = 'en';
  var veil = document.createElement('style');
  veil.id = 'hc-site-veil';
  veil.textContent = 'body{visibility:hidden!important}';
  (document.head || document.documentElement).appendChild(veil);
  var lifted = false;
  function lift() { if (lifted) return; lifted = true; try { veil.remove(); } catch (e) {} }
  setTimeout(lift, 2500);

  // v1.3.0: 사전은 GitHub raw(cdn 브랜치, 약 5분 캐시)에서 먼저 — jsDelivr 의 @cdn 별칭은 퍼지해도 옛 커밋을 줄 때가 있었다. 실패하면 jsDelivr.
  var RAW = 'https://raw.githubusercontent.com/benjaminhyperclass/hyperclass-help-ko/cdn/js/site-en/' + host + '.json';
  function dictFetch() {
    return fetch(RAW, { credentials: 'omit', cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('raw ' + r.status); return r; })
      .catch(function () { return fetch(BASE + 'js/site-en/' + host + '.json', { credentials: 'omit', cache: 'no-cache' }); });
  }
  var D = null, ATTRS = ['placeholder', 'alt', 'title', 'aria-label'];
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function tr(s) {
    var k = norm(s); if (!k || !/[\uAC00-\uD7A3]/.test(k)) return null;
    if (Object.prototype.hasOwnProperty.call(D, k)) { api.hits++; return D[k]; }
    api.misses++; return null;
  }
  var INLINE = /^(SPAN|STRONG|B|EM|I|U|MARK|SMALL|A|SUP|SUB|CODE|LABEL)$/;
  function prevText(n) {
    var x = n;
    for (var d = 0; d < 3 && x; d++) {
      var p = x.previousSibling;
      while (p && p.nodeType === 3 && !p.nodeValue.length) p = p.previousSibling;
      if (p) { if (p.nodeType === 1 && p.tagName === 'BR') return ''; return p.textContent || ''; }
      x = x.parentNode;
      if (!x || x.nodeType !== 1 || !INLINE.test(x.tagName)) return '';
    }
    return '';
  }
  function textNode(n) {
    var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.nodeName)) return;
    if (p.closest && p.closest('#hc-site-lang,[translate="no"]')) return;
    var s = n.nodeValue, v = tr(s); if (v === null) return;
    var lead = /^\s/.test(s) ? ' ' : '', tail = /\s$/.test(s) ? ' ' : '';
    // 한국어는 조각이 붙어 있어도('…사업의' + '첫 자동화 시스템' + '을 완성…') 영어는 띄어야 한다 — 앞 글자가 붙어 있고
    // 영어 값이 글자로 시작하면 한 칸 띄운다(줄바꿈 태그 뒤·문장부호 시작은 그대로).
    if (!lead && v && /^[A-Za-z0-9(“"‘'$₩—–-]/.test(v)) { var pt = prevText(n); if (pt && /[^\s(“"‘'\/]$/.test(pt)) lead = ' '; }
    var out = v === '' ? '' : lead + v + tail;
    if (out !== s) n.nodeValue = out;
  }
  function el(e) {
    if (e.closest && e.closest('#hc-site-lang')) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = e.getAttribute && e.getAttribute(ATTRS[i]); if (!a) continue;
      var v = tr(a); if (v !== null && v !== a) e.setAttribute(ATTRS[i], v);
    }
    if (e.tagName === 'INPUT' && /^(button|submit)$/i.test(e.type) && e.value) { var w = tr(e.value); if (w !== null) e.value = w; }
  }
  function pass(root) {
    if (!root) return;
    if (root.nodeType === 3) { textNode(root); return; }
    if (root.nodeType !== 1) return;
    el(root);
    var it = document.createTreeWalker(root, 1 | 4), n;
    while ((n = it.nextNode())) { if (n.nodeType === 3) textNode(n); else el(n); }
  }
  function head() {
    var t = tr(document.title); if (t) document.title = t;
    var ms = document.querySelectorAll('meta[name="description"],meta[property^="og:"],meta[name^="twitter:"],meta[name="keywords"]');
    for (var i = 0; i < ms.length; i++) { var c = ms[i].getAttribute('content'); var v = c && tr(c); if (v) ms[i].setAttribute('content', v); }
  }
  function run() {
    head(); pass(document.body); lift();
    var busy = false;
    new MutationObserver(function (ms) {
      if (busy) return; busy = true;
      try {
        for (var i = 0; i < ms.length; i++) {
          var m = ms[i];
          if (m.type === 'characterData') textNode(m.target);
          else if (m.type === 'attributes') el(m.target);
          else for (var j = 0; j < m.addedNodes.length; j++) pass(m.addedNodes[j]);
        }
      } finally { busy = false; }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value']) });
    new MutationObserver(head).observe(document.querySelector('title') || document.head, { subtree: true, childList: true, characterData: true });
  }
  // 시험용: window.__hcSiteDict 를 먼저 넣어 두면 받지 않고 그 사전을 쓴다.
  (window.__hcSiteDict ? Promise.resolve({ ok: true, json: function () { return window.__hcSiteDict; } }) : dictFetch())
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      D = {}; for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k)) D[norm(k)] = d[k];
      api.size = Object.keys(D).length;
      whenBody(run);
    })
    .catch(function (e) { api.error = String(e && e.message || e); lift(); });
})();
