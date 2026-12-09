/* =========================================================
   EDITE AQUI: seu WhatsApp (só números, com 55 + DDD).
   Exemplo de formato: "5511900000000"
   Enquanto estiver vazio, os botões de WhatsApp ficam escondidos.
   ========================================================= */
var WHATSAPP = "5511945264153";

/* Mensagem que já aparece escrita quando a pessoa abre o WhatsApp */
var WHATSAPP_MSG = "Olá, Iunes! Vi seu portfólio e gostaria de conversar.";

/* --- não precisa mexer daqui para baixo --- */
document.querySelectorAll(".js-whatsapp").forEach(function (a) {
  if (!WHATSAPP) { a.hidden = true; return; }
  a.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(WHATSAPP_MSG);
});
