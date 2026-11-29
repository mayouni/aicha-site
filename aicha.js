// aicha.js: the menu on a narrow screen, sections that rise as they are reached, the two recorded benches, the voice,
// and the pictures that enlarge.
// Nothing here asks anything of a machine: every answer shown was given by the program when the site was built.
(function () {
  var burger = document.querySelector(".burger"), menu = document.querySelector(".menu");
  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  var rising = document.querySelectorAll(".rise");
  if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rising.forEach(function (el) { seen.observe(el); });
  } else {
    rising.forEach(function (el) { el.classList.add("in"); });
  }

  // ---- the bench: a recorded question lights its facts in the file and in the graph
  var bench = document.querySelector(".bench"), store = document.getElementById("bench-data");
  if (bench && store) {
    var runs = JSON.parse(store.textContent);
    var chips = bench.querySelectorAll(".chip"), box = bench.querySelector(".answer"), graph = bench.querySelector(".graph");
    var rail = { hello: "hello", knowledge: "facts", partial: "facts", text: "texts", library: "library", named: "model", "not-mine": "owner", "no-fact": "refusal", outside: "refusal" };
    var esc = function (s) { return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); };
    var show = function (i) {
      var r = runs[i], refused = r.exit !== 0;
      chips.forEach(function (c, k) { c.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      var out = '<div class="who">' + esc(r.who) + " answers</div>" + '<div class="words">' + esc(r.words) + "</div>";
      if (r.why.length) {
        out += '<div class="why">' + r.why.map(function (w) { return esc(w.fact) + " <b>" + esc(w.where) + (w.source ? "; source: " + esc(w.source) : "") + "</b>"; }).join("<br>") + "</div>";
      } else if (r.passage && r.passage.where) {
        out += '<div class="why">quoted whole <b>' + esc(r.passage.where) + "</b></div>";
      }
      if (r.notRead.length) { out += '<div class="nr">not read: ' + esc(r.notRead.join(", ")) + "</div>"; }
      box.innerHTML = out;
      box.classList.toggle("no", refused);
      bench.querySelector(".exit").textContent = "step: " + r.step + " · exit: " + r.exit;
      bench.querySelectorAll(".rail span").forEach(function (s) {
        var on = s.dataset.step === rail[r.step];
        s.classList.toggle("on", on);
        s.classList.toggle("no", on && refused);
      });
      var lines = {}, names = {}, facts = {};
      r.why.forEach(function (w) {
        var m = /line (\d+)/.exec(w.where);
        if (m && w.where.indexOf(bench.dataset.file) === 0) { lines[m[1]] = true; }
        facts[w.fact] = true;
        var parts = w.fact.split(" | ");
        names[parts[0]] = true; names[parts[2]] = true;
      });
      bench.querySelectorAll(".file .l").forEach(function (l) { l.classList.toggle("on", !!lines[l.dataset.n]); });
      graph.classList.toggle("lit", r.why.length > 0);
      graph.classList.toggle("refused", refused && !r.why.length);
      graph.querySelectorAll(".e").forEach(function (e) { e.classList.toggle("on", !!facts[e.dataset.fact]); });
      graph.querySelectorAll(".nd").forEach(function (n) { n.classList.toggle("on", !!names[n.dataset.name]); });
      var first = bench.querySelector(".file .l.on");
      if (first && first.parentNode.scrollHeight > first.parentNode.clientHeight) { first.parentNode.scrollTop = first.offsetTop - 60; }
    };
    chips.forEach(function (c, k) { c.addEventListener("click", function () { show(k); }); });
    show(0);
  }

  // ---- the voice: a reader presses and hears what the person says, then what the agent answers aloud
  var sounds = document.querySelectorAll(".voice audio"), buttons = document.querySelectorAll(".voice .play");
  var hush = function () {
    sounds.forEach(function (a) { a.pause(); a.currentTime = 0; a.onended = null; });
    buttons.forEach(function (p) { p.classList.remove("on"); });
  };
  document.querySelectorAll(".voice").forEach(function (v) {
    var clips = v.querySelectorAll("audio"), plays = v.querySelectorAll(".play"), both = v.querySelector(".both");
    var play = function (i, then) {
      hush();
      plays[i].classList.add("on");
      clips[i].onended = function () { plays[i].classList.remove("on"); if (then) { then(); } };
      clips[i].play();
    };
    plays.forEach(function (p, i) {
      p.addEventListener("click", function () { if (p.classList.contains("on")) { hush(); } else { play(i); } });
    });
    if (both) { both.addEventListener("click", function () { play(0, function () { setTimeout(function () { play(1); }, 350); }); }); }
  });

  // ---- the yes: two recorded endings of one conversation
  document.querySelectorAll(".yes").forEach(function (y) {
    var buttons = y.querySelectorAll(".pick button");
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        buttons.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        y.querySelectorAll("[data-ending]").forEach(function (e) { e.hidden = e.dataset.ending !== b.dataset.pick; });
      });
    });
  });

  // ---- balance: a block of text that wraps ends on a line at least a third as long as its widest (the Zayn design system's
  // rule B, check K11, applied as that site applies it). The text is laid out at its full width, then narrowed only as far as
  // its last line needs; a block that no narrowing mends is balanced instead. Titles and table cells are balanced in the stylesheet.
  var lineWidths = function (p) {
    var r = document.createRange();
    r.selectNodeContents(p);
    var rects = [].slice.call(r.getClientRects()).filter(function (b) { return b.width > 0; }).sort(function (a, b) { return a.top - b.top; });
    var lines = [];
    rects.forEach(function (b) {
      var mid = (b.top + b.bottom) / 2, last = lines[lines.length - 1];
      if (last && mid > last.top && mid < last.bottom) {
        last.left = Math.min(last.left, b.left); last.right = Math.max(last.right, b.right); last.bottom = Math.max(last.bottom, b.bottom);
      } else {
        lines.push({ top: b.top, bottom: b.bottom, left: b.left, right: b.right });
      }
    });
    return lines.map(function (l) { return l.right - l.left; });
  };
  var shortLast = function (w) { return w.length > 1 && w[w.length - 1] < Math.max.apply(null, w) / 3; };
  var mend = function () {
    document.querySelectorAll("main p, main li, main figcaption, .sub, footer p").forEach(function (p) {
      if (p.closest("pre, table, nav, dialog, .term, .shot, .yes, .file, .bench, .voice")) { return; }
      p.style.maxWidth = ""; p.style.textWrap = "";
      if (!shortLast(lineWidths(p))) { return; }
      var full = Math.floor(p.getBoundingClientRect().width), best = 0, step = Math.max(4, Math.round(full * 0.02));
      for (var w = full - step; w >= full * 0.7 && !best; w -= step) {
        p.style.maxWidth = w + "px";
        if (!shortLast(lineWidths(p))) { best = w; }
      }
      if (best) { p.style.maxWidth = best + "px"; } else { p.style.maxWidth = ""; p.style.textWrap = "balance"; }
    });
  };
  var mending = 0;
  var mendSoon = function () { clearTimeout(mending); mending = setTimeout(mend, 120); };
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(mend); } else { window.addEventListener("load", mend); }
  window.addEventListener("resize", mendSoon);

  // ---- a picture, enlarged: a press shows it as large as the screen allows, with its caption; a press, or Escape, closes it.
  // With no script the link opens the picture itself.
  var zooms = document.querySelectorAll("a.zoom");
  if (zooms.length && window.HTMLDialogElement) {
    var light = document.createElement("dialog");
    light.className = "lightbox";
    light.setAttribute("aria-label", "The picture, enlarged");
    light.innerHTML = '<img alt=""><p></p><button class="shut" type="button">Close</button>';
    document.body.appendChild(light);
    var big = light.querySelector("img"), words = light.querySelector("p");
    light.addEventListener("click", function () { light.close(); });
    zooms.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var small = a.querySelector("img"), figure = a.closest("figure"), caption = figure && figure.querySelector("figcaption");
        big.src = a.getAttribute("href");
        big.alt = small ? small.alt : "";
        words.textContent = caption ? caption.textContent : "";
        light.showModal();
      });
    });
  }
})();
