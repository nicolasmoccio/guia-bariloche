let data = null;
let currentLang = "es";
let currentUnitKey = null;
let currentView = "home"; // "home", "excursiones" o "restaurantes"

async function init() {
  const params = new URLSearchParams(window.location.search);
  currentUnitKey = params.get("u");

  const res = await fetch("datos.json", { cache: "no-store" });
  data = await res.json();

  const clavesUnidades = Object.keys(data.unidades);
  if (!currentUnitKey && clavesUnidades.length === 1) {
    currentUnitKey = clavesUnidades[0];
  }

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentLang = btn.dataset.lang;
      document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      render();
    });
  });

  document.getElementById("modal-cerrar").addEventListener("click", cerrarModal);
  document.getElementById("modal-backdrop").addEventListener("click", cerrarModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") cerrarModal();
  });

  render();
}

function copiarTexto(texto, btn, textoOriginal, textoCopiado) {
  navigator.clipboard.writeText(texto).then(() => {
    btn.textContent = textoCopiado;
    setTimeout(() => {
      btn.textContent = textoOriginal;
    }, 1800);
  });
}

function obtenerEmbedYoutube(url) {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

function abrirModal(item) {
  const t = data.ui[currentLang];
  const modal = document.getElementById("modal");
  const titulo = document.getElementById("modal-titulo");
  const body = document.getElementById("modal-body");

  titulo.textContent = `${item.icono} ${item.titulo[currentLang]}`;
  const { tipo, archivo } = item.accion;

  if (!archivo) {
    const aviso = tipo === "video" ? t.pendiente_video : t.pendiente_foto;
    body.innerHTML = `<p class="modal-placeholder">${aviso}</p>`;
  } else if (tipo === "foto") {
    body.innerHTML = `<img src="${archivo}" alt="${item.titulo[currentLang]}">`;
  } else if (tipo === "video") {
    const embedUrl = obtenerEmbedYoutube(archivo);
    if (embedUrl) {
      body.innerHTML = `<iframe src="${embedUrl}" allowfullscreen></iframe>`;
    } else {
      body.innerHTML = `<video src="${archivo}" controls autoplay playsinline></video>`;
    }
  }

  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
}

function cerrarModal() {
  const modal = document.getElementById("modal");
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.getElementById("modal-body").innerHTML = "";
}

function cambiarVista(vista) {
  currentView = vista;
  window.scrollTo(0, 0);
  render();
}

function renderSeccionLista(tipo) {
  const t = data.ui[currentLang];
  const app = document.getElementById("app");

  const textos = {
    volver: { es: "← Volver", en: "← Back", pt: "← Voltar" },
    excursiones: {
      icono: "🏔️",
      titulo: { es: "Excursiones", en: "Excursions", pt: "Passeios" },
      vacio: {
        es: "Próximamente vas a poder ver las excursiones recomendadas acá.",
        en: "Recommended excursions will be available here soon.",
        pt: "Em breve os passeios recomendados estarão disponíveis aqui."
      }
    },
    restaurantes: {
      icono: "🍽️",
      titulo: { es: "Restaurantes", en: "Restaurants", pt: "Restaurantes" },
      vacio: {
        es: "Próximamente vas a poder ver los restaurantes recomendados acá.",
        en: "Recommended restaurants will be available here soon.",
        pt: "Em breve os restaurantes recomendados estarão disponíveis aqui."
      }
    }
  };

  const cfg = textos[tipo];
  const lista = data[tipo] || [];

  const contenidoHtml =
    lista.length === 0
      ? `<p class="modal-placeholder">${cfg.vacio[currentLang]}</p>`
      : lista
          .map((item) => {
            const icono = item.icono ? `${item.icono} ` : "";
            const desc = item.descripcion ? `<span class="row-sub">${item.descripcion}</span>` : "";
            const btnMapa = item.maps
              ? `<a class="btn-light" href="${item.maps}" target="_blank" rel="noopener">${t.ver_mapa}</a>`
              : "";
            return `
              <div class="row row-divider">
                <div class="row-text">
                  <span>${icono}${item.nombre}</span>
                  ${desc}
                </div>
                ${btnMapa}
              </div>
            `;
          })
          .join("");

  app.innerHTML = `
    <button class="btn-back" id="btn-volver">${textos.volver[currentLang]}</button>
    <section class="card">
      <div class="card-title">${cfg.icono} ${cfg.titulo[currentLang]}</div>
      ${contenidoHtml}
    </section>
  `;

  document.getElementById("btn-volver").addEventListener("click", () => cambiarVista("home"));
}

function render() {
  const t = data.ui[currentLang];
  const app = document.getElementById("app");
  const headerTitulo = document.getElementById("header-titulo");

  if (!currentUnitKey || !data.unidades[currentUnitKey]) {
    headerTitulo.textContent = `Bariloche — ${t.subtitulo}`;
    const links = Object.entries(data.unidades)
      .map(([key, u]) => `<a class="selector-btn" href="?u=${key}">${u.nombre}</a>`)
      .join("");

    app.innerHTML = `
      <div class="card">
        <div class="card-title">🏡 ${t.elegir_unidad}</div>
        <div class="selector-list">${links}</div>
      </div>
    `;
    return;
  }

  const unidad = data.unidades[currentUnitKey];
  headerTitulo.textContent = `${unidad.nombre} — ${t.subtitulo}`;
  document.title = `${unidad.nombre} · ${t.subtitulo}`;

  if (currentView === "excursiones" || currentView === "restaurantes") {
    renderSeccionLista(currentView);
    return;
  }

  const guiaHtml = unidad.items_guia
    .map((item, idx) => {
      const boton = item.accion
        ? `<button class="btn-ver" data-item-index="${idx}">${t.ver}</button>`
        : "";
      return `
        <div class="row row-divider">
          <div class="row-text">
            <strong>${item.icono} ${item.titulo[currentLang]}</strong>
            <span class="row-sub">${item.texto[currentLang]}</span>
          </div>
          ${boton}
        </div>
      `;
    })
    .join("");

  const recomendadosHtml = data.recomendados
    .map(
      (rec) => `
      <div class="row row-divider">
        <span class="row-text">${rec.icono} ${rec.nombre}</span>
        <a class="btn-light" href="${rec.maps}" target="_blank" rel="noopener">${t.ver_mapa}</a>
      </div>`
    )
    .join("");

  const labelExcursiones = { es: "Excursiones", en: "Excursions", pt: "Passeios" }[currentLang];
  const labelRestaurantes = { es: "Restaurantes", en: "Restaurants", pt: "Restaurantes" }[currentLang];

  const waMsg = encodeURIComponent(`${t.wa_mensaje} ${unidad.nombre}`);
  const waUrl = `https://wa.me/${data.config.whatsapp}?text=${waMsg}`;

  const emergenciasHtml = data.config.emergencias
    .map((em) => `<a href="tel:${em.numero}">${em.label[currentLang]}</a>`)
    .join(`<span class="emergency-sep">|</span>`);

  app.innerHTML = `
    <section class="hero">
      <h1>${t.bienvenida}</h1>
      <p>${unidad.nombre} · San Carlos de Bariloche</p>
    </section>

    <section class="card">
      <div class="card-title">📌 ${t.info_util}</div>
      <div class="row row-divider">
        <span class="row-text">📍 <strong>${t.direccion}:</strong> ${unidad.direccion}</span>
        <button class="btn-light" data-copy="${unidad.direccion}">${t.copiar}</button>
      </div>
      <div class="row">
        <span class="row-text">📶 <strong>${t.wifi}:</strong> ${unidad.wifi_red}</span>
      </div>
      <div class="row row-clave row-divider">
        <span class="row-text"><strong>${t.clave}:</strong> ${unidad.wifi_clave}</span>
        <button class="btn-light" data-copy="${unidad.wifi_clave}">${t.copiar}</button>
      </div>
      <div class="row row-divider">
        <span class="row-text">🕒 <strong>${t.checkin}:</strong> ${unidad.checkin[currentLang]}</span>
      </div>
      <div class="row">
        <span class="row-text">📅 <strong>${t.checkout}:</strong> ${unidad.checkout}</span>
      </div>
    </section>

    <section class="card">
      <div class="card-title">🏡 ${unidad.titulo_guia[currentLang]}</div>
      ${guiaHtml}
    </section>

    <section class="card">
      <div class="card-title">🗺️ ${t.recomendados}</div>
      ${recomendadosHtml}
    </section>

    <div class="quick-actions">
      <button class="action-btn" id="btn-excursiones">🏔️ ${labelExcursiones}</button>
      <button class="action-btn" id="btn-restaurantes">🍽️ ${labelRestaurantes}</button>
    </div>

    <a class="wa-btn" href="${waUrl}" target="_blank" rel="noopener">
      <span class="wa-icon">💬</span>
      <div class="wa-text">
        <strong>${t.wa_titulo}</strong>
        <span>${t.wa_sub}</span>
      </div>
    </a>

    <section class="emergency-bar">
      <span>🚨</span>
      ${emergenciasHtml}
    </section>
  `;

  app.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copiarTexto(btn.dataset.copy, btn, t.copiar, t.copiado);
    });
  });

  app.querySelectorAll("[data-item-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.itemIndex);
      abrirModal(unidad.items_guia[idx]);
    });
  });

  document.getElementById("btn-excursiones").addEventListener("click", () => cambiarVista("excursiones"));
  document.getElementById("btn-restaurantes").addEventListener("click", () => cambiarVista("restaurantes"));
}

init();