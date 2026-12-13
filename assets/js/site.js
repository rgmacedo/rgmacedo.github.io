// Progressive enhancement for the redesigned site.
(function () {
  "use strict";

  // ---- theme toggle -------------------------------------------------------
  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  // ---- shields.io badges -> text chips -----------------------------------
  function labelFor(a, src) {
    var href = (a.getAttribute("href") || "").toLowerCase();
    var s = decodeURIComponent(src).toLowerCase();
    if (s.indexOf("/badge/doi-") !== -1 && href.indexOf("doi.org") === -1) return { text: "DOI", kind: "doi" };
    if (href.indexOf("doi.org") !== -1) {
      return { text: "DOI " + href.replace(/^https?:\/\/(dx\.)?doi\.org\//, ""), kind: "doi" };
    }
    if (href.indexOf("hdl.handle.net") !== -1) return { text: "Handle", kind: "doi" };
    if (s.indexOf("-pdf-") !== -1 || s.indexOf("acrobat") !== -1) return { text: "PDF", kind: "pdf" };
    if (s.indexOf("slides") !== -1) return { text: "Slides", kind: "slides" };
    if (s.indexOf("poster") !== -1) return { text: "Poster", kind: "poster" };
    if (s.indexOf("presentation") !== -1 || href.indexOf("youtu") !== -1) return { text: "Video", kind: "video" };
    if (s.indexOf("arxiv") !== -1 || href.indexOf("arxiv") !== -1) return { text: "arXiv", kind: "arxiv" };
    if (s.indexOf("logo=dblp") !== -1 || href.indexOf("dblp") !== -1) return { text: "DBLP", kind: "dblp" };
    if (s.indexOf("logo=github") !== -1 || href.indexOf("github.com") !== -1) return { text: "Code", kind: "code" };
    try { return { text: new URL(a.href).hostname.replace(/^www\./, ""), kind: "link" }; }
    catch (e) { return { text: "Link", kind: "link" }; }
  }

  var imgs = document.querySelectorAll('.prose a > img[src*="shields.io"]');
  Array.prototype.forEach.call(imgs, function (img) {
    var a = img.parentNode;
    var l = labelFor(a, img.getAttribute("src"));
    a.textContent = l.text;
    a.className = "chip chip--" + l.kind;
  });

  // group consecutive chips into a single row
  Array.prototype.forEach.call(document.querySelectorAll(".prose p"), function (p) {
    var chips = p.querySelectorAll(":scope > a.chip");
    if (!chips.length) return;
    var row = document.createElement("span");
    row.className = "chips";
    chips[0].parentNode.insertBefore(row, chips[0]);
    Array.prototype.forEach.call(chips, function (c) { row.appendChild(c); });
    // drop trailing <br>s / whitespace left before the row
    var prev = row.previousSibling;
    while (prev && (prev.nodeName === "BR" || (prev.nodeType === 3 && !prev.textContent.trim()))) {
      var p2 = prev.previousSibling; prev.parentNode.removeChild(prev); prev = p2;
    }
  });

  // a paragraph of "**Mon YYYY** text<br>**Mon YYYY** text..." becomes a timeline list
  var DATE = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{4}$/;
  Array.prototype.forEach.call(document.querySelectorAll(".prose > p"), function (p) {
    var first = p.firstElementChild;
    if (!first || first.nodeName !== "STRONG" || !DATE.test(first.textContent.trim())) return;
    // split children at <br> into lines
    var lines = [[]];
    Array.prototype.slice.call(p.childNodes).forEach(function (n) {
      if (n.nodeName === "BR") lines.push([]); else lines[lines.length - 1].push(n);
    });
    var ul = document.createElement("ul");
    ul.className = "timeline";
    var tail = document.createElement("p");
    lines.forEach(function (nodes) {
      var lead = nodes.filter(function (n) { return n.nodeType === 1 || n.textContent.trim(); })[0];
      if (lead && lead.nodeName === "STRONG" && DATE.test(lead.textContent.trim())) {
        var li = document.createElement("li");
        var t = document.createElement("time");
        t.textContent = lead.textContent.trim();
        var body = document.createElement("span");
        nodes.forEach(function (n) { if (n !== lead) body.appendChild(n); });
        li.appendChild(t); li.appendChild(body); ul.appendChild(li);
      } else {
        nodes.forEach(function (n) { tail.appendChild(n); });
      }
    });
    p.parentNode.insertBefore(ul, p);
    if (tail.textContent.trim()) p.parentNode.replaceChild(tail, p); else p.parentNode.removeChild(p);
  });

  // paragraphs that open with a bold title are entries (pubs, projects, theses)
  Array.prototype.forEach.call(document.querySelectorAll(".prose > p"), function (p) {
    var first = p.firstChild;
    while (first && first.nodeType === 3 && !first.textContent.trim()) first = first.nextSibling;
    if (first && first.nodeName === "STRONG" && p.querySelector("br")) p.classList.add("entry");
  });

  // ---- home: photo as tall as the text beside it ---------------------------
  var heroPhoto = document.querySelector(".hero__photo");
  var heroText = heroPhoto && heroPhoto.nextElementSibling;
  if (heroText && window.ResizeObserver) {
    var fitPhoto = function () {
      var side = window.matchMedia("(max-width: 960px)").matches;   // stacked layout: keep CSS size
      heroPhoto.style.setProperty("--hero-h", side ? "" : Math.round(heroText.getBoundingClientRect().height) + "px");
    };
    new ResizeObserver(fitPhoto).observe(heroText);
    fitPhoto();
  }

  // ---- BibTeX toggles on publication entries ------------------------------
  function closeBib(entry) {
    var btn = entry.querySelector(".chip--bib");
    if (!btn) return;
    btn.setAttribute("aria-expanded", "false");
    var pre = document.getElementById(btn.getAttribute("aria-controls"));
    if (pre) pre.hidden = true;
  }
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest && ev.target.closest(".chip--bib");
    if (!btn) return;
    var pre = document.getElementById(btn.getAttribute("aria-controls"));
    if (!pre) return;
    var open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    pre.hidden = !open;
    if (open) {
      // select the citation so it can be copied straight away
      var range = document.createRange();
      range.selectNodeContents(pre);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  });

  // ---- TL;DR / full toggle (service page) ---------------------------------
  var viewToggle = document.getElementById("view-toggle");
  var svc = document.querySelector(".svc");
  if (viewToggle && svc) {
    var setView = function (view, push) {
      svc.setAttribute("data-view", view);
      Array.prototype.forEach.call(viewToggle.querySelectorAll("button"), function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.view === view));
      });
      if (push) {
        var q = new URLSearchParams(location.search);
        if (view === "full") q.set("view", "full"); else q.delete("view");
        var qs = q.toString();
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
      }
    };
    viewToggle.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-view]");
      if (b) setView(b.dataset.view, true);
    });
    if (new URLSearchParams(location.search).get("view") === "full") setView("full", false);
    // a link to an entry that only the full view shows (e.g. /publications/#key) opens that view
    var target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target && target.closest(".svc-full")) { setView("full", false); target.scrollIntoView(); }
  }

  // ---- publications filter (year × type) ----------------------------------
  var filterEl = document.getElementById("pub-filter");
  if (filterEl) initPubFilter(filterEl);

  function initPubFilter(el) {
    var TYPES = [
      ["conference", "Conferences"], ["journal", "Journals"], ["workshop", "Workshops"],
      ["thesis", "Theses"], ["preprint", "Preprints"]
    ];
    function inferType(venue) {
      var v = venue.toLowerCase();
      if (/thesis/.test(v)) return "thesis";
      if (/arxiv|corr\b/.test(v)) return "preprint";
      if (/workshop|@/.test(v)) return "workshop";
      if (/transactions|journal|ieee access|surveys|proceedings of the vldb/.test(v)) return "journal";
      return "conference";
    }

    // collect entries with the year from the nearest preceding <h2>
    var pubs = [], year = null, heading = null;
    Array.prototype.forEach.call(document.querySelectorAll(".pubs-all > h2, .pubs-all > .pub"), function (n) {
      if (n.nodeName === "H2") { year = n.textContent.trim(); n._pubs = []; n._isYear = /^\d{4}$/.test(year); heading = n; return; }
      if (!year) return;
      var where = n.querySelector(".pub__where");
      var pub = { el: n, year: year, heading: heading,
                  type: n.getAttribute("data-type") || inferType(where ? where.textContent : "") };
      heading._pubs.push(pub);
      pubs.push(pub);
    });
    if (!pubs.length) return;

    var years = [];
    pubs.forEach(function (p) { if (years.indexOf(p.year) === -1) years.push(p.year); });
    var types = TYPES.filter(function (t) { return pubs.some(function (p) { return p.type === t[0]; }); });

    var params = new URLSearchParams(location.search);
    var state = { year: params.get("year") || "all", type: params.get("type") || "all" };
    if (state.year !== "all" && years.indexOf(state.year) === -1) state.year = "all";
    if (state.type !== "all" && !types.some(function (t) { return t[0] === state.type; })) state.type = "all";

    // one line: "Showing [All years ▾] [All types ▾]" (+ "· 5 of 27" when filtered)
    function select(key, label, allText, options) {
      var s = document.createElement("select");
      s.className = "filter__select";
      s.setAttribute("aria-label", label);
      [["all", allText]].concat(options).forEach(function (o) {
        var opt = document.createElement("option");
        opt.value = o[0];
        opt.textContent = o[1];
        s.appendChild(opt);
      });
      s.value = state[key];
      s.addEventListener("change", function () { state[key] = s.value; render(true); });
      return s;
    }
    var yearSel = select("year", "Filter by year", "All years", years.map(function (y) { return [y, y]; }));
    var typeSel = select("type", "Filter by type", "All types", types.map(function (t) { return [t[0], t[1]]; }));
    var status = document.createElement("span");
    status.className = "filter__status";
    status.setAttribute("aria-live", "polite");
    el.appendChild(document.createTextNode("Showing "));
    el.appendChild(yearSel);
    el.appendChild(document.createTextNode(" "));
    el.appendChild(typeSel);
    el.appendChild(status);
    var empty = document.createElement("p");
    empty.className = "filter__empty";
    empty.textContent = "No publications match these filters.";
    empty.hidden = true;
    el.parentNode.insertBefore(empty, el.nextSibling);
    el.hidden = false;

    function matches(p, s) {
      return (s.year === "all" || p.year === s.year) && (s.type === "all" || p.type === s.type);
    }
    function count(key, value) {
      var s = { year: state.year, type: state.type };
      s[key] = value;
      return pubs.filter(function (p) { return matches(p, s); }).length;
    }

    var measure = document.createElement("canvas").getContext("2d");
    function render(push) {
      var shown = 0;
      pubs.forEach(function (p) {
        var on = matches(p, state);
        p.el.hidden = !on;
        if (on) shown++;
        else closeBib(p.el);
      });
      Array.prototype.forEach.call(document.querySelectorAll(".pubs-all > h2"), function (h) {
        if (h._pubs && h._pubs.length) h.hidden = !h._pubs.some(function (p) { return !p.el.hidden; });
        // the first paper still shown under a year gets no divider above it
        if (h._pubs) {
          var lead = null;
          h._pubs.forEach(function (p) { if (!lead && !p.el.hidden) lead = p; p.el.classList.remove("is-lead"); });
          if (lead) lead.el.classList.add("is-lead");
        }
      });
      // the first visible year heading sits closer to the filter line
      var firstShown = true;
      Array.prototype.forEach.call(document.querySelectorAll(".pubs-all > h2"), function (h) {
        h.classList.toggle("is-first", firstShown && !h.hidden);
        if (!h.hidden) firstShown = false;
      });
      // grey out options that would show nothing given the other filter
      [[yearSel, "year"], [typeSel, "type"]].forEach(function (pair) {
        Array.prototype.forEach.call(pair[0].options, function (o) {
          o.disabled = o.value !== state[pair[1]] && count(pair[1], o.value) === 0;
        });
      });
      // size each dropdown to its selected text, so the line reads like a sentence
      // (measured on a canvas, which also works while the filter is hidden)
      [yearSel, typeSel].forEach(function (sel) {
        var cs = getComputedStyle(sel);
        measure.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
        var w = measure.measureText(sel.options[sel.selectedIndex].textContent).width;
        sel.style.width = Math.ceil(w) + 16 + "px";
      });
      // the summary line under the bar has the totals; here only say what a filter leaves
      status.textContent = shown === pubs.length ? "" : " \u00b7 " + shown + " of " + pubs.length;
      empty.hidden = shown !== 0;

      if (push) {
        var q = new URLSearchParams(location.search);   // keep other params (view=full)
        if (state.year !== "all") q.set("year", state.year); else q.delete("year");
        if (state.type !== "all") q.set("type", state.type); else q.delete("type");
        var qs = q.toString();
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
      }
    }
    render(false);
    // re-measure the dropdowns once web fonts have loaded
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { render(false); });
  }
})();
