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
    // linhas de "texto" (sem letras): n linhas a partir de x,y
    var lines = function (x, y, ws, gap, cls) {
      return ws.map(function (w, i) { return '<path class="' + cls + '" d="M' + x + " " + (y + i * gap) + "h" + w + '"/>'; }).join("");
    };
    var g = function (t, inner) { return '<g transform="translate(' + t + ')" filter="url(#fsh)">' + inner + "</g>"; };
    if (key === "ca-ai") {
      var docs = "";
      [[95, 420, -8, "ka2l"], [120, 470, 4, "kg2l"], [100, 525, -3, "ka2l"]].forEach(function (d) {
        docs += '<g transform="translate(' + d[0] + " " + d[1] + ") rotate(" + d[2] + ')" filter="url(#fsh)"><rect class="kw kline" width="105" height="130" rx="6"/>' +
          lines(16, 24, [70, 60, 72, 48, 64], 18, d[3]) + "</g>";
      });
      var folder = function (x, y, c) { return g(x + " " + y, '<path class="' + c + '" d="M0 8a6 6 0 0 1 6-6h22l8 8h36a6 6 0 0 1 6 6v42a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6Z"/>'); };
      return '' +
        // robô
        g("0 0", '<path class="kls" d="M150 58V40"/><circle class="kg3f" cx="150" cy="36" r="6"/>' +
          '<rect class="kw kline" x="108" y="58" width="84" height="64" rx="20"/><rect class="ka1" x="120" y="72" width="60" height="36" rx="12"/>' +
          '<circle class="ka3f" cx="137" cy="90" r="5"/><circle class="ka3f" cx="163" cy="90" r="5"/>' +
          '<rect class="ka1" x="120" y="128" width="60" height="50" rx="14"/><circle class="kg2" cx="138" cy="152" r="5"/><circle class="ka2" cx="150" cy="152" r="5"/><circle class="kg2" cx="162" cy="152" r="5"/>') +
        // notebook aberto visto de cima
        g("0 0", '<rect class="kw kline" x="70" y="215" width="160" height="96" rx="10"/><rect class="ka1" x="80" y="225" width="140" height="76" rx="4"/>' +
          lines(94, 244, [70, 96, 54], 16, "kg2l") +
          '<rect class="kw kline" x="66" y="314" width="168" height="76" rx="10"/><rect class="kln2" x="82" y="326" width="136" height="32" rx="4"/><rect class="kln2" x="128" y="364" width="44" height="18" rx="4"/>') +
        // documentos em cascata
        docs +
        // selo de concluído
        g("0 0", '<circle class="kg1" cx="150" cy="712" r="28"/><path class="kg3s" d="M137 712l9 9 17-18"/>') +
        // pastas (os tipos de documento)
        folder(68, 770, "ka1") + folder(158, 770, "kg1") + folder(68, 850, "kg2") + folder(158, 850, "ka2") +
        // ampulheta e canetas
        g("0 0", '<path class="kw kline" d="M98 936h36M98 990h36"/><path class="ka1" d="M102 940h28c0 14-10 18-14 23 4 5 14 9 14 23h-28c0-14 10-18 14-23-4-5-14-9-14-23Z"/>') +
        g("0 0", '<path class="ka3s" d="M168 936v52"/><path class="kg3s" d="M186 936v52"/><path class="kls" d="M204 936v52"/>');
    }
    if (key === "ca-banner") {
      var cp = function (y, c) { return '<circle class="' + c + '" cx="118" cy="' + y + '" r="7"/>'; };
      return '' +
        // celular com a tela de rastreio e o banner no topo
        g("0 0", '<rect class="kw kline" x="88" y="40" width="124" height="330" rx="22"/><rect class="kln2" x="132" y="52" width="36" height="6" rx="3"/>' +
          '<rect class="kg1" x="102" y="74" width="96" height="62" rx="10"/>' + lines(114, 94, [52, 36], 16, "kg3s") + '<circle class="kg3f" cx="182" cy="102" r="7"/>' +
          '<path class="kroute" d="M118 168V318"/>' + cp(168, "ka3f") + cp(218, "ka3f") + cp(268, "ka2") + cp(318, "kln2") +
          lines(136, 168, [50], 0, "kls") + lines(136, 218, [40], 0, "kls") + lines(136, 268, [54], 0, "kls") + lines(136, 318, [34], 0, "kls")) +
        // caminhão visto de cima
        g("0 0", '<rect class="ka1" x="118" y="404" width="64" height="92" rx="8"/><rect class="kg1" x="122" y="500" width="56" height="36" rx="10"/><rect class="ka2" x="128" y="524" width="44" height="8" rx="3"/>' +
          '<rect class="kg2" x="114" y="510" width="6" height="6" rx="2"/><rect class="kg2" x="180" y="510" width="6" height="6" rx="2"/>') +
        // caixas
        g("0 0", '<rect class="ka1" x="78" y="580" width="78" height="78" rx="6"/><rect class="kw" x="107" y="580" width="20" height="78"/>') +
        g("0 0", '<rect class="kg1" x="164" y="590" width="64" height="64" rx="6"/><rect class="kw" x="164" y="614" width="64" height="16"/>') +
        g("0 0", '<rect class="kg1" x="104" y="670" width="92" height="70" rx="6"/><rect class="kw" x="140" y="670" width="20" height="70"/>') +
        // sacola de compras
        g("0 0", '<path class="kg3s" d="M132 790v-14a18 18 0 0 1 36 0v14"/><path class="kg1" d="M106 790h88l-8 96h-72Z"/><circle class="kw" cx="132" cy="806" r="4"/><circle class="kw" cx="168" cy="806" r="4"/>') +
        // selo de "subiu"
        g("0 0", '<circle class="kg1" cx="150" cy="940" r="30"/><path class="kg3s" d="M150 956v-32M137 936l13-13 13 13"/>');
    }
    if (key === "ca-globe") {
      var bubble = function (x, y, c, flip) {
        return g(x + " " + y, '<path class="' + c + '" d="M0 12A12 12 0 0 1 12 0h76a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12H' + (flip ? "70l-10 12V54" : "36L24 66V54") + 'H12A12 12 0 0 1 0 42Z"/>' +
          lines(18, 20, [56, 36], 14, flip ? "kg2l" : "ka2l"));
      };
      return '' +
        // avião de papel e trilha
        '<path class="kroute" d="M70 150C70 110 120 120 150 100S190 70 200 74"/>' +
        g("0 0", '<path class="kw kline" d="M196 50l44 30-46 14-6 22-8-26Z"/><path class="kls" d="M188 116l52-36"/>') +
        // balões de conversa (idiomas)
        bubble(60, 170, "ka1") + bubble(150, 214, "kg1", true) + bubble(80, 268, "ka2") +
        // globo de mesa visto de cima
        g("0 0", '<circle class="kw kline" cx="150" cy="450" r="96"/><circle class="ka1" cx="150" cy="450" r="84"/>' +
          '<path class="kg2" d="M100 410c14-20 46-22 56-6s-6 34-24 30-44-6-32-24ZM166 448c18-10 44 2 42 22s-28 36-40 22-18-34-2-44ZM108 474c12-4 22 8 16 22s-26 12-16-22Z"/>' +
          '<path class="kln3" d="M66 450h168M150 366v168"/>') +
        // passaporte
        g("0 0", '<rect class="ka2" x="98" y="580" width="104" height="138" rx="8"/><circle class="kws" cx="150" cy="636" r="22"/><path class="kws" d="M128 636h44M150 614c-10 12-10 32 0 44 10-12 10-32 0-44"/>' + lines(124, 690, [52], 0, "kws")) +
        // cartão-postal e envelope
        g("0 0", '<g transform="rotate(-6 120 790)"><rect class="kw kline" x="62" y="752" width="112" height="76" rx="4"/><rect class="kg1" x="146" y="760" width="20" height="24" rx="2"/>' + lines(74, 800, [50, 40], 12, "kls") + "</g>") +
        g("0 0", '<g transform="rotate(5 196 812)"><rect class="kw kline" x="150" y="780" width="96" height="64" rx="4"/><path class="kls" d="M150 782l48 34 48-34"/></g>') +
        // calendário (semanas do projeto)
        g("0 0", (function () {
          var s = '<rect class="kw kline" x="92" y="880" width="116" height="96" rx="8"/><rect class="ka2" x="92" y="880" width="116" height="22" rx="8"/><rect class="ka2" x="92" y="892" width="116" height="10"/>';
          for (var r = 0; r < 3; r++) for (var c = 0; c < 5; c++) s += '<rect class="' + ((r * 5 + c) < 11 ? ((r + c) % 2 ? "kg1" : "ka1") : "kln2") + '" x="' + (102 + c * 20) + '" y="' + (912 + r * 20) + '" width="14" height="14" rx="3"/>';
          return s;
        })());
    }
    if (key === "ca-brand") {
      var sw = "";
      [[-26, "ka1"], [-13, "kg1"], [0, "ka2"], [13, "kg2"], [26, "kw"]].forEach(function (s) {
        sw += '<g transform="rotate(' + s[0] + ' 150 320)"><rect class="' + s[1] + ' kline" x="128" y="70" width="44" height="250" rx="10"/><circle class="kw" cx="150" cy="96" r="10"/></g>';
      });
      return '' +
        // leque de cartelas de cor
        '<g filter="url(#fsh)">' + sw + '<circle class="kw kline" cx="150" cy="306" r="8"/></g>' +
        // fichas de cor
        g("0 0", '<circle class="ka1" cx="86" cy="384" r="15"/><circle class="ka2" cx="118" cy="384" r="15"/><circle class="kg1" cx="150" cy="384" r="15"/><circle class="kg2" cx="182" cy="384" r="15"/><circle class="kg3" cx="214" cy="384" r="15"/>') +
        // tablet com o sistema personalizado
        g("0 0", '<rect class="kw kline" x="62" y="432" width="176" height="250" rx="16"/><rect class="ka2" x="74" y="446" width="152" height="34" rx="6"/><circle class="kw" cx="92" cy="463" r="9"/>' +
          lines(110, 463, [50], 0, "kws") +
          '<rect class="kg1" x="86" y="580" width="22" height="80" rx="4"/><rect class="kg2" x="118" y="550" width="22" height="110" rx="4"/><rect class="ka1" x="150" y="600" width="22" height="60" rx="4"/><rect class="kg2" x="182" y="530" width="22" height="130" rx="4"/>' +
          lines(86, 500, [110, 80], 16, "kls")) +
        // cadeado e chave (controle de acesso)
        g("0 0", '<path class="kls4" d="M102 760v-16a20 20 0 0 1 40 0v16"/><rect class="kg1" x="92" y="758" width="60" height="52" rx="10"/><circle class="kg3f" cx="122" cy="780" r="6"/><path class="kg3s" d="M122 784v10"/>') +
        g("0 0", '<circle class="ka2" cx="192" cy="770" r="16"/><circle class="kw" cx="192" cy="770" r="6"/><path class="ka2s4" d="M192 786v40M192 806h10M192 818h8"/>') +
        // crachás de perfil
        g("0 0", '<rect class="ka1" x="70" y="880" width="48" height="66" rx="8"/><circle class="kw" cx="94" cy="904" r="9"/>' + lines(82, 926, [24], 0, "kws")) +
        g("0 0", '<rect class="kg1" x="126" y="872" width="48" height="66" rx="8"/><circle class="kw" cx="150" cy="896" r="9"/>' + lines(138, 918, [24], 0, "kws")) +
        g("0 0", '<rect class="kw kline" x="182" y="880" width="48" height="66" rx="8"/><circle class="ka1" cx="206" cy="904" r="9"/>' + lines(194, 926, [24], 0, "kls"));
    }
    if (key === "ca-bugs") {
      var bug = function (x, y, s, body, leg) {
        return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><path class="' + leg + '" d="M-14-10l-14-10M-16 2h-16M-14 14l-14 10M14-10l14-10M16 2h16M14 14l14 10M-6-26l-8-12M6-26l8-12"/><circle class="' + body + '" cy="-21" r="10"/><ellipse class="' + body + '" cy="4" rx="17" ry="22"/><path class="kws" d="M0-12V22"/></g>';
      };
      var tick = function (x, y) { return '<path class="kg3s" d="M' + x + " " + y + 'l5 5 9-10"/>'; };
      var rows = "", cells = "";
      [52, 40, 56, 44].forEach(function (w, i) {
        rows += '<rect class="' + (i % 2 ? "ka1" : "kg1") + '" x="100" y="' + (464 + i * 34) + '" width="24" height="24" rx="6"/>' + tick(105, 476 + i * 34) + lines(138, 476 + i * 34, [w], 0, "kls");
      });
      for (var n = 0; n < 15; n++) cells += '<rect class="' + (n < 10 ? "kg2" : "ka1") + '" x="' + (94 + (n % 5) * 23) + '" y="' + (682 + Math.floor(n / 5) * 22) + '" width="16" height="16" rx="4"/>';
      return '' +
        // lupa sobre o bug
        g("0 0", '<rect class="ka2" x="-9" y="66" width="18" height="70" rx="9" transform="translate(140 110) rotate(-45)"/><circle class="kw kline" cx="140" cy="110" r="70"/><circle class="ka1" cx="140" cy="110" r="57"/>' + bug(140, 114, 1.15, "ka2", "ka3s")) +
        // tela do sistema com um bug
        g("0 0", '<rect class="kw kline" x="62" y="250" width="176" height="132" rx="12"/><path class="ka2" d="M62 274v-12a12 12 0 0 1 12-12h152a12 12 0 0 1 12 12v12z"/><circle class="kw" cx="78" cy="262" r="4"/><circle class="kw" cx="91" cy="262" r="4"/><circle class="kw" cx="104" cy="262" r="4"/>' +
          lines(80, 298, [66, 48, 72, 40], 20, "ka2l") + bug(196, 328, .72, "kg2", "kg2l")) +
        // prancheta com a lista de correções
        g("0 0", '<rect class="ka2" x="76" y="426" width="148" height="186" rx="12"/><rect class="kw" x="86" y="440" width="128" height="162" rx="6"/><rect class="kg2" x="122" y="416" width="56" height="22" rx="8"/>' + rows) +
        // calendário: 10 dias em média, 15 no máximo
        g("0 0", '<rect class="kw kline" x="82" y="646" width="132" height="110" rx="10"/><path class="kg3" d="M82 670v-14a10 10 0 0 1 10-10h112a10 10 0 0 1 10 10v14z"/>' + cells) +
        // e-mail avisando o cliente
        g("0 0", '<g transform="rotate(-5 150 826)"><rect class="kw kline" x="92" y="790" width="112" height="74" rx="6"/><path class="kls" d="M94 794l54 38 54-38"/></g><circle class="kg1" cx="204" cy="856" r="18"/>' + tick(197, 856)) +
        // escudo: prevenção
        g("0 0", '<path class="kg1" d="M150 892c14 10 28 14 42 14 0 40-14 62-42 76-28-14-42-36-42-76 14 0 28-4 42-14Z"/><path class="kg3s" d="M134 936l11 11 22-24"/>');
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
      "ca-bugs": "", // só tem a cena flat lay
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
