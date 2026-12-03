// Onglet Outils : une vignette par outil, comme les figures ; un clic ouvre l'outil en grand
// (iframe dans une visionneuse), avec plein écran et ouverture dans un onglet.
(() => {
  const TOOLS = window.BUKALAB_TOOLS || [];
  const tr = (k) => (window.BukaLabI18n ? window.BukaLabI18n.t(k) : k);
  const en = () => window.BukaLabI18n?.lang === "en";
  const grid = document.getElementById("tool-grid");
  const viewer = document.getElementById("tool-viewer");
  if (!grid || !viewer) return;
  const frame = viewer.querySelector("iframe");
  const stage = viewer.querySelector(".tool-viewer-stage");
  let current = null, lastFocus = null;

  function render() {
    grid.innerHTML = "";
    TOOLS.forEach((t) => {
      const card = document.createElement("article");
      card.className = "carto-card tool-tile";
      card.innerHTML = `
        <div class="carto-card-figure">
          <img src="${t.thumb}" alt="" loading="lazy" decoding="async" />
          <span class="tile-type">${tr("type.tool")}</span>
          <div class="carto-card-overlay"><span>${tr("tools.open")}</span></div>
        </div>
        <div class="carto-card-body">
          <h2><button type="button" class="carto-card-link">${tr(t.key + ".title")}</button></h2>
          <p>${tr(t.key + ".sub")}</p>
          <div class="carto-card-tags">${(en() ? t.tagsEn : t.tags).map((x) => `<span>${x}</span>`).join("")}</div>
        </div>`;
      card.querySelector(".carto-card-link").addEventListener("click", () => open(t.id));
      grid.appendChild(card);
    });
  }

  function texts() {
    if (!current) return;
    viewer.querySelector("#tool-viewer-title").textContent = tr(current.key + ".title");
    viewer.querySelector("#tool-viewer-sub").textContent = tr(current.key + ".src");
    frame.title = tr(current.key + ".frame") || tr(current.key + ".title");
  }

  function open(id, { push = true } = {}) {
    const t = TOOLS.find((x) => x.id === id);
    if (!t) return;
    current = t;
    lastFocus = document.activeElement;
    texts();
    viewer.querySelector("#tool-viewer-tab").href = t.url;
    if (frame.getAttribute("src") !== t.url) frame.setAttribute("src", t.url);
    viewer.hidden = false;
    document.body.classList.add("is-locked");
    viewer.querySelector("[data-tool-close].tool-btn-close").focus();
    if (push) history.pushState({ tool: id }, "", `${location.pathname}?outil=${encodeURIComponent(id)}#outils`);
  }

  function close({ pop = false } = {}) {
    if (viewer.hidden) return;
    if (document.fullscreenElement) document.exitFullscreen();
    viewer.hidden = true;
    document.body.classList.remove("is-locked");
    frame.removeAttribute("src");
    current = null;
    if (!pop) history.pushState({}, "", `${location.pathname}#outils`);
    lastFocus?.focus?.();
  }

  viewer.querySelectorAll("[data-tool-close]").forEach((el) => el.addEventListener("click", (e) => {
    if (e.target === el) close();
  }));
  viewer.querySelector("#tool-viewer-full").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => (location.href = current.url));
    else location.href = current.url;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !viewer.hidden && !document.fullscreenElement) close();
  });
  window.addEventListener("popstate", () => {
    const id = new URLSearchParams(location.search).get("outil");
    if (id) open(id, { push: false });
    else close({ pop: true });
  });
  window.addEventListener("bukalab-lang", () => { render(); texts(); });

  render();
  const start = new URLSearchParams(location.search).get("outil");
  if (start) { window.BukaLab?.showPanel("outils", { scroll: false }); open(start, { push: false }); }

  window.BukaLabTools = { open };
})();
