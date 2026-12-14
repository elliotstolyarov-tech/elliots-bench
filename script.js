const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");

if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

const contactForm = document.querySelector(".contact-form");

if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    if (contactForm.dataset.netlify === "true") {
      return;
    }

    event.preventDefault();
    const note = contactForm.querySelector(".form-note");
    note.textContent = "Thanks. In the next version, this form can connect to email or a database.";
  });
}

const filterButtons = document.querySelectorAll(".filter-button");
const briefCards = document.querySelectorAll(".brief-card");
const emptyState = document.querySelector(".empty-state");

if (filterButtons.length && briefCards.length) {
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      let visibleCount = 0;

      filterButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");

      briefCards.forEach((card) => {
        const topics = card.dataset.topics.split(" ");
        const shouldShow = filter === "all" || topics.includes(filter);
        card.classList.toggle("is-hidden", !shouldShow);
        if (shouldShow) visibleCount += 1;
      });

      if (emptyState) {
        emptyState.hidden = visibleCount > 0;
      }
    });
  });
}


// Hover citations: any .source-note shows source name, date, and link on
// hover, keyboard focus, or tap. Clicking the claim opens the source.
(function () {
  var tip = document.createElement("div");
  tip.className = "source-tooltip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  document.body.appendChild(tip);
  var current = null, hideTimer = null;
  function show(el) {
    current = el;
    clearTimeout(hideTimer);
    var name = el.dataset.source || "Source";
    var date = el.dataset.date || "";
    var url = el.dataset.url || "";
    tip.innerHTML = "<strong>" + name + "</strong>" + (date ? " · " + date : "") +
      (url ? '<br><a href="' + url + '" target="_blank" rel="noopener">Open source ↗</a>' : "");
    var r = el.getBoundingClientRect();
    tip.hidden = false;
    var top = window.scrollY + r.bottom + 8;
    var left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - 300));
    tip.style.top = top + "px";
    tip.style.left = left + "px";
  }
  function hide() { hideTimer = setTimeout(function () { tip.hidden = true; current = null; }, 250); }
  document.addEventListener("mouseover", function (e) {
    var el = e.target.closest && e.target.closest(".source-note");
    if (el) show(el);
  });
  document.addEventListener("mouseout", function (e) {
    if (e.target.closest && e.target.closest(".source-note")) hide();
  });
  document.addEventListener("focusin", function (e) {
    var el = e.target.closest && e.target.closest(".source-note");
    if (el) show(el);
  });
  document.addEventListener("focusout", function (e) {
    if (e.target.closest && e.target.closest(".source-note")) hide();
  });
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest(".source-note");
    if (el) show(el);
  });
  tip.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
  tip.addEventListener("mouseleave", hide);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") tip.hidden = true; });
})();

// Privacy-friendly analytics (GoatCounter) — only loads once Elliot pastes
// his site code into site-config.js. No cookies, no personal data.
(function () {
  var cfg = window.ELLIOTS_BENCH_CONFIG || {};
  if (!cfg.goatcounterCode) return;
  var sc = document.createElement("script");
  sc.async = true;
  sc.src = "//gc.zgo.at/count.js";
  sc.dataset.goatcounter = "https://" + cfg.goatcounterCode + ".goatcounter.com/count";
  document.body.appendChild(sc);
})();
