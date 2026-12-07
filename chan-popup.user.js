// ==UserScript==
// @name         Chặn popup Shopee/TikTok Shop trên web đọc truyện
// @namespace    chan-popup-shopee-tiktok
// @version      1.13.0
// @description  Chặn các cú bấm bị cướp sang Shopee, TikTok Shop, Lazada: popup, nút "Close" giả, nút "Chương sau" bị gài link, tab mới tự bật, hình nổi (bóng, vợt...) đè lên truyện.
// @updateURL    https://raw.githubusercontent.com/melaniedang/Web-ch-n-qu-ng-c-o/claude/block-mobile-ad-popups-yujame/chan-popup.user.js
// @downloadURL  https://raw.githubusercontent.com/melaniedang/Web-ch-n-qu-ng-c-o/claude/block-mobile-ad-popups-yujame/chan-popup.user.js
// @match        *://*/*
// @exclude      *://*.shopee.vn/*
// @exclude      *://shopee.vn/*
// @exclude      *://*.tiktok.com/*
// @exclude      *://*.lazada.vn/*
// @run-at       document-start
// @inject-into  page
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '1.13.0';
  // Báo lỗi ra màn hình (để chụp gửi lại khi script không chạy được)
  function showBadge(msg, color) {
    const draw = () => {
      try {
        const b = document.createElement('div');
        b.textContent = msg;
        b.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;' +
          'background:' + color + ';color:#fff;font:12px/1.4 system-ui,sans-serif;padding:6px 12px;border-radius:14px;' +
          'pointer-events:none;max-width:92vw;text-align:center';
        (document.body || document.documentElement).appendChild(b);
        setTimeout(() => b.remove(), color === '#b00020' ? 15000 : 2500);
      } catch (e) {}
    };
    if (document.body) draw(); else document.addEventListener('DOMContentLoaded', draw);
  }
  const EARLY = document.readyState === 'loading' && !document.body;
  if (window.top === window) {
    if (window.__chanpopupLoaded) return; // đã cài 2 bản → chỉ chạy 1
    window.__chanpopupLoaded = VERSION;
  }
  try {

  // ---- 1. Danh sách đích bị chặn (thêm domain vào đây nếu gặp chỗ mới) ----
  const BLOCKED = [
    /(^|\.)shopee\.(vn|com|co\.id|ph|sg|com\.my|co\.th)$/i,
    /(^|\.)shp\.ee$/i,
    /(^|\.)shope\.ee$/i,
    /(^|\.)s\.shopee\./i,
    /(^|\.)tiktok\.com$/i,
    /(^|\.)tiktokv\.com$/i,
    /(^|\.)vt\.tiktok\.com$/i,
    /(^|\.)lazada\.(vn|com)$/i,
    /(^|\.)lzd\.co$/i,
    /(^|\.)tiki\.vn$/i,
    /(^|\.)ti\.ki$/i,
    // Du lịch / đặt phòng (link affiliate)
    /(^|\.)traveloka\.(com|vn)$/i,
    /(^|\.)trvl\.ink$/i,
    /(^|\.)agoda\.(com|vn)$/i,
    /(^|\.)klook\.com$/i,
    /(^|\.)trip\.com$/i,
    // Mạng affiliate trung gian (link quảng cáo đi qua đây rồi mới tới shop)
    /(^|\.)(isclix|accesstrade|atrk|involve|invl|invol|ecomobi|masoffer|adpia|cityads|admitad|ad\.admitad|alitems|clickbank|awin1|linksynergy|shareasale|tradedoubler|lnk\.bio|shorten\.asia|rutgon)\./i,
    /(^|\.)(invl\.io|invol\.co|go\.isclix\.com|fast\.accesstrade\.com\.vn|bit\.ly\/shopee)$/i,
  ];
  // Các scheme mở thẳng app trên điện thoại
  const BLOCKED_SCHEMES = /^(intent|shopeevn|shopee|snssdk\d*|tiktok|lazada|tikivn|market|traveloka|agoda|klook|tiki):/i;

  function isBlocked(url) {
    if (!url) return false;
    const s = String(url).trim();
    if (BLOCKED_SCHEMES.test(s)) {
      // intent://...#Intent;package=com.shopee.vn;end → chỉ chặn khi trỏ tới app mua sắm/TikTok
      if (/^intent:/i.test(s)) return /shopee|tiktok|musically|ss\.android|lazada|tiki|traveloka|agoda|klook/i.test(s);
      return true;
    }
    let host;
    try {
      host = new URL(s, location.href).hostname;
    } catch (e) {
      return false;
    }
    if (host === location.hostname) return false;
    return BLOCKED.some((re) => re.test(host)) || GAMBLING.test(host);
  }

  // Web cá độ / nhà cái (hay đổi domain: new88tanthu.online, f8bet19.city...)
  const GAMBLING = /(new88|f8bet|789bet|jun88|hi88|shbet|kubet|ku\d{2,}|8kbet|mb66|okvip|f168|qq88|nhatvip|go88|sunwin|hitclub|b52|rikvip|fb88|w88|fun88|m88|188bet|12bet|vn88|bk8|fi88|ae888|33win|nohu|sv388|win55|j88|tf88|bet88|v9bet|da88|man88|xoso66|onbet|mu88|zbet|five88|lucky88|loto188|net88|abc8|sky88|vipwin|xx88|good88|u888|nbet|bet\d{2,}|casino|nhacai|nha-cai|keonhacai|taixiu|tai-xiu|xocdia|xoc-dia|danhbai|gamebai|game-bai|banca|ban-ca)/i;

  // So sánh "cùng một web" (sangchanhteam.com = www.sangchanhteam.com = cdn.sangchanhteam.com)
  const SLD = /\.(com|net|org|edu|gov|ac|co|info|biz|name|pro|int|health)\.[a-z]{2}$/i;
  function siteOf(host) {
    const parts = String(host).toLowerCase().split('.');
    return parts.slice(SLD.test(host) ? -3 : -2).join('.');
  }
  function isCrossSite(url) {
    const raw = String(url || '').trim();
    if (!raw) return false;
    let u;
    try { u = new URL(raw, location.href); } catch (e) { return false; }
    if (u.protocol === 'javascript:' || u.protocol === 'about:' || u.protocol === 'blob:' || u.protocol === 'data:') return false;
    if (!/^https?:$/.test(u.protocol)) return true; // intent://, shopee://, tiktok://...
    return siteOf(u.hostname) !== siteOf(location.hostname);
  }
  const noHash = (u) => { try { const x = new URL(u, location.href); x.hash = ''; return x.href; } catch (e) { return String(u); } };
  // Link bạn TỰ bấm (chạm thật vào link thật) → cho đi. Còn lại → chặn.
  let lastTrusted = null;
  let allowOnce = null;
  function trustedNav(url) {
    return !!lastTrusted && Date.now() - lastTrusted.t < 5000 && noHash(lastTrusted.url) === noHash(url);
  }


  // ---- 0. Chặn mạng quảng cáo (Google AdSense/Ad Manager, banner dính đầu/cuối trang...) ----
  const AD_NET = /(googlesyndication|doubleclick|googleadservices|adtrafficquality|adservice\.google|googletagservices|amazon-adsystem|taboola|outbrain|mgid\.com|adnxs|criteo|popads|propellerads|adsterra|exoclick|onclicka|hilltopads|admicro|adtima|eclick\.vn|ambientplatform|vliplatform|clickadu|monetag|a-ads\.com|browpotware|aj1559\.online|highperformanceformat|profitablecpmrate|effectivegatecpm|realizationnewestfangs|pemsrv|tsyndicate|juicyads|trafficjunky|adcash|richads|galaksion|hilltopads|bidgear|vidoomy|zeropark)/i;

  // Nhận diện chung cho mạng quảng cáo "đổi domain liên tục" (popunder, hình nổi...)
  const SAFE_CDN = /(^|\.)(googletagmanager\.com|google-analytics\.com|gstatic\.com|google\.com|recaptcha\.net|cloudflare\.com|cdnjs\.cloudflare\.com|jsdelivr\.net|unpkg\.com|jquery\.com|bootstrapcdn\.com|fontawesome\.com|facebook\.net|youtube\.com|ytimg\.com|disqus\.com|disquscdn\.com|wp\.com|gravatar\.com|hcaptcha\.com|challenges\.cloudflare\.com)$/i;
  const JUNK_TLD = /\.(online|xyz|top|site|click|icu|pro|space|fun|store|cfd|sbs|lol|quest|rest|bond|cyou|monster|buzz|live|website|world|today|life|work|link|best|bid|win|loan|racing|cam|surf|autos|boats|homes|motorcycles|beauty|hair|makeup|skin|mom|yachts)$/i;
  function isAdScript(n) {
    const src = n.getAttribute('src') || '';
    if (!src) return false;
    if (AD_NET.test(src)) return true;
    let u;
    try { u = new URL(src, location.href); } catch (e) { return false; }
    const host = u.hostname;
    if (!host || host === location.hostname || host.endsWith('.' + location.hostname.replace(/^www\./, ''))) return false;
    if (SAFE_CDN.test(host)) return false;
    // Dấu hiệu điển hình của script popunder: tắt Rocket Loader của Cloudflare
    if (n.getAttribute('data-cfasync') === 'false') return true;
    // Domain rác: đuôi lạ, hoặc tên kiểu "aj1559", "x7k2.top"
    if (JUNK_TLD.test(host)) return true;
    if (/^[a-z]{1,3}\d{3,}\./i.test(host)) return true;
    return false;
  }
  const AD_CSS = [
    'ins.adsbygoogle', '.adsbygoogle', '[data-anchor-status]', '[data-ad-slot]', '[data-ad-client]',
    'iframe[id^="aswift_"]', 'iframe[id^="google_ads_iframe"]', '[id^="google_ads_iframe"]',
    '[id^="div-gpt-ad"]', 'div[id^="gpt_unit_"]', 'iframe[src*="googlesyndication"]',
    'iframe[src*="doubleclick"]', 'iframe[src*="amazon-adsystem"]', '.google-auto-placed',
    '[id^="google_vignette"]', 'iframe[name="googlefcPresent"]',
  ].join(',') + '{display:none!important;visibility:hidden!important;height:0!important;min-height:0!important}' +
    // Google anchor ad đẩy trang xuống bằng padding → trả lại
    'html[style*="padding-top"],html[style*="padding-bottom"]{padding-top:0!important;padding-bottom:0!important}';
  function addCSS() {
    const host = document.head || document.documentElement;
    if (!host || document.getElementById('__chanpopup_css')) return;
    const st = document.createElement('style');
    st.id = '__chanpopup_css';
    st.textContent = AD_CSS;
    host.appendChild(st);
  }
  addCSS();

  function killScript(n) {
    if (n && n.tagName === 'SCRIPT' && isAdScript(n)) {
      n.type = 'javascript/blocked';
      n.removeAttribute('src');
      return true;
    }
    if (n && n.tagName === 'IFRAME' && n.src && AD_NET.test(n.src)) {
      n.removeAttribute('src');
      return true;
    }
    // Iframe của web khác: không cho tự mở tab / chuyển cả trang đi
    if (n && n.tagName === 'IFRAME' && !n.hasAttribute('sandbox') && n.getAttribute('src') && isCrossSite(n.src)) {
      const SB = 'allow-scripts allow-same-origin allow-forms allow-presentation';
      if (n.isConnected && n.parentNode) {
        // iframe đã nằm trong trang → thay bằng bản sao có sandbox ngay từ đầu
        const c = n.cloneNode(true);
        c.setAttribute('sandbox', SB);
        n.parentNode.replaceChild(c, n);
      } else {
        n.setAttribute('sandbox', SB);
      }
    }
    return false;
  }
  // Script quảng cáo chèn động
  ['appendChild', 'insertBefore'].forEach((fn) => {
    const real = Node.prototype[fn];
    Node.prototype[fn] = function (node, ...rest) {
      killScript(node);
      return real.call(this, node, ...rest);
    };
  });
  // Script quảng cáo có sẵn trong HTML: chặn trước khi trình duyệt chạy
  new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) {
      killScript(n);
      if (n.tagName === 'HEAD' || n.tagName === 'HTML') addCSS();
    }
  }).observe(document, { childList: true, subtree: true });

  // Quảng cáo hay dùng shadow DOM "đóng" để trốn trình chặn → buộc mở
  try {
    const realAttach = Element.prototype.attachShadow;
    if (realAttach) {
      Element.prototype.attachShadow = function (init) {
        return realAttach.call(this, Object.assign({}, init, { mode: 'open' }));
      };
    }
  } catch (e) {}

  // ---- Thông báo nhỏ để biết script đã chặn ----
  let toastTimer;
  function toast(msg) {
    try {
      let el = document.getElementById('__chanpopup_toast');
      if (!el) {
        el = document.createElement('div');
        el.id = '__chanpopup_toast';
        el.style.cssText =
          'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483647;' +
          'background:rgba(20,20,20,.88);color:#fff;font:13px/1.4 system-ui,sans-serif;' +
          'padding:8px 14px;border-radius:20px;pointer-events:none;max-width:90vw;text-align:center';
        (document.body || document.documentElement).appendChild(el);
      }
      el.textContent = '🛡️ ' + msg;
      el.style.display = 'block';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => (el.style.display = 'none'), 1800);
    } catch (e) {}
  }

  function blockedMsg(url) {
    let host = String(url);
    try {
      host = new URL(url, location.href).hostname || host.split(':')[0];
    } catch (e) {}
    toast('Đã chặn chuyển sang ' + host.slice(0, 40));
    // Lỡ chặn nhầm link bạn muốn mở → nút "Vẫn mở" (không hiện với Shopee/TikTok/cá độ)
    try {
      if (!/^https?:/i.test(new URL(url, location.href).protocol) || isBlocked(url)) return;
      const el = document.getElementById('__chanpopup_toast');
      const btn = document.createElement('button');
      btn.textContent = 'Vẫn mở';
      btn.style.cssText = 'margin-left:10px;pointer-events:auto;background:#fff;color:#111;border:0;border-radius:12px;padding:3px 10px;font:inherit;font-weight:600';
      btn.addEventListener('click', (ev) => {
        if (!ev.isTrusted) return;
        ev.stopImmediatePropagation();
        allowOnce = url;
        location.href = url;
      }, true);
      el.style.pointerEvents = 'auto';
      el.appendChild(btn);
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { el.style.display = 'none'; el.style.pointerEvents = 'none'; }, 4000);
    } catch (e) {}
  }

  // ---- 2. Chặn window.open (tab mới tự bật) ----
  const fakeWindow = () => {
    const w = {
      closed: false,
      opener: null,
      focus() {},
      blur() {},
      close() { w.closed = true; },
      postMessage() {},
      document: { write() {}, writeln() {}, open() {}, close() {}, body: null },
      location: { href: '', assign() {}, replace() {} },
    };
    return w;
  };
  const realOpen = window.open;
  window.open = function (url, ...rest) {
    // Popunder kiểu mở tab trống rồi gán location sau → cũng chặn
    const ok = url && allowOnce && noHash(url) === noHash(allowOnce);
    if (!ok && (!url || url === 'about:blank' || isBlocked(url) || isCrossSite(url))) {
      blockedMsg(url || 'tab mới');
      return fakeWindow();
    }
    return realOpen.call(window, url, ...rest);
  };

  // ---- 3. Chặn bấm vào link Shopee/TikTok (kể cả lớp phủ trong suốt) ----
  function findLink(ev) {
    const path = ev.composedPath ? ev.composedPath() : [ev.target];
    for (const n of path) {
      if (n && n.tagName === 'A' && n.href) return n;
      if (n && n.tagName === 'AREA' && n.href) return n;
    }
    return null;
  }

  // Link mới bị chèn vào trang (để biết link phủ lên nút "Chương sau" vừa xuất hiện)
  const insertedAt = new WeakMap();
  // Link nội bộ dẫn sang trang khác của web (Chương sau, Chương trước, Mục lục...)
  function isInternalNav(a) {
    try {
      const u = new URL(a.href, location.href);
      if (!/^https?:$/.test(u.protocol) || isCrossSite(u.href)) return false;
      return u.pathname !== location.pathname || u.search !== location.search;
    } catch (e) { return false; }
  }
  function looksInvisible(a) {
    try {
      const cs = getComputedStyle(a);
      if (parseFloat(cs.opacity) < 0.1 || cs.visibility === 'hidden') return true;
      return !(a.textContent || '').trim() && !a.querySelector('img,svg,picture,canvas,i,span');
    } catch (e) { return false; }
  }
  function onClick(ev) {
    const a = findLink(ev);
    if (!a) return;
    // KHOÁ NÚT CHUYỂN CHƯƠNG: bạn bấm link nội bộ → trình duyệt đi thẳng,
    // không cho script quảng cáo nào nghe thấy cú bấm này (nên không thể chen Shopee/cá độ vào)
    if (ev.isTrusted && isInternalNav(a)) {
      ev.stopImmediatePropagation();
      return;
    }
    // Link sang web khác nằm trong khung nổi/lớp phủ/vừa bị chèn/trong suốt = bẫy quảng cáo
    const t = insertedAt.get(a);
    const trap = isBlocked(a.href) || (isCrossSite(a.href) &&
      (!ev.isTrusted || !!floatingRoot(a) || looksInvisible(a) || (t && Date.now() - t < 4000)));
    if (!trap) {
      if (ev.isTrusted && isCrossSite(a.href)) lastTrusted = { url: a.href, t: Date.now() };
      return;
    }
    {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      blockedMsg(a.href);
      // Gỡ luôn link bẫy để lần bấm sau đi đúng chỗ
      neutralize(a);
    }
  }
  // Đăng ký ở window + capture để chạy TRƯỚC script quảng cáo
  ['click', 'auxclick', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'pointerdown', 'pointerup'].forEach((t) => {
    window.addEventListener(
      t,
      (ev) => {
        if (t === 'click' || t === 'auxclick') return onClick(ev);
        // Với các event khác chỉ chặn script quảng cáo nghe event, không preventDefault (để cuộn trang bình thường)
        const a = findLink(ev);
        if (a && (isBlocked(a.href) || (ev.isTrusted && isInternalNav(a)))) ev.stopImmediatePropagation();
      },
      { capture: true, passive: true }
    );
  });

  // Quảng cáo lén đổi link "Chương sau" thành link quảng cáo → đổi lại ngay
  try {
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'attributes') {
          const a = m.target;
          if (a.tagName === 'A' && m.oldValue && !isCrossSite(m.oldValue) && isCrossSite(a.getAttribute('href'))) {
            a.setAttribute('href', m.oldValue);
            toast('Đã chặn link bị tráo');
          }
        } else if (document.readyState !== 'loading') {
          for (const n of m.addedNodes) {
            if (n.nodeType !== 1) continue;
            if (n.tagName === 'A') insertedAt.set(n, Date.now());
            if (n.querySelectorAll) n.querySelectorAll('a').forEach((x) => insertedAt.set(x, Date.now()));
          }
        }
      }
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['href'], attributeOldValue: true });
  } catch (e) {}

  // Popunder lấy window.open "sạch" từ iframe ẩn → vá luôn window.open trong mọi iframe cùng nguồn
  function patchWin(w) {
    try {
      if (!w || w === window || w.__chanpopupPatched) return;
      w.__chanpopupPatched = true;
      w.open = window.open;
      if (w.HTMLAnchorElement) w.HTMLAnchorElement.prototype.click = HTMLAnchorElement.prototype.click;
      if (w.HTMLFormElement) w.HTMLFormElement.prototype.submit = HTMLFormElement.prototype.submit;
    } catch (e) {}
  }
  try {
    const cw = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow');
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', {
      configurable: true, enumerable: cw.enumerable,
      get() { const w = cw.get.call(this); patchWin(w); return w; },
    });
    const cd = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentDocument');
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentDocument', {
      configurable: true, enumerable: cd.enumerable,
      get() { const d = cd.get.call(this); if (d) patchWin(d.defaultView); return d; },
    });
  } catch (e) {}

  // Link bị script bấm hộ: a.click() / dispatchEvent
  const realAClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (isBlocked(this.href) || isCrossSite(this.href)) return blockedMsg(this.href);
    return realAClick.call(this);
  };
  const realDispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (ev) {
    if (this instanceof HTMLAnchorElement && ev && ev.type === 'click' && (isBlocked(this.href) || isCrossSite(this.href))) {
      blockedMsg(this.href);
      return false;
    }
    return realDispatch.call(this, ev);
  };
  const realSubmit = HTMLFormElement.prototype.submit;
  HTMLFormElement.prototype.submit = function () {
    if (isBlocked(this.action) || isCrossSite(this.action)) return blockedMsg(this.action);
    return realSubmit.call(this);
  };

  // ---- 4. Chặn chuyển trang bằng location.href = '...' ----
  // Navigation API (Chrome/Edge/Samsung, Safari & Firefox bản mới)
  if (window.navigation && typeof window.navigation.addEventListener === 'function') {
    window.navigation.addEventListener('navigate', (e) => {
      try {
        const url = e.destination && e.destination.url;
        if (!url || !e.cancelable) return;
        if (allowOnce && noHash(url) === noHash(allowOnce)) { allowOnce = null; return; }
        if (isBlocked(url) || (isCrossSite(url) && !trustedNav(url))) {
          e.preventDefault();
          blockedMsg(url);
        }
      } catch (err) {}
    });
  }

  // ---- 5. Dọn link bẫy, iframe quảng cáo, lớp phủ toàn màn hình ----
  function neutralize(a) {
    try {
      a.removeAttribute('href');
      a.removeAttribute('onclick');
      a.style.pointerEvents = 'none';
      // Nếu là lớp phủ to che màn hình → ẩn hẳn
      const r = a.getBoundingClientRect();
      if (r.width * r.height > window.innerWidth * window.innerHeight * 0.3) a.style.display = 'none';
    } catch (e) {}
  }

  function isOverlay(el) {
    try {
      const cs = getComputedStyle(el);
      if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
      const r = el.getBoundingClientRect();
      return r.width * r.height > window.innerWidth * window.innerHeight * 0.5;
    } catch (e) {
      return false;
    }
  }

  function sweep(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('a[href], area[href]').forEach((a) => {
      if (!isBlocked(a.href)) return;
      // Popup/banner quảng cáo: ẩn khối cha gần nhất đang nổi lên trên trang
      let box = a;
      for (let i = 0; i < 6 && box.parentElement && box.parentElement !== document.body; i++) {
        const cs = getComputedStyle(box.parentElement);
        box = box.parentElement;
        if (cs.position === 'fixed') break;
      }
      // Không ẩn khối chứa link nội bộ của web (vd thanh "Chương trước / Chương sau")
      const hasSiteLinks = [...box.querySelectorAll('a[href]')].some((x) => {
        try { return new URL(x.href).hostname === location.hostname; } catch (e) { return false; }
      });
      if (!hasSiteLinks && (getComputedStyle(box).position === 'fixed' || isOverlay(a))) {
        box.style.setProperty('display', 'none', 'important');
      }
      neutralize(a);
    });
    root.querySelectorAll('iframe[src]').forEach((f) => {
      if (isBlocked(f.src)) f.remove();
    });
  }


  // ---- 6. Ẩn "vật thể nổi" (quả bóng, cây vợt...) đè lên màn hình ----
  // Quảng cáo kiểu này không có link Shopee trong HTML (link nằm trong JS),
  // nên nhận diện bằng hình dạng: nổi trên trang + chỉ có hình + không có chữ/link của web.
  const SAFE_TAGS = /^(HTML|BODY|HEADER|NAV|MAIN|ARTICLE|FOOTER)$/;
  function sameSite(href) {
    try { return new URL(href, location.href).hostname === location.hostname; } catch (e) { return false; }
  }
  // Tất cả tổ tiên đang "nổi" (từ trong ra ngoài)
  function floatingChain(el) {
    const anc = [];
    for (let n = el; n && n.nodeType === 1 && !SAFE_TAGS.test(n.tagName); n = n.parentElement) anc.push(n);
    const styles = anc.map((n) => getComputedStyle(n));
    const fixedIdx = styles.findIndex((cs) => cs.position === 'fixed' || cs.position === 'sticky');
    const out = [];
    anc.forEach((n, i) => {
      const cs = styles[i];
      const z = parseInt(cs.zIndex, 10) || 0;
      // khung absolute nằm BÊN TRONG một lớp fixed cũng là khung nổi
      if (cs.position === 'fixed' || cs.position === 'sticky' || (cs.position === 'absolute' && (z >= 50 || (fixedIdx > i)))) out.push(n);
    });
    return out;
  }
  function hasSiteLinks(el) {
    return [...el.querySelectorAll('a[href]')].some((a) => sameSite(a.getAttribute('href') || a.href)) ||
      (el.matches('a[href]') && sameSite(el.getAttribute('href')));
  }
  function floatingRoot(el) {
    // Tìm tổ tiên cao nhất đang "nổi" (fixed/sticky, hoặc absolute có z-index cao)
    let found = null;
    for (let n = el; n && n.nodeType === 1 && !SAFE_TAGS.test(n.tagName); n = n.parentElement) {
      const cs = getComputedStyle(n);
      const z = parseInt(cs.zIndex, 10) || 0;
      if (cs.position === 'fixed' || cs.position === 'sticky' || (cs.position === 'absolute' && z >= 50)) found = n;
    }
    return found;
  }
  // Popup lừa đảo giả làm ô xác minh / đăng nhập / "bấm Cho phép"
  const SCAM_TEXT = /(chứng minh (rằng )?bạn (là|không phải) (người|robot)|hãy chứng minh bạn|xác nhận (rằng )?bạn là người|bạn là người thật|prove (that )?you('| a)re (a )?human|confirm (that )?you('| a)re (not a robot|human)|click ["“]?(ok|allow)["”]? to (continue|confirm)|xác minh (rằng )?bạn là người|tôi là con người|tôi không phải (là )?(người máy|robot)|bạn có phải là robot|i'?m not a robot|verify (that )?you are (a )?human|are you a robot|press allow|click allow|nhấn (nút )?["“]?cho phép|bấm (nút )?["“]?cho phép|để xác nhận bạn không phải)/i;
  // Đọc cả chữ giấu trong shadow DOM và iframe cùng nguồn
  function deepText(el, depth) {
    depth = depth || 0;
    let t = el.innerText || el.textContent || '';
    if (depth > 3) return t;
    const nodes = [el].concat([...(el.querySelectorAll ? el.querySelectorAll('*') : [])].slice(0, 800));
    for (const n of nodes) {
      if (n.shadowRoot) t += ' ' + deepText(n.shadowRoot, depth + 1);
      if (n.tagName === 'IFRAME') {
        try { const d = n.contentDocument; if (d && d.body) t += ' ' + deepText(d.body, depth + 1); } catch (e) {}
      }
    }
    return t;
  }
  function deepQuery(el, sel) {
    if (el.matches && el.matches(sel)) return true;
    if (el.querySelector && el.querySelector(sel)) return true;
    if (el.shadowRoot && el.shadowRoot.querySelector(sel)) return true;
    return [...(el.querySelectorAll ? el.querySelectorAll('*') : [])].slice(0, 800)
      .some((n) => n.shadowRoot && n.shadowRoot.querySelector(sel));
  }
  // Có nút đóng (✕, ×, "close", "đóng") – tìm cả trong shadow DOM
  const CLOSE_GLYPH = /^[×✕✖✗xX╳⨯🗙]$/;
  function hasCloseMark(el) {
    const roots = [el];
    if (el.shadowRoot) roots.push(el.shadowRoot);
    [...el.querySelectorAll('*')].slice(0, 400).forEach((n) => n.shadowRoot && roots.push(n.shadowRoot));
    for (const r of roots) {
      const nodes = r === el ? [el].concat([...el.querySelectorAll('*')]) : [...r.querySelectorAll('*')];
      for (const n of nodes.slice(0, 400)) {
        const t = (n.childElementCount === 0 ? (n.textContent || '').trim() : '');
        if (t && CLOSE_GLYPH.test(t)) return true;
        // dấu ✕ vẽ bằng CSS (::before / ::after)
        if (n.childElementCount === 0 && !t && n.nodeType === 1) {
          try {
            for (const ps of ['::before', '::after']) {
              const c = getComputedStyle(n, ps).content;
              if (c && c !== 'none' && c !== 'normal' && /[×✕✖✗╳⨯]|"x"|"X"/.test(c)) return true;
            }
          } catch (e) {}
        }
        const lab = (n.getAttribute && ((n.getAttribute('aria-label') || '') + ' ' + (n.getAttribute('title') || '') + ' ' + (typeof n.className === 'string' ? n.className : '') + ' ' + (n.id || ''))) || '';
        if (/(^|[\s_-])(close|dismiss|đóng|btn-x)([\s_-]|$)/i.test(lab)) return true;
      }
    }
    return false;
  }
  // Nút "OK" kiểu hộp thoại giả: ĐƯỢC RỒI / Đồng ý / OK / Cho phép / Tiếp tục...
  const OK_BTN = /^(được rồi|đồng ý|ok|okay|allow|cho phép|tiếp tục|continue|xác nhận|nhận ngay|nhận quà|claim|accept|got it|yes)[!.]?$/i;
  function hasOkButton(el) {
    const roots = [el];
    if (el.shadowRoot) roots.push(el.shadowRoot);
    [...el.querySelectorAll('*')].slice(0, 400).forEach((n) => n.shadowRoot && roots.push(n.shadowRoot));
    for (const r of roots) {
      const nodes = r === el ? [...el.querySelectorAll('*')] : [...r.querySelectorAll('*')];
      for (const n of nodes.slice(0, 400)) {
        if (!/^(BUTTON|A|DIV|SPAN|INPUT)$/.test(n.tagName)) continue;
        const t = (n.tagName === 'INPUT' ? n.value : n.textContent || '').trim().replace(/\s+/g, ' ');
        if (t.length > 0 && t.length <= 16 && OK_BTN.test(t)) return true;
      }
    }
    return false;
  }
  function isScamPopup(el) {
    return SCAM_TEXT.test(deepText(el).slice(0, 6000));
  }
  function looksLikeAd(el) {
    if (el.id === '__chanpopup_toast') return false;
    if (isScamPopup(el)) return true;
    // Giữ lại thanh menu, nút chuyển chương, ô tìm kiếm... của web
    if (el.matches('a[href]') && sameSite(el.getAttribute('href'))) return false;
    if ([...el.querySelectorAll('a[href]')].some((a) => sameSite(a.getAttribute('href') || a.href))) return false;
    // Video nổi (quảng cáo video, kể cả toàn màn hình) – web truyện không có video nổi
    if (deepQuery(el, 'video')) return true;
    // Khung nổi chứa iframe của web khác (quảng cáo nhúng)
    {
      const fr = [...el.querySelectorAll('iframe')];
      if (fr.some((f) => isCrossSite(f.src || '') || !f.getAttribute('src'))) return true;
    }
    // Hộp thoại giả (cùng khuôn: icon + chữ + nút ĐƯỢC RỒI + ✕), đổi nội dung bao nhiêu cũng bắt
    {
      const rr = el.getBoundingClientRect();
      const va = window.innerWidth * window.innerHeight;
      if (rr.width * rr.height < va * 0.5 && hasOkButton(el) &&
          (hasCloseMark(el) || deepQuery(el, 'img,svg,picture,canvas'))) return true;
    }
    if (el.querySelector('input,select,textarea')) return false;
    // Quảng cáo xen ngang toàn màn hình có nút ✕ (không có link/ô nhập của web)
    {
      const rr = el.getBoundingClientRect();
      const va = window.innerWidth * window.innerHeight;
      if (rr.width * rr.height >= va * 0.5 && hasCloseMark(el)) return true;
    }
    // Banner kiểu "thông báo" (in-page push): khung nổi nhỏ + có nút ✕ + không có link của web
    {
      const rr = el.getBoundingClientRect();
      const va = window.innerWidth * window.innerHeight;
      if (rr.width * rr.height < va * 0.2 && rr.width > 30 && rr.height > 20 && hasCloseMark(el)) return true;
    }
    const text = (el.innerText || '').replace(/[\s×✕xX]/g, '');
    if (text.length > 25) return false;
    const imgs = el.querySelectorAll('img').length;
    if (imgs > 3) return false; // khung chứa ảnh truyện
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    const vArea = window.innerWidth * window.innerHeight;
    // Khung iframe / shadow DOM nổi (quảng cáo hay giấu nội dung trong đó)
    if (el.tagName === 'IFRAME' || el.tagName === 'EMBED' || el.tagName === 'OBJECT') return r.width * r.height < vArea * 0.95 || isCrossSite(el.src || el.data || '');
    if (el.shadowRoot && deepQuery(el, 'img,svg,canvas,video,iframe,input,button')) return true;
    // Shadow DOM "đóng" (không đọc được): khung nổi trông rỗng nhưng vẫn chiếm chỗ trên màn hình
    if (!el.shadowRoot && el.childElementCount === 0 && !(el.textContent || '').trim() &&
        r.width * r.height > vArea * 0.05 && r.width * r.height < vArea * 0.95 &&
        !/url\(/.test(getComputedStyle(el).backgroundImage)) return true;
    const hasVisual =
      imgs > 0 || deepQuery(el, 'img,svg,canvas,video,iframe,picture,embed,object') ||
      /url\(/.test(getComputedStyle(el).backgroundImage) ||
      [...el.querySelectorAll('*')].some((c) => /url\(/.test(getComputedStyle(c).backgroundImage));
    // Lớp phủ trong suốt to (bẫy chạm) hoặc hình nổi nhỏ/vừa
    if (!hasVisual) return r.width * r.height > vArea * 0.5 && text.length === 0;
    return r.width * r.height < vArea * 0.6;
  }
  let hiddenCount = 0;
  const chainCache = new WeakMap();
  const okCache = new WeakMap();
  // Danh sách khung nổi đã biết (thu thập khi phần tử được chèn / đổi style, và rà định kỳ)
  const floatSet = new Set();
  function isFloatingEl(n) {
    try {
      const cs = getComputedStyle(n);
      const z = parseInt(cs.zIndex, 10) || 0;
      return cs.position === 'fixed' || cs.position === 'sticky' || (cs.position === 'absolute' && z >= 50);
    } catch (e) { return false; }
  }
  function collectFloating(n) {
    if (!n || n.nodeType !== 1) return;
    if (isFloatingEl(n)) floatSet.add(n);
    const kids = n.getElementsByTagName ? n.getElementsByTagName('*') : [];
    for (let i = 0; i < kids.length && i < 300; i++) if (isFloatingEl(kids[i])) floatSet.add(kids[i]);
  }
  let lastFullScan = 0;
  function fullScan() {
    if (!document.body) return;
    lastFullScan = Date.now();
    const all = document.body.getElementsByTagName('*');
    for (let i = 0; i < all.length; i++) {
      const n = all[i];
      if (n.tagName === 'IMG' || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'BR') continue;
      if (isFloatingEl(n)) floatSet.add(n);
    }
  }
  function evalTop(top, ctx) {
    if (!top || ctx.seen.has(top)) return;
    ctx.seen.add(top);
    let chain;
    const cc = chainCache.get(top);
    if (cc && ctx.now - cc.t < 3000) chain = cc.v;
    else { chain = floatingChain(top); chainCache.set(top, { v: chain, t: ctx.now }); }
    const root = chain[chain.length - 1];
    if (!root || ctx.roots.has(chain[0]) || root.style.getPropertyValue('display') === 'none') return;
    ctx.roots.add(chain[0]);
    const rr = root.getBoundingClientRect();
    if (rr.width < 1 || rr.height < 1) return; // đang ẩn sẵn
    // Khung ngoài là giao diện của web (có ô nhập / link nội bộ: tìm kiếm, đăng nhập, menu) → không xét bên trong
    const siteUI = hasSiteLinks(root) || !!root.querySelector('input:not([type=checkbox]),select,textarea');
    const va = window.innerWidth * window.innerHeight;
    const inner = siteUI ? [] : chain.slice(0, -1).filter((c) => {
      const rc = c.getBoundingClientRect();
      return rc.width * rc.height >= va * 0.03; // bỏ qua nút nhỏ (micro, hiện mật khẩu...)
    });
    // Khung đã xét là "không phải quảng cáo" → nhớ 4 giây cho nhẹ máy
    const ok = okCache.get(root);
    if (ok && ctx.now - ok < 4000) return;
    const bad = looksLikeAd(root) || inner.some((c) => looksLikeAd(c));
    if (!bad) { okCache.set(root, ctx.now); return; }
    root.style.setProperty('display', 'none', 'important');
    hiddenCount++;
    if (hiddenCount <= 3) toast('Đã ẩn quảng cáo nổi');
  }
  function hideFloaters() {
    if (!document.body) return;
    // Popup lừa đảo nằm trong iframe quảng cáo → ẩn cả khung
    if (window !== window.top && isScamPopup(document.body)) {
      document.documentElement.style.setProperty('display', 'none', 'important');
      return;
    }
    const ctx = { seen: new Set(), roots: new Set(), now: Date.now() };
    // 1) Các khung nổi đã biết (bắt được cả banner rất mỏng)
    if (ctx.now - lastFullScan > 5000) fullScan();
    for (const el of floatSet) {
      if (!el.isConnected) { floatSet.delete(el); continue; }
      evalTop(el, ctx);
    }
    // 2) Lưới dò thưa làm dự phòng
    const W = window.innerWidth, H = window.innerHeight;
    for (let ix = 0; ix <= 6; ix++) {
      for (let iy = 0; iy <= 10; iy++) {
        const x = Math.min(W - 2, Math.max(2, (W * ix) / 6));
        const y = Math.min(H - 2, Math.max(2, (H * iy) / 10));
        evalTop(document.elementFromPoint(x, y), ctx);
      }
    }
  }
  let floatTimer = null;
  function scheduleFloaters() {
    if (floatTimer) return;
    floatTimer = setTimeout(() => { floatTimer = null; try { hideFloaters(); } catch (e) {} }, 250);
  }
  window.addEventListener('scroll', scheduleFloaters, { passive: true });
  window.addEventListener('resize', scheduleFloaters);
  setInterval(scheduleFloaters, 1200);

  let pending = false;
  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => collectFloating(n));
      else if (m.type === 'attributes' && (m.attributeName === 'style' || m.attributeName === 'class') && isFloatingEl(m.target)) floatSet.add(m.target);
    }
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      sweep(document);
      scheduleFloaters();
    });
  });
  function start() {
    sweep(document);
    mo.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href', 'src', 'style', 'class'],
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  // Dòng xanh chỉ hiện khi bật chế độ kiểm tra: thêm #chanqc vào cuối địa chỉ trang
  if (window.top === window && /chanqc/i.test(location.hash)) {
    const nav = window.navigation && typeof window.navigation.addEventListener === 'function' ? '✓' : '✗';
    showBadge('🛡️ Chặn QC v' + VERSION + ' đang bật · chặn chuyển trang ' + nav + ' · chạy ' + (EARLY ? 'sớm' : 'muộn'), 'rgba(20,120,60,.92)');
  }
  } catch (err) {
    showBadge('🛡️ Lỗi script v' + VERSION + ': ' + (err && err.message ? err.message : err), '#b00020');
  }
})();
