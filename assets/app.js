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

/* ---------- 8) Popup campaña "Estamos contigo" (Reportes por Terremoto) ---------- */
(function () {
  var KEY = 'ep_terremoto_v2';
  var PORTAL = 'https://portal.emporiobienes.com/';
  // Solo en la página de Arrendatarios
  var P = location.pathname;
  var isArrendatarios = /\/arrendatarios\.html?$/i.test(P);
  if (!isArrendatarios) return;
  try {
    if (sessionStorage.getItem(KEY) === '1') return;    // solo una vez por sesión
  } catch (e) {}

  var ic = {
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 1-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2 2.3-2.3z"/></svg>',
    clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="4" width="10" height="16" rx="2"/><path d="M9.5 4V3.2h5V4"/><path d="M9.5 10h5M9.5 14h3.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="3" width="12" height="18" rx="2.4"/><path d="M11 18h2"/></svg>'
  };
  function step(icon, txt) {
    return '<div class="ep-step"><span class="ep-ico">' + icon + '</span><span>' + txt + '</span></div>';
  }
  var heart = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-10-9.3C.6 8.6 2 5.5 5 5c2-.3 3.4 1 4 2 .6-1 2-2.3 4-2 3 .5 4.4 3.6 3 6.7C19.5 16.4 12 21 12 21z"/></svg>';

  function build() {
    var o = document.createElement('div');
    o.className = 'ep-overlay';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-label', 'Reportes por terremoto');
    o.innerHTML =
      '<button class="ep-close" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M18 6L6 18M6 6l12 12"/></svg></button>' +
      '<div class="ep-card">' +
        '<img class="ep-logo" src="/assets/logo-emporio-dark.png" alt="Emporio Bienes y Capitales">' +
        '<div class="ep-head">' +
          '<svg class="ep-pulse" viewBox="0 0 24 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1 20h4l3-12 5 24 3-12h7"/></svg>' +
          '<h2 class="ep-title">Estamos<i>contigo</i></h2>' +
        '</div>' +
        '<p class="ep-intro">Si tu inmueble present\u00f3 afectaciones por el terremoto, rep\u00f3rtalo a trav\u00e9s de nuestro <span class="ep-r">Portal de Autogesti\u00f3n</span>.</p>' +
        '<div class="ep-steps">' +
          step(ic.globe, 'Ingresa a <span class="ep-r">www.emporiobienes.com</span>') +
          step(ic.users, 'Zona de Arrendatarios') +
          step(ic.wrench, 'Mantenimiento y Reparaci\u00f3n') +
          step(ic.clip, 'Selecciona: <span class="ep-r">\u2018Reportes por Terremoto\u2019</span>') +
        '</div>' +
        '<div class="ep-attach"><span class="ep-oico">' + ic.phone + '</span><span>Adjunta fotos, videos y una breve descripci\u00f3n de los da\u00f1os para priorizar tu caso.</span></div>' +
        '<div class="ep-div"></div>' +
        '<div class="ep-empathy"><span class="ep-heart">' + heart + '</span>' +
          '<p>En Emporio Bienes y Capitales entendemos la situaci\u00f3n que muchas familias est\u00e1n viviendo. Nuestro equipo est\u00e1 listo para <span class="ep-r">acompa\u00f1arte</span> y atender tu reporte con la mayor <span class="ep-r">prioridad</span> posible.</p>' +
        '</div>' +
        '<a class="ep-btn" href="' + PORTAL + '" data-track="ReporteTerremoto">' +
          '<svg class="ep-btn-doc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15l2 2 4-4"/></svg>' +
          'Hacer mi reporte' +
          '<svg class="ep-btn-arw" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 6l6 6-6 6"/></svg>' +
        '</a>' +
        '<div class="ep-foot">' + heart + '<span><strong>Emporio Bienes y Capitales</strong> &nbsp;|&nbsp; <span class="ep-r">Contigo</span> en los momentos que m\u00e1s importan</span></div>' +
      '</div>';
    return o;
  }

  function show() {
    var o = build();
    document.body.appendChild(o);
    requestAnimationFrame(function () { requestAnimationFrame(function () { o.classList.add('ep-show'); }); });

    var timer = null;
    function markSeen() { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
    function close() {
      if (timer) { clearTimeout(timer); timer = null; }
      o.classList.remove('ep-show');
      markSeen();
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 420);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    o.querySelector('.ep-close').addEventListener('click', close);
    o.addEventListener('click', function (e) { if (e.target === o) close(); });
    document.addEventListener('keydown', onKey);
    // El botón navega al portal (mismo tab); el tracking lo captura el bind global de data-track
    o.querySelector('.ep-btn').addEventListener('click', markSeen);
    // Cierre automático a los 15 segundos
    timer = setTimeout(close, 15000);
  }

  function launch() { setTimeout(show, 800); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', launch);
  } else {
    launch();
  }
})();
