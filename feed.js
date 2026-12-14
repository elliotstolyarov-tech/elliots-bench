// Elliot's Bench live feed: renders data/feed.json, polls hourly + on refocus.
(function () {
  var mount = document.getElementById("news-feed");
  if (!mount) return;
  var updatedEl = document.getElementById("feed-updated");
  var statusEl = document.getElementById("feed-status");
  var filter = "all";
  var lastSignature = "";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  function chatPreview(item) {
    if (!item.chat || !item.chat.length) return "";
    var rows = item.chat.slice(0, 2).map(function (m) {
      var side = m.who === "rick" ? "rick" : "sue";
      var label = side === "rick" ? "🔴 Red Rick" : "🔵 Blue Sue";
      return '<div class="chat-row ' + side + '"><span class="chat-avatar" aria-hidden="true">' +
        (side === "rick" ? "RR" : "BS") + '</span><div class="chat-bubble"><p class="chat-name">' +
        label + '</p><p>' + esc(m.text) + "</p></div></div>";
    }).join("");
    return '<div class="text-chain feed-chat" aria-label="Red Rick and Blue Sue preview">' + rows +
      '<p class="chat-more">Full text chain in the story →</p></div>';
  }

  function sourceHtml(item) {
    var cites = item.citations || [];
    if (cites.length) {
      return cites.map(function (c) {
        return '<span class="source-note feed-source" tabindex="0" role="note" data-source="' + esc(c.source) +
          '" data-date="' + esc(c.date || "") + '" data-url="' + esc(c.url || "") +
          '" aria-label="Source: ' + esc(c.source) + (c.date ? ", " + esc(c.date) : "") + '">' +
          esc(c.claim || c.source) + '<sup class="source-marker" aria-hidden="true">[source]</sup></span>';
      }).join(" ");
    }
    if (item.source) {
      var url = item.source_url || item.url || "";
      return '<span class="source-note feed-source" tabindex="0" role="note" data-source="' + esc(item.source) +
        '" data-date="' + esc(fmtTime(item.published_at)) + '" data-url="' + esc(url) +
        '" aria-label="Source: ' + esc(item.source) + '">Source: ' + esc(item.source) +
        '<sup class="source-marker" aria-hidden="true">[source]</sup></span>';
    }
    return "";
  }
  function card(item, featured) {
    var developing = item.status === "developing" || item.type === "developing";
    var href = item.url || "#";
    var external = /^https?:/.test(href);
    var tags = (item.tags || []).map(function (t) { return '<span class="tag-chip">' + esc(t) + "</span>"; }).join("");
    return '<article class="feed-card' + (featured ? " feed-card-featured" : "") + '" data-category="' + esc(item.category || "") + '">' +
      '<div class="feed-card-meta"><span class="story-tag">' + esc(item.category || "Law") + "</span>" +
      (developing ? '<span class="status-pill developing">Developing · headline only</span>' :
        '<span class="status-pill">' + (item.type === "brief" ? "Bench Brief" : "Curated") + "</span>") +
      '<time datetime="' + esc(item.published_at || "") + '">' + esc(fmtTime(item.published_at)) + "</time></div>" +
      '<h3><a href="' + esc(href) + '"' + (external ? ' target="_blank" rel="noopener"' : "") + ">" + esc(item.title) + "</a></h3>" +
      (item.dek ? "<p>" + esc(item.dek) + "</p>" : "") +
      (item.turn ? '<p class="feed-turn"><strong>The turn:</strong> ' + esc(item.turn) + "</p>" : "") +
      chatPreview(item) +
      '<div class="feed-card-foot">' + tags +
      sourceHtml(item) +
      "</div></article>";
  }
  function render(data) {
    var items = (data.items || []).slice().sort(function (a, b) {
      return new Date(b.published_at) - new Date(a.published_at);
    });
    var visible = items.filter(function (i) {
      return filter === "all" || i.category === filter || i.type === filter || i.status === filter;
    });
    mount.innerHTML = visible.length
      ? visible.map(function (item, idx) { return card(item, idx === 0 && filter === "all"); }).join("")
      : '<p class="empty-state">No stories in this slice yet — check back after the next hourly refresh.</p>';
    if (updatedEl && data.last_updated) {
      updatedEl.textContent = "Last updated " + fmtTime(data.last_updated) + " · auto-refreshes hourly";
      updatedEl.setAttribute("datetime", data.last_updated);
    }
    if (statusEl) statusEl.textContent = visible.length + " stories in this week's feed";
    document.dispatchEvent(new CustomEvent("bench:feed-rendered"));
  }
  function load() {
    return fetch("data/feed.json?ts=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        var sig = JSON.stringify([data.last_updated, (data.items || []).length]);
        if (sig !== lastSignature) { lastSignature = sig; render(data); }
        return data;
      })
      .catch(function () {
        if (statusEl) statusEl.textContent = "Live feed couldn't load — showing this week's curated edition below.";
      });
  }
  document.querySelectorAll("[data-feed-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      filter = btn.dataset.feedFilter;
      document.querySelectorAll("[data-feed-filter]").forEach(function (b) {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      lastSignature = ""; load();
    });
  });
  load();
  setInterval(load, 60 * 60 * 1000); // hourly poll, no full-page refresh
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
  window.addEventListener("focus", load);
})();
