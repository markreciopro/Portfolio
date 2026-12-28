// ── Portfolio: tab navigation, view-only report viewer & touch interactivity ──────────
(function () {
  "use strict";

  const REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  // ── Profile picture fade-in (waits for the image, replays when Summary is reopened) ──────────
  const profileFade = {
    img: null,
    loaded: false,
    play() {
      const img = this.img;
      if (!img || !this.loaded) return;
      img.classList.remove("is-visible");
      void img.offsetWidth;
      img.classList.add("is-visible");
    },
    init() {
      const img = document.querySelector(".profile");
      if (!img) return;
      this.img = img;
      const done = () => {
        if (this.loaded) return;
        this.loaded = true;
        this.play();
      };
      if (img.complete && img.naturalWidth > 0) done();
      else {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }
    }
  };

  // ── Tab navigation & deferred resume viewer ──────────
  ready(function () {
    const navLinks = document.querySelectorAll(".nav-link");
    const tabs     = document.querySelectorAll(".tab-content");

    const hydrateDeferredMedia = (container) => {
      if (!container) return;
      container.querySelectorAll("iframe[data-src]").forEach((frame) => {
        if (!frame.getAttribute("src")) {
          frame.setAttribute("src", frame.getAttribute("data-src"));
        }
      });
    };

    const activateTab = (target) => {
      navLinks.forEach((btn) => {
        const isMatch = btn.getAttribute("data-tab") === target;
        btn.classList.toggle("active", isMatch);
        btn.setAttribute("aria-selected", String(isMatch));
      });

      tabs.forEach((tab) => {
        const isMatch = tab.id === `tab-${target}`;
        tab.classList.toggle("active", isMatch);
        tab.style.display = isMatch ? "block" : "none";
        if (isMatch) hydrateDeferredMedia(tab);
      });
      if (target === "summary") profileFade.play();
    };

    profileFade.init();

    const initialBtn = document.querySelector(".nav-link.active");
    if (initialBtn) activateTab(initialBtn.getAttribute("data-tab"));

    navLinks.forEach((btn) => {
      btn.addEventListener("click", () => {
        activateTab(btn.getAttribute("data-tab"));
        window.scrollTo({ top: 0, behavior: REDUCE ? "auto" : "smooth" });
        const main = document.querySelector(".main");
        if (main) main.scrollTo({ top: 0, behavior: REDUCE ? "auto" : "smooth" });
      });
    });

    // Resume iframe fallback if Google Docs Viewer fails to load
    const resumeFrame = document.getElementById("resumeViewerFrame");
    const resumeLink  = document.getElementById("resumeOpenLink");
    if (resumeFrame) {
      resumeFrame.addEventListener("error", () => {
        const fallbackPdf = resumeFrame.getAttribute("data-fallback-pdf");
        if (fallbackPdf && resumeFrame.dataset.fallbackApplied !== "true") {
          resumeFrame.dataset.fallbackApplied = "true";
          resumeFrame.src = `https://docs.google.com/gview?url=${encodeURIComponent(fallbackPdf)}&embedded=true`;
          if (resumeLink) resumeLink.href = fallbackPdf;
        }
      });
    }
  });

  /* ---------- PROJECT REPORTS: in-page, view-only PDF rendering ---------- */
  ready(function () {
    var track = document.getElementById('projectTrack');
    if (!track) return;

    var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    var libPromise = null;
    var docCache = {};

    function loadLib() {
      if (libPromise) return libPromise;
      libPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = PDFJS + 'pdf.min.js';
        s.onload = function () {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
          resolve(window.pdfjsLib);
        };
        s.onerror = function () { libPromise = null; reject(new Error('viewer library failed')); };
        document.head.appendChild(s);
      });
      return libPromise;
    }

    function sourcesFor(card) {
      var list = [card.getAttribute('data-pdf'), card.getAttribute('data-pdf-fallback')];
      return list.filter(Boolean);
    }

    function getDoc(card) {
      var key = card.getAttribute('data-pdf');
      if (docCache[key]) return docCache[key];
      var urls = sourcesFor(card);
      docCache[key] = loadLib().then(function (lib) {
        function attempt(i) {
          return lib.getDocument({ url: urls[i] }).promise.catch(function (err) {
            if (i + 1 < urls.length) return attempt(i + 1);
            throw err;
          });
        }
        return attempt(0);
      });
      docCache[key].catch(function () { delete docCache[key]; });
      return docCache[key];
    }

    function renderPage(doc, num, canvas, cssWidth) {
      return doc.getPage(num).then(function (page) {
        var base = page.getViewport({ scale: 1 });
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var scale = cssWidth / base.width;
        var vp = page.getViewport({ scale: scale * dpr });
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        canvas.style.width = Math.floor(vp.width / dpr) + 'px';
        canvas.style.height = Math.floor(vp.height / dpr) + 'px';
        return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      });
    }

    function blockSave(el) {
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    }

    var cards = Array.prototype.slice.call(track.querySelectorAll('.proj-card[data-pdf]'));
    function renderPreview(card) {
      var box = card.querySelector('.deck-preview');
      var canvas = box && box.querySelector('canvas');
      var status = box && box.querySelector('.deck-status');
      if (!box || !canvas) return;
      blockSave(canvas);
      getDoc(card).then(function (doc) {
        return renderPage(doc, 1, canvas, Math.max(box.clientWidth - 2, 200));
      }).then(function () {
        box.classList.add('is-ready');
      }).catch(function (err) {
        console.error('Report preview error:', err);
        if (status) status.textContent = 'Preview unavailable right now. Select "View report" to try again.';
      });
    }

    if ('IntersectionObserver' in window) {
      var pio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { renderPreview(en.target); pio.unobserve(en.target); }
        });
      }, { rootMargin: '0px 400px' });
      cards.forEach(function (c) { pio.observe(c); });
    } else {
      cards.forEach(renderPreview);
    }

    var modal = document.getElementById('reportModal');
    var body = document.getElementById('reportModalBody');
    var pages = document.getElementById('reportPages');
    var msg = document.getElementById('reportModalMsg');
    var heading = document.getElementById('reportModalTitle');
    var counter = document.getElementById('reportModalPage');
    var closeBtn = document.getElementById('reportModalClose');
    var current = null, token = 0, lastTrigger = null, pageIO = null, total = 0;

    function pageWidth() { return Math.min(body.clientWidth - 24, 900); }

    function buildPages(doc, myToken) {
      pages.innerHTML = '';
      if (pageIO) pageIO.disconnect();
      total = doc.numPages;
      counter.textContent = 'Page 1 / ' + total;
      var width = pageWidth();
      doc.getPage(1).then(function (first) {
        if (myToken !== token) return;
        var base = first.getViewport({ scale: 1 });
        var ratio = base.height / base.width;
        pageIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            var wrap = en.target;
            pageIO.unobserve(wrap);
            var canvas = document.createElement('canvas');
            blockSave(canvas);
            renderPage(doc, Number(wrap.getAttribute('data-page')), canvas, width).then(function () {
              if (myToken !== token) return;
              wrap.style.height = '';
              wrap.appendChild(canvas);
            }).catch(function (err) { console.error('Page render error:', err); });
          });
        }, { root: body, rootMargin: '800px 0px' });
        for (var i = 1; i <= total; i++) {
          var wrap = document.createElement('div');
          wrap.className = 'report-page';
          wrap.setAttribute('data-page', i);
          wrap.style.width = width + 'px';
          wrap.style.height = Math.round(width * ratio) + 'px';
          pages.appendChild(wrap);
          pageIO.observe(wrap);
        }
      });
    }

    function updateCounter() {
      var wraps = pages.children;
      var top = body.getBoundingClientRect().top + body.clientHeight * 0.35;
      var n = 1;
      for (var i = 0; i < wraps.length; i++) {
        if (wraps[i].getBoundingClientRect().bottom > top) { n = i + 1; break; }
        n = i + 1;
      }
      if (total) counter.textContent = 'Page ' + n + ' / ' + total;
    }
    body.addEventListener('scroll', updateCounter, { passive: true });

    function openViewer(card, trigger) {
      lastTrigger = trigger;
      current = card;
      token++;
      var myToken = token;
      heading.textContent = card.getAttribute('data-title') || 'Report';
      counter.textContent = '';
      pages.innerHTML = '';
      msg.textContent = 'Loading report…';
      body.scrollTop = 0;
      modal.hidden = false;
      document.body.classList.add('modal-open');
      closeBtn.focus();
      getDoc(card).then(function (doc) {
        if (myToken !== token) return;
        msg.textContent = '';
        buildPages(doc, myToken);
      }).catch(function (err) {
        console.error('Report viewer error:', err);
        if (myToken === token) msg.textContent = 'This report could not be loaded right now. Please try again, or contact mark.recio@marec.site.';
      });
    }

    function closeViewer() {
      if (modal.hidden) return;
      modal.hidden = true;
      token++;
      current = null;
      total = 0;
      if (pageIO) pageIO.disconnect();
      pages.innerHTML = '';
      document.body.classList.remove('modal-open');
      if (lastTrigger) lastTrigger.focus();
    }

    track.querySelectorAll('[data-open-report]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var card = btn.closest('.proj-card');
        if (card) openViewer(card, btn);
      });
    });
    closeBtn.addEventListener('click', closeViewer);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeViewer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeViewer(); });

    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (current && !modal.hidden) {
          var card = current, myToken = ++token;
          getDoc(card).then(function (doc) { if (myToken === token) buildPages(doc, myToken); });
        }
      }, 250);
    }, { passive: true });

    var down = false, moved = false, startX = 0, startLeft = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = startLeft - dx;
    });
    function endDrag() {
      if (!down) return;
      down = false;
      if (moved) setTimeout(function () { track.classList.remove('is-dragging'); }, 0);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });

    track.addEventListener('keydown', function (e) {
      if (e.target !== track) return;
      var card = track.querySelector('.proj-card');
      var step = card ? card.getBoundingClientRect().width + 16 : track.clientWidth * 0.8;
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step, behavior: REDUCE ? 'auto' : 'smooth' }); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step, behavior: REDUCE ? 'auto' : 'smooth' }); }
    });
  });

  // ── Contract & Freelance Portal logo fallback ──────────
  ready(function () {
    const portalLogo = document.querySelector("#tab-contract-site .portal-brand-logo");
    if (!portalLogo) return;
    const fallbackSrc =
      "https://raw.githubusercontent.com/markreciopro/Portfolio/main/Gemini_Generated_Image_noss7snoss7snoss.jpg";

    portalLogo.addEventListener("error", () => {
      if (portalLogo.dataset.fallbackApplied === "true") return;
      portalLogo.dataset.fallbackApplied = "true";
      portalLogo.classList.add("is-fallback");
      portalLogo.src = fallbackSrc;
    });
  });
})();
