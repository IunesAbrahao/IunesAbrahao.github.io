/* =========================================================
   EDITE AQUI: suas publicações do LinkedIn.
   Para incluir uma nova, copie um bloco { ... }, e troque:
     link   = no post, "..." > "Copiar link da publicação"
     titulo = a primeira frase do post
     texto  = 1 ou 2 frases do próprio post
   A ordem não importa: o site descobre a data pelo link
   e coloca a mais recente primeiro.
   O link precisa ter o número do post (…activity-753… ou …share-753…).
   Se o LinkedIn copiar um link curto (lnkd.in), abra-o e copie o endereço completo.
   ========================================================= */
var POSTS = [
  {
    link: "https://www.linkedin.com/posts/iunes-abrahao-filho_productowner-prototipagem-inteligenciaartificial-activity-7537109046257143808-8-bh",
    titulo: "O stakeholder lê a história, concorda com tudo e só descobre o que queria quando vê a tela pronta.",
    texto: "Por isso, hoje eu prefiro que ele clique antes de ler. Mas protótipo tem suas armadilhas, e eu tento fugir de três."
  },
  {
    link: "https://www.linkedin.com/posts/iunes-abrahao-filho_productowner-inteligenciaartificial-gestaodeprodutos-activity-7536384337332572160-BgGA",
    titulo: "Um documento de requisitos completo levava de 2 a 3 horas para eu escrever.",
    texto: "Hoje sai em minutos. E meu trabalho não ficou mais fácil: o agente de IA acerta na medida do que eu sei sobre o negócio."
  },
  {
    link: "https://www.linkedin.com/posts/iunes-abrahao-filho_productowner-gestaodeprodutos-productmanagement-share-7535720954329735168-_Bl-/",
    titulo: "Quando um cliente não usa uma funcionalidade, a primeira reação costuma ser mexer na tela.",
    texto: "Antes disso, eu faço uma pergunta: é costume ou é complexidade? A resposta muda tudo o que vem depois."
  },
  {
    link: "https://pt.linkedin.com/posts/iunes-abrahao-filho_productowner-gest%C3%A3odeprodutos-ux-activity-7534377597670133760-rPz3",
    titulo: "De 3 horas para 5 minutos: o que aprendi reformulando a roteirização de um SaaS de logística",
    texto: "A funcionalidade já existia, e o problema não era falta de recurso. O que faltava era simplicidade."
  },
  {
    link: "https://pt.linkedin.com/posts/iunes-abrahao-filho_um-backlog-cheio-n%C3%A3o-significa-por-si-s%C3%B3-activity-7524443709770485760-PTn7",
    titulo: "Um backlog cheio não significa, por si só, que um produto está evoluindo.",
    texto: "O que faz diferença é resolver aquilo que mais atrapalha a rotina de quem usa."
  }
];

/* --- não precisa mexer daqui para baixo --- */
(function () {
  var box = document.querySelector(".posts");
  if (!box) return;
  var MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var lista = POSTS.map(function (p) {
    var m = /-(\d{19})/.exec(p.link);
    /* o número do post guarda o momento da publicação: dividir por 2^22 dá milissegundos */
    return { p: p, t: m ? Number(m[1]) / 4194304 : 0 };
  }).sort(function (a, b) { return b.t - a.t; });
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt) e.textContent = txt;
    return e;
  }
  lista.forEach(function (o, i) {
    var li = el("li", "post"), d = new Date(o.t);
    var data = o.t ? d.getDate() + " " + MES[d.getMonth()] + " " + d.getFullYear() : "";
    li.appendChild(el("span", "tag", (i === 0 ? "Mais recente" : "Publicação") + (data ? " · " + data : "")));
    li.appendChild(el("h3", "", o.p.titulo));
    li.appendChild(el("p", "", o.p.texto));
    var a = el("a", "more", "Ler no LinkedIn ↗");
    a.href = o.p.link; a.target = "_blank"; a.rel = "noopener";
    a.setAttribute("aria-label", "Ler no LinkedIn: " + o.p.titulo + " (abre em nova aba)");
    li.appendChild(a);
    box.appendChild(li);
  });
  var prev = document.querySelector(".posts-prev"), next = document.querySelector(".posts-next");
  function andar(s) {
    var passo = box.children.length > 1 ? box.children[1].offsetLeft - box.children[0].offsetLeft : box.clientWidth;
    box.scrollBy({ left: s * passo, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function estado() {
    prev.disabled = box.scrollLeft < 4;
    next.disabled = box.scrollLeft + box.clientWidth > box.scrollWidth - 4;
  }
  prev.addEventListener("click", function () { andar(-1); });
  next.addEventListener("click", function () { andar(1); });
  box.addEventListener("scroll", estado, { passive: true });
  window.addEventListener("resize", estado);
  document.querySelector(".posts-nav").hidden = false;
  estado();
})();
