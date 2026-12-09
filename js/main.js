/* =========================================================
   Interações do portfólio. JavaScript puro, sem bibliotecas.
   Você não precisa editar este arquivo para mudar textos.
   ========================================================= */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Modo escuro ---------- */
  var root = document.documentElement;
  var themeMeta = $("meta[name='theme-color']");
  var holder = $(".topbar .wrap");
  if (holder) {
    var tb = document.createElement("button");
    tb.type = "button";
    tb.className = "theme-toggle";
    holder.appendChild(tb);
    var paint = function () {
      var dark = root.getAttribute("data-theme") === "dark";
      tb.textContent = dark ? "☀" : "☾";
      tb.setAttribute("aria-label", dark ? "Ativar modo claro" : "Ativar modo escuro");
      tb.title = tb.getAttribute("aria-label");
      if (themeMeta) themeMeta.setAttribute("content", dark ? "#141517" : "#f6f9f8");
    };
    tb.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("tema", next); } catch (e) {}
      paint();
    });
    paint();
  }

  /* ---------- Barra de progresso + voltar ao topo ---------- */
  var bar = document.createElement("div");
  bar.className = "progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.prepend(bar);

  var toTop = document.createElement("a");
  toTop.className = "to-top";
  toTop.href = "#";
  toTop.setAttribute("aria-label", "Voltar ao topo");
  toTop.textContent = "↑";
  toTop.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
  document.body.appendChild(toTop);

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight || 1;
      bar.style.transform = "scaleX(" + Math.min(1, h.scrollTop / max) + ")";
      toTop.classList.toggle("show", h.scrollTop > 700);
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Revelar ao rolar (com efeito cascata) ---------- */
  $$(".stagger").forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (el, i) {
      el.classList.add("reveal");
      el.style.setProperty("--i", i);
    });
  });
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      el.classList.add("in");
      revealIO.unobserve(el);
      /* depois de aparecer, libera o elemento para os efeitos de hover */
      setTimeout(function () { el.classList.remove("reveal", "in"); el.style.removeProperty("--i"); }, 1400);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach(function (el) { revealIO.observe(el); });

  /* ---------- Números que contam ao aparecer ---------- */
  function fmt(n, dec) { return n.toFixed(dec).replace(".", ","); }
  function count(el) {
    var from = parseFloat(el.dataset.from || "0");
    var to = parseFloat(el.dataset.to);
    var dec = parseInt(el.dataset.dec || "0", 10);
    if (reduce) { el.textContent = fmt(to, dec); return; }
    var dur = 1600, t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var ease = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * ease, dec);
      if (k < 1) requestAnimationFrame(step);
    }
    el.textContent = fmt(from, dec);
    requestAnimationFrame(step);
  }
  var countIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { count(e.target); countIO.unobserve(e.target); }
    });
  }, { threshold: 0.6 });
  $$("[data-to]").forEach(function (el) { countIO.observe(el); });

  /* ---------- Resultados: relógios voltam no tempo e anéis se ajustam ---------- */
  function fmtMin(m) {
    m = Math.round(m);
    if (m < 60) return m + "min";
    var h = Math.floor(m / 60), r = m % 60;
    if (!r) return h + "h";
    return h + "h" + (r < 10 ? "0" : "") + r;
  }
  /* relógios em loop: pausa no valor final e voltam a girar; param fora da tela */
  var statsVisible = false;
  function loopClock(v) {
    clearTimeout(v._loop);
    v._loop = setTimeout(function () {
      if (statsVisible) playViz(v); else v.classList.add("waiting");
    }, 2800);
  }
  function playViz(v) {
    if (v._busy) return;
    var isClock = v.classList.contains("clock");
    var from = parseFloat(isClock ? v.dataset.minFrom : v.dataset.ringFrom);
    var to = parseFloat(isClock ? v.dataset.minTo : v.dataset.ringTo);
    var delta = v.dataset.mode === "delta";
    var hour = v.querySelector(".c-hour"), min = v.querySelector(".c-min"), read = v.querySelector(".c-read");
    var arc = v.querySelector(".r-val");
    function draw(x) {
      if (isClock) {
        /* ponteiros giram ao contrário: o relógio volta no tempo */
        min.setAttribute("transform", "rotate(" + (x * 6) + " 50 50)");
        hour.setAttribute("transform", "rotate(" + (x * 0.5) + " 50 50)");
        read.textContent = delta ? (Math.round(from - x) ? "−" + fmtMin(from - x) : "0min") : fmtMin(x);
      } else {
        arc.setAttribute("stroke-dasharray", x.toFixed(2) + " 100");
      }
    }
    v.classList.remove("done");
    if (reduce) { draw(to); v.classList.add("done"); return; }
    v._busy = true;
    var dur = isClock ? 2400 : 1600, t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var ease = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      draw(from + (to - from) * ease);
      if (k < 1) requestAnimationFrame(step);
      else { v.classList.add("done"); v._busy = false; if (isClock) loopClock(v); }
    }
    draw(from);
    setTimeout(function () { requestAnimationFrame(step); }, 250);
  }
  $$(".viz").forEach(function (v) {
    var btn = v.closest(".stat");
    if (btn) btn.addEventListener("mouseenter", function () { playViz(v); });
  });
  var drawIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        if (!e.target.classList.contains("drawn")) { e.target.classList.add("drawn"); $$(".viz", e.target).forEach(playViz); }
        statsVisible = true;
        $$(".clock.waiting", e.target).forEach(function (v) { v.classList.remove("waiting"); playViz(v); });
      } else {
        statsVisible = false;
      }
    });
  }, { threshold: 0.25 });
  $$(".stats").forEach(function (el) { drawIO.observe(el); });

  /* ---------- Fundo animado dos resultados: pausa fora da tela e segue o mouse de leve ---------- */
  $$(".res-art").forEach(function (art) {
    var sec = art.parentElement;
    new IntersectionObserver(function (en) {
      art.classList.toggle("paused", !en[0].isIntersecting);
    }).observe(sec);
    if (reduce || !window.matchMedia("(hover: hover)").matches) return;
    sec.addEventListener("mousemove", function (e) {
      var r = sec.getBoundingClientRect();
      art.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      art.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    sec.addEventListener("mouseleave", function () { art.style.setProperty("--mx", 0); art.style.setProperty("--my", 0); });
  });
  /* ---------- Cartões de número: toque abre o detalhe (celular) ---------- */
  $$("button.stat").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = !btn.classList.contains("open");
      $$("button.stat.open").forEach(function (b) { b.classList.remove("open"); b.setAttribute("aria-expanded", "false"); });
      btn.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  /* ---------- Cards: luz segue o mouse ---------- */
  $$(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------- Filtro de cases ---------- */
  $$(".filters button").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.dataset.filter;
      $$(".filters button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      $$("#cases .card").forEach(function (c) {
        var show = f === "todos" || (c.dataset.tags || "").split(" ").indexOf(f) > -1;
        c.classList.toggle("hide", !show);
      });
    });
  });

  /* ---------- Palavra alternando no hero ---------- */
  var rot = $(".rotator");
  if (rot && !reduce) {
    var words = rot.dataset.words.split("|"), w = 0;
    setInterval(function () {
      rot.classList.add("out");
      setTimeout(function () { w = (w + 1) % words.length; rot.textContent = words[w]; rot.classList.remove("out"); }, 350);
    }, 2800);
  }

  /* ---------- Menu: destaca a seção atual ---------- */
  var navLinks = $$(".topnav a[href^='#']");
  if (navLinks.length) {
    var spyIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(function (a) { var s = $(a.getAttribute("href")); if (s) spyIO.observe(s); });
  }

  /* ---------- Trajetória: painel muda conforme a rolagem ---------- */
  var panel = $(".story-panel");
  if (panel) {
    var steps = $$(".story-step");
    var body = $(".panel-body", panel);
    var dots = $(".dots", panel);
    steps.forEach(function () { dots.appendChild(document.createElement("span")); });
    var current = -1;
    function show(i) {
      if (i === current) return;
      current = i;
      var s = steps[i];
      steps.forEach(function (x, j) { x.classList.toggle("active", j === i); });
      $$("span", dots).forEach(function (d, j) { d.classList.toggle("on", j === i); });
      body.classList.add("swap");
      setTimeout(function () {
        $(".panel-step", panel).textContent = String(i + 1).padStart(2, "0");
        $(".panel-role", panel).textContent = s.dataset.role;
        $(".panel-take span", panel).textContent = s.dataset.take;
        body.classList.remove("swap");
      }, reduce ? 0 : 250);
    }
    var storyIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) show(steps.indexOf(e.target)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach(function (s) { storyIO.observe(s); });
    show(0);
  }

  /* ---------- Cenas "flat lay" atrás do índice (desenho próprio, cores em css/effects.css) ---------- */
  function flatLay(key) {
    var pin = function (x, y, c) {
      return '<g transform="translate(' + x + ' ' + y + ')" filter="url(#fsh)"><path class="' + c + '" d="M0 0C-5-9-15-18-15-29A15 15 0 0 1 15-29C15-18 5-9 0 0Z"/><circle class="kw" cy="-29" r="5.5"/></g>';
    };
    if (key === "ca-route") {
      // mapa dobrado: quarteirões em grade, ruas brancas entre eles
      var blocks = "", cols = [10, 38, 76, 104, 143, 171], rows = [12, 46, 80, 114], tone = ["ka1", "kg1", "ka1", "ka2", "kg1", "ka1", "kg2"];
      cols.forEach(function (x, i) { rows.forEach(function (y, j) {
        blocks += '<rect class="' + tone[(i * 3 + j * 2) % tone.length] + '" x="' + x + '" y="' + y + '" width="22" height="26" rx="3"/>';
      }); });
      return '' +
        // rota pontilhada ligando os pinos até a van
        '<path class="kroute" d="M105 104Q105 128 150 120T205 140Q205 164 160 165T115 186Q115 210 150 222"/>' +
        pin(105, 98, "ka2") + pin(205, 134, "kg2") + pin(115, 180, "kg3") +
        // van vista de cima
        '<g filter="url(#fsh)"><rect class="kg1" x="122" y="226" width="56" height="92" rx="12"/>' +
        '<rect class="kg2" x="129" y="236" width="42" height="52" rx="6"/><rect class="ka1" x="129" y="296" width="42" height="14" rx="4"/>' +
        '<rect class="kg2" x="116" y="292" width="7" height="6" rx="2"/><rect class="kg2" x="177" y="292" width="7" height="6" rx="2"/></g>' +
        // mapa dobrado
        '<g transform="translate(50 352)" filter="url(#fsh)"><rect class="kw" width="200" height="152" rx="4"/>' + blocks +
        '<path class="kroad" d="M8 150L70 92M110 150L190 70"/>' +
        '<rect class="kfold" x="66" width="67" height="152"/></g>' +
        // celular com a rota no mapa
        '<g transform="translate(60 548)" filter="url(#fsh)"><rect class="kw kline" width="180" height="104" rx="16"/>' +
        '<rect class="ka1" x="16" y="10" width="150" height="84" rx="6"/>' +
        '<rect class="kg1" x="24" y="16" width="34" height="26" rx="3"/><rect class="kw" x="64" y="16" width="44" height="26" rx="3"/><rect class="kg1" x="128" y="56" width="30" height="30" rx="3"/>' +
        '<rect class="kw" x="24" y="52" width="40" height="34" rx="3"/><rect class="kg1" x="114" y="16" width="44" height="30" rx="3"/>' +
        '<path class="kpath" d="M42 30H86V64H122L146 76"/><circle class="ka3f" cx="42" cy="30" r="4.5"/><circle class="kg3f" cx="146" cy="76" r="4.5"/>' +
        '<rect class="kline2" x="5" y="40" width="3" height="24" rx="1.5"/></g>' +
        // caixas empilhadas com fita
        '<g transform="translate(75 690)" filter="url(#fsh)"><rect class="ka1" width="150" height="82" rx="6"/><rect class="kw" x="63" width="24" height="82"/><path class="ka1" d="M63 82L75 70L87 82Z"/><path class="ka2s" d="M0 6H150"/></g>' +
        '<g transform="translate(75 784)" filter="url(#fsh)"><rect class="kg1" width="150" height="82" rx="6"/><rect class="kw" x="63" width="24" height="82"/><path class="kg1" d="M63 82L75 70L87 82Z"/><path class="kg2s" d="M0 6H150"/></g>' +
        // xícara
        '<g transform="translate(150 930)" filter="url(#fsh)"><rect class="kw" x="34" y="-7" width="22" height="14" rx="7"/><circle class="kw" r="40"/><circle class="kcf" r="30"/></g>';
    }
    return "";
  }

  /* ---------- Páginas de case: ilustração estática atrás do índice ---------- */
  function addTocArt() {
    var art = $(".case-art");
    if (!art) return;
    var pin = function (x, y, cls) {
      return '<g transform="translate(' + x + ' ' + y + ')" class="' + (cls || "tl") + '"><path class="tf" d="M0 0C-4-8-13-16-13-26A13 13 0 0 1 13-26C13-16 4-8 0 0Z"/><circle class="tw" cx="0" cy="-26" r="4.5"/></g>';
    };
    var doc = function (x, y, r, check) {
      return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><rect class="tl tw" width="92" height="118" rx="10"/>' +
        '<path class="tl" d="M16 26H64M16 44H76M16 62H70M16 80H52"/>' +
        (check ? '<circle class="tg tgs" cx="74" cy="98" r="13"/><path class="tg" d="M68 98l4 4 8-8"/>' : '<path class="tl" d="M16 98H44"/>') + '</g>';
    };
    var star = function (x, y, s) {
      return '<path class="tg" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-10Q1-1 10 0Q1 1 0 10Q-1 1-10 0Q-1-1 0-10Z"/>';
    };
    var scenes = {
      "ca-route":
        '<g class="tm ts">' +
        '<rect x="150" y="430" width="66" height="54" rx="10"/><rect x="246" y="430" width="74" height="54" rx="10"/>' +
        '<rect x="150" y="514" width="66" height="84" rx="10"/><rect x="246" y="514" width="74" height="40" rx="10"/>' +
        '<rect x="246" y="584" width="74" height="96" rx="10"/><rect x="60" y="514" width="60" height="84" rx="10"/>' +
        '<rect x="60" y="628" width="156" height="52" rx="10"/><rect x="150" y="710" width="66" height="84" rx="10"/>' +
        '<rect x="246" y="710" width="74" height="84" rx="10"/><rect x="60" y="710" width="60" height="84" rx="10"/>' +
        '<rect x="60" y="824" width="260" height="60" rx="10"/></g>' +
        '<path class="tl" stroke-dasharray="2 12" d="M231 392V499H135V613H231V809H135"/>' +
        pin(231, 400) + pin(135, 560) + pin(231, 700) + pin(135, 809, "tg") +
        '<g transform="translate(219 620)"><rect class="tl tw" width="24" height="38" rx="6"/><rect class="tl ts" x="4" y="4" width="16" height="10" rx="3"/></g>',
      "ca-ai":
        doc(196, 420, -8) + doc(130, 560, 6) + doc(206, 690, -4, true) +
        '<g class="tl ts"><rect x="118" y="470" width="34" height="24" rx="6"/><rect x="262" y="600" width="34" height="24" rx="6"/><rect x="120" y="720" width="34" height="24" rx="6"/></g>' +
        star(150, 420, 1) + star(292, 540, 1.3) + star(170, 690, .8) +
        '<g transform="translate(150 830)"><path class="tl" d="M45 0V-14"/><circle class="tg tgs" cx="45" cy="-18" r="5"/>' +
        '<rect class="tl tw" width="90" height="58" rx="18"/><circle class="tlf" cx="28" cy="26" r="6"/><circle class="tlf" cx="62" cy="26" r="6"/><path class="tl" d="M34 42Q45 49 56 42"/></g>',
      "ca-banner":
        '<rect class="tl tw" x="166" y="420" width="134" height="262" rx="24"/><path class="tl" d="M215 436H251"/>' +
        '<rect class="tg tgs" x="180" y="456" width="106" height="44" rx="9"/><path class="tg" d="M194 472H244M194 485H226"/><circle class="tg" cx="268" cy="478" r="8"/>' +
        '<path class="tm" stroke-dasharray="2 11" d="M202 530V650"/>' +
        '<circle class="tl tlf" cx="202" cy="530" r="7"/><circle class="tl tlf" cx="202" cy="570" r="7"/><circle class="tl tw" cx="202" cy="610" r="7"/><circle class="tm tw" cx="202" cy="650" r="7"/>' +
        '<path class="tm" d="M222 530H272M222 570H262M222 610H276M222 650H256"/>' +
        '<g transform="translate(124 730)" class="tl"><rect class="tw" width="62" height="38" rx="6"/><path class="tw" d="M62 12H82L92 24V38H62Z"/><circle class="tw" cx="18" cy="40" r="8"/><circle class="tw" cx="76" cy="40" r="8"/></g>' +
        '<g class="tm ts"><rect x="150" y="806" width="44" height="40" rx="5"/><rect x="172" y="784" width="34" height="22" rx="5"/></g>' +
        '<g transform="translate(232 744)"><path class="tg tgs" d="M0 22H70L64 96H6Z"/><path class="tg" d="M20 22V12A15 15 0 0 1 50 12V22"/><path class="tg" d="M35 80V44M24 56L35 44 46 56"/></g>',
      "ca-globe":
        '<path class="tm" stroke-dasharray="3 12" fill="none" d="M300 380C300 470 140 450 150 540"/>' +
        '<path class="tl tw" d="M150 540l-24 10 8 6-2 12 10-8Z"/>' +
        '<g transform="translate(228 680)"><circle class="tl tw" r="96"/>' +
        '<path class="tgs" d="M-60-40C-40-62-6-58 4-40S-12-6-30-12-70-20-60-40ZM20 10C40 0 70 14 66 36S36 70 24 54 4 20 20 10ZM-52 30C-40 26-30 40-38 54S-62 50-52 30Z"/>' +
        '<g class="tm"><ellipse rx="40" ry="96"/><path d="M0-96V96M-96 0H96M-84-46H84M-84 46H84"/></g><circle class="tl" r="96"/></g>' +
        '<g transform="translate(96 600)"><path class="tl ts" d="M0 0H70A12 12 0 0 1 82 12V34A12 12 0 0 1 70 46H30L18 58V46H12A12 12 0 0 1 0 34V12A12 12 0 0 1 12 0Z"/><path class="tl" d="M18 18H64M18 30H50"/></g>' +
        '<g transform="translate(232 810)"><path class="tg tgs" d="M0 0H70A12 12 0 0 1 82 12V34A12 12 0 0 1 70 46H64V58L52 46H12A12 12 0 0 1 0 34V12A12 12 0 0 1 12 0Z"/><path class="tg" d="M18 18H64M18 30H44"/></g>',
      "ca-brand":
        '<g transform="translate(150 420)"><rect class="tl tw" width="150" height="120" rx="12"/><path class="tl tlf" d="M0 12A12 12 0 0 1 12 0H138A12 12 0 0 1 150 12V28H0Z"/>' +
        '<circle class="tw" cx="18" cy="14" r="6"/><g class="tg tgs"><rect x="20" y="72" width="18" height="34" rx="4"/><rect x="48" y="56" width="18" height="50" rx="4"/><rect x="76" y="80" width="18" height="26" rx="4"/><rect x="104" y="46" width="18" height="60" rx="4"/></g></g>' +
        '<g transform="translate(230 860)">' +
        '<g transform="rotate(-38)"><rect class="tm tw" x="-24" y="-240" width="48" height="230" rx="12"/><circle class="tm ts" cy="-210" r="12"/></g>' +
        '<g transform="rotate(-24)"><rect class="tl ts" x="-24" y="-240" width="48" height="230" rx="12"/><circle class="tl tlf" cy="-210" r="12"/></g>' +
        '<g transform="rotate(-10)"><rect class="tg tgs" x="-24" y="-240" width="48" height="230" rx="12"/><circle class="tg tgf" cy="-210" r="12"/></g>' +
        '<g transform="rotate(4)"><rect class="tm tw" x="-24" y="-240" width="48" height="230" rx="12"/><circle class="tl ts" cy="-210" r="12"/><circle class="tg tgs" cy="-170" r="12"/></g>' +
        '<circle class="tl tw" r="9"/></g>'
    };
    var key = Object.keys(scenes).filter(function (k) { return art.classList.contains(k); })[0];
    if (!key) return;
    var box = document.createElement("div");
    box.className = "toc-art";
    box.setAttribute("aria-hidden", "true");
    /* cases com cena "flat lay" (objetos vistos de cima numa coluna vertical, azul e verde pastel) */
    var flat = flatLay(key);
    if (flat) {
      box.classList.add("has-scene");
      box.innerHTML = '<svg viewBox="0 0 300 1000" preserveAspectRatio="xMaxYMid meet" focusable="false">' +
        '<defs><filter id="fsh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow class="fs" dx="3" dy="7" stdDeviation="6"/></filter></defs>' +
        flat + "</svg>";
    } else {
      box.innerHTML = '<svg viewBox="0 360 340 540" preserveAspectRatio="xMaxYMax meet" focusable="false">' + scenes[key] + "</svg>";
    }
    document.body.appendChild(box);
  }

  /* ---------- Páginas de case: índice lateral automático ---------- */
  var caseBody = $(".case-body");
  if (caseBody) {
    var heads = $$("section > h2", caseBody);
    if (heads.length > 2) {
      var toc = document.createElement("nav");
      toc.className = "toc";
      toc.setAttribute("aria-label", "Neste case");
      toc.innerHTML = "<p>Neste case</p>";
      heads.forEach(function (h, i) {
        if (!h.id) h.id = "s" + (i + 1);
        var a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent;
        toc.appendChild(a);
      });
      document.body.appendChild(toc);
      document.body.classList.add("has-toc");
      addTocArt();
      var tocLinks = $$("a", toc);
      var updateToc = function () {
        var idx = 0;
        heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < window.innerHeight * 0.35) idx = i; });
        tocLinks.forEach(function (a, i) { a.classList.toggle("active", i === idx); });
      };
      window.addEventListener("scroll", function () { requestAnimationFrame(updateToc); }, { passive: true });
      updateToc();
    }
  }

  /* ---------- Demo de troca de idioma (case Internacionalização) ---------- */
  $$(".i18n-demo").forEach(function (demo) {
    var btns = $$(".lang-switch button", demo);
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var lang = b.dataset.lang;
        btns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        $$("[data-" + lang + "]", demo).forEach(function (el) {
          el.style.opacity = reduce ? 1 : 0;
          setTimeout(function () { el.textContent = el.getAttribute("data-" + lang); el.style.opacity = 1; }, reduce ? 0 : 180);
        });
      });
    });
  });

  /* ---------- Demo em abas (case Personalização) ---------- */
  $$(".tabs-demo").forEach(function (demo) {
    var tabs = $$("[role='tab']", demo);
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        var n = tabs[(i + d + tabs.length) % tabs.length];
        select(n); n.focus();
      });
    });
    /* Marca: cores */
    var preview = $(".login-preview", demo);
    $$(".swatches button", demo).forEach(function (b) {
      b.addEventListener("click", function () {
        $$(".swatches button", demo).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        preview.style.setProperty("--brand", b.dataset.color);
      });
    });
    /* Relatórios: colunas escolhidas */
    var cols = $(".cols", demo);
    function renderCols() {
      var picked = $$(".checks input:checked", demo).map(function (c) { return c.value; });
      cols.innerHTML = picked.length
        ? picked.map(function (p) { return "<span>" + p + "</span>"; }).join("")
        : '<span class="empty">Selecione ao menos um campo</span>';
    }
    $$(".checks input", demo).forEach(function (c) { c.addEventListener("change", renderCols); });
    if (cols) renderCols();
  });

  /* ---------- Comparador antes / depois ---------- */
  $$(".compare").forEach(function (cmp) {
    var input = $("input", cmp);
    function set() { cmp.style.setProperty("--pos", input.value + "%"); }
    input.addEventListener("input", set);
    set();
  });
})();
