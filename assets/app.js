/* =========================================================
   EMPORIO BIENES Y CAPITALES — app.js
   Meta Pixel + tracking de eventos + interacciones de UI
   ========================================================= */

/* ---------- 1) META PIXEL (ID: 1219816251738070) ---------- */
!(function (f, b, e, v, n, t, s) {
  if (f.fbq) return; n = f.fbq = function () {
    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
  };
  if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
  t = b.createElement(e); t.async = !0; t.src = v;
  s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
})(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1219816251738070');
fbq('track', 'PageView');

/* ---------- 2) Helpers de tracking ----------
   Eventos personalizados que medimos en Emporio:
   - BusquedaPropiedad      (buscador de inmuebles)
   - VerPropiedades         (botón / catálogo)
   - PagarArriendo          (botón pagar arriendo)
   - ConsultaEstadoCuenta   (estado de cuenta)
   - SolicitudSoporte       (botón soporte / WhatsApp)
   - SeccionArrendatario    (interés arrendatarios)
   - SeccionPropietario     (interés propietarios)
   - VerTestimonio          (play en videos)
   Además 'Lead' (estándar) cuando se envía el formulario.
*/
window.EMP = {
  track: function (evt, params) {
    params = params || {};
    try { fbq('trackCustom', evt, params); } catch (e) {}
    // Listo para Google Analytics 4 si se agrega gtag:
    if (typeof gtag === 'function') { gtag('event', evt, params); }
    console.log('[EMP track]', evt, params);
  },
  lead: function (params) {
    try { fbq('track', 'Lead', params || {}); } catch (e) {}
    if (typeof gtag === 'function') { gtag('event', 'generate_lead', params || {}); }
    console.log('[EMP Lead]', params || {});
  }
};

/* Bind automático: cualquier elemento con data-track="EventoNombre" */
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-track]');
  if (!el) return;
  var evt = el.getAttribute('data-track');
  var label = el.getAttribute('data-track-label') || el.textContent.trim().slice(0, 40);
  window.EMP.track(evt, { label: label, page: location.pathname });
});

/* ---------- 3) Navegación móvil ---------- */
document.addEventListener('DOMContentLoaded', function () {
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('mobileMenu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () { menu.classList.toggle('open'); });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { menu.classList.remove('open'); });
    });
  }

  /* ---------- 4) Reveal on scroll ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

  /* ---------- 5) Buscador de inmuebles ---------- */
  var searchBtn = document.getElementById('searchBtn');
  if (searchBtn) {
    searchBtn.addEventListener('click', function () {
      var op = (document.getElementById('fOp') || {}).value || '';
      var ciudad = (document.getElementById('fCiudad') || {}).value || '';
      var tipo = (document.getElementById('fTipo') || {}).value || '';
      window.EMP.track('BusquedaPropiedad', { operacion: op, ciudad: ciudad, tipo: tipo });
      var params = new URLSearchParams();
      if (op) params.set('op', op);
      if (ciudad) params.set('ciudad', ciudad);
      if (tipo) params.set('tipo', tipo);
      window.location.href = 'inmuebles.html' + (params.toString() ? '?' + params.toString() : '');
    });
  }

  /* ---------- 6) Formulario de captación (Lead) ---------- */
  var form = document.getElementById('leadForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type="submit"]');
      if (btn) { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = 'Enviando...'; }
      var body = {
        nombre: form.nombre.value,
        email: form.email.value,
        telefono: form.telefono.value,
        whatsapp: form.telefono.value,
        interes: form.interes ? form.interes.value : '',
        mensaje: form.mensaje ? form.mensaje.value : '',
      };
      window.EMP.lead({ interes: body.interes, ciudad: form.ciudad ? form.ciudad.value : '' });
      fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          var ok = document.getElementById('formOk');
          if (res.ok && ok) { form.style.display = 'none'; ok.style.display = 'block'; }
          else if (btn) { btn.disabled = false; btn.textContent = btn.dataset.t || 'Enviar'; alert('No se pudo enviar: ' + (res.error || 'intenta de nuevo')); }
        })
        .catch(function () { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.t || 'Enviar'; } alert('Error de conexión. Intenta de nuevo.'); });
    });
  }

  /* ---------- 7) Tracking de reproducción de videos (iframes YouTube) ---------- */
  document.querySelectorAll('[data-video]').forEach(function (w) {
    w.addEventListener('click', function () {
      window.EMP.track('VerTestimonio', { video: w.getAttribute('data-video') });
    }, { once: true });
  });
});

/* ---------- 8) Popup "Cambios 2027" (nuevo portal / documentos anteriores) ---------- */
(function () {
  var KEY = 'ep_cambios_2027';
  var PORTAL = 'https://portal.emporiobienes.com/';
  var SIMI = 'https://simidocs.siminmobiliarias.com/base/simired/simidocsapi1.0/index.php?inmo=350&amp;tipo=';
  // Se muestra en Inicio, Arrendatarios y Propietarios
  var P = location.pathname;
  var pagina = /\/arrendatarios(\.html?)?\/?$/i.test(P) ? 'arrendatarios'
    : /\/propietarios(\.html?)?\/?$/i.test(P) ? 'propietarios'
    : /\/(index\.html?)?$/i.test(P) ? 'inicio' : '';
  if (!pagina) return;
  try {
    if (sessionStorage.getItem(KEY) === '1') return;    // solo una vez por sesión
  } catch (e) {}

  function anterior(tipo, txt) {
    return '<a class="ep-old" href="' + SIMI + tipo + '" target="_blank" rel="noopener" data-track="ConsultaDocumentosAnteriores">' + txt + '</a>';
  }
  var usted = pagina === 'propietarios';
  var enlaces = pagina === 'arrendatarios' ? anterior(2, 'Ver documentos anteriores')
    : usted ? anterior(1, 'Ver documentos anteriores')
    : anterior(2, 'Soy arrendatario') + anterior(1, 'Soy propietario');

  function build() {
    var o = document.createElement('div');
    o.className = 'ep-overlay';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-labelledby', 'epTitle');
    o.innerHTML =
      '<button class="ep-close" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M18 6L6 18M6 6l12 12"/></svg></button>' +
      '<div class="ep-card">' +
        '<img class="ep-logo" src="/assets/logo-emporio-dark.png" alt="Emporio Bienes y Capitales">' +
        '<h2 class="ep-title" id="epTitle">En 2027 <i>estrenamos portal</i></h2>' +
        '<p class="ep-intro">' + (usted ? 'Su estado de cuenta cambia' : 'Tu estado de cuenta cambia') + ' de lugar. Así ' + (usted ? 'encuentra' : 'encuentras') + ' cada documento según el año:</p>' +
        '<div class="ep-box ep-new">' +
          '<h3>Desde 2027</h3>' +
          '<p>Estados de cuenta y documentos en el nuevo portal.</p>' +
          '<a class="ep-btn" href="' + PORTAL + '" target="_blank" rel="noopener" data-track="IrNuevoPortal">Ir al nuevo portal</a>' +
        '</div>' +
        '<div class="ep-box">' +
          '<h3>2026 y años anteriores</h3>' +
          '<p>Siguen disponibles en la plataforma anterior.</p>' +
          '<div class="ep-olds">' + enlaces + '</div>' +
        '</div>' +
      '</div>';
    return o;
  }

  function show() {
    var o = build();
    var previo = document.activeElement;
    document.body.appendChild(o);
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      o.classList.add('ep-show');
      o.querySelector('.ep-close').focus({ preventScroll: true });
    }); });

    function markSeen() { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
    function close() {
      o.classList.remove('ep-show');
      markSeen();
      document.removeEventListener('keydown', onKey);
      if (previo && previo.focus) previo.focus({ preventScroll: true });
      setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 420);
    }
    function onKey(e) {
      if (e.key === 'Escape') return close();
      if (e.key !== 'Tab') return;
      var f = o.querySelectorAll('button, a'), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }

    o.querySelector('.ep-close').addEventListener('click', close);
    o.addEventListener('click', function (e) { if (e.target === o) close(); });
    document.addEventListener('keydown', onKey);
    o.querySelectorAll('.ep-card a').forEach(function (a) { a.addEventListener('click', markSeen); });
  }

  function launch() { setTimeout(show, 800); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', launch);
  } else {
    launch();
  }
})();
