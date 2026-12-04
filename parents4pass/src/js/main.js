/* Parents4PASS page behavior: nav, tabs, copy buttons, share, analytics events. */
(function () {
  "use strict";

  var readJson = function (id) {
    var el = document.getElementById(id);
    try { return el ? JSON.parse(el.textContent) : {}; } catch (e) { return {}; }
  };
  var copyData = readJson("copy-data");
  var shareData = readJson("share-data");

  /* ---------- analytics ---------- */
  function track(name, params) {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, params || {});
    } else if (window.console && console.debug) {
      console.debug("[analytics]", name, params || {});
    }
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a, button");
    if (!a) return;
    if (a.dataset.track) track(a.dataset.track, { label: a.dataset.label || "" });
    var href = a.getAttribute("href") || "";
    if (/^https?:\/\/(www\.)?passk12\.org/i.test(href)) {
      track("outbound_click", { label: a.dataset.label || a.textContent.trim().slice(0, 60), link_url: href });
    }
  });

  /* ---------- toast ---------- */
  var toast = document.querySelector("[data-toast]");
  var toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("is-visible"); }, 2200);
  }

  /* ---------- clipboard ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (err) { reject(err); }
      document.body.removeChild(ta);
    });
  }

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    var labelEl = btn.querySelector("[data-copy-label]");
    var original = labelEl ? labelEl.textContent : "";
    btn.addEventListener("click", function () {
      var text = copyData[btn.dataset.copy];
      if (!text) return;
      copyText(text).then(function () {
        btn.classList.add("is-copied");
        if (labelEl) labelEl.textContent = "Copied!";
        showToast("Copied! Paste it anywhere.");
        track("copy_text", { label: btn.dataset.label || btn.dataset.copy });
        setTimeout(function () {
          btn.classList.remove("is-copied");
          if (labelEl) labelEl.textContent = original;
        }, 2200);
      }).catch(function () {
        showToast("Couldn't copy. Please select the text and copy it.");
      });
    });
  });

  /* ---------- share ---------- */
  document.querySelectorAll("[data-share]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      track("share_click", { method: navigator.share ? "web_share" : "copy_link" });
      if (navigator.share) {
        navigator.share({ title: shareData.title, text: shareData.text, url: shareData.url }).catch(function () {});
      } else {
        copyText(shareData.text + " " + shareData.url).then(function () {
          showToast("Link copied! Share it with #Parents4PASS");
        });
      }
    });
  });

  /* ---------- mobile nav ---------- */
  var toggle = document.querySelector("[data-nav-toggle]");
  var list = document.querySelector("[data-nav-list]");
  function setNav(open) {
    toggle.setAttribute("aria-expanded", String(open));
    list.classList.toggle("is-open", open);
  }
  if (toggle && list) {
    toggle.addEventListener("click", function () { setNav(toggle.getAttribute("aria-expanded") !== "true"); });
    list.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setNav(false); toggle.focus(); }
    });
  }

  /* ---------- header shadow + active section ---------- */
  var header = document.querySelector("[data-header]");
  var onScroll = function () { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if ("IntersectionObserver" in window) {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-list a[href^='#']:not(.btn)"));
    var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + entry.target.id;
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------- tabs (progressive: all emails show without JS) ---------- */
  document.querySelectorAll("[data-tabs]").forEach(function (wrap) {
    var tablist = wrap.querySelector("[data-tablist]");
    var tabs = Array.prototype.slice.call(wrap.querySelectorAll("[role='tab']"));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    if (!tablist || tabs.length < 2) return;
    tablist.hidden = false;
    wrap.classList.add("is-enhanced");

    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, k = e.key, next = null;
        if (k === "ArrowRight") next = (i + 1) % n;
        else if (k === "ArrowLeft") next = (i - 1 + n) % n;
        else if (k === "Home") next = 0;
        else if (k === "End") next = n - 1;
        if (next !== null) { e.preventDefault(); select(next, true); }
      });
    });

    // Toolkit cards and other links that point at a specific email open the right tab.
    function fromHash() {
      var idx = panels.findIndex(function (p) { return "#" + p.id === location.hash; });
      if (idx >= 0) select(idx);
    }
    window.addEventListener("hashchange", fromHash);
    select(0);
    fromHash();
  });
})();
