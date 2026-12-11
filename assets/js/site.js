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
})();
