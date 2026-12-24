const PANELS = ["accueil", "cartographie", "videos", "outils", "jeux", "cours", "apropos"];
const logo = document.getElementById("site-logo");
const LOGO_SIMPLE = "assets/bukalab_logo_simple.svg";
const LOGO_COURS = "assets/bukalab_logo_plain.svg";
const LOGO_NUIT = "assets/bukalab_logo_night.svg";

const panels = document.querySelectorAll("[data-panel]");
const navBtns = document.querySelectorAll("[data-nav]");

function currentQuery() {
  return location.search;
}

const fondu = document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.toggle("vt", !!fondu);

// D'un onglet à l'autre : fondu natif du navigateur quand il existe, changement direct sinon.
function showPanel(id, options) {
  if (!PANELS.includes(id)) id = "accueil";
  const actuel = document.querySelector(".panel.is-active")?.dataset.panel;
  if (!fondu || !options?.anime || actuel === id || document.hidden) return affiche(id, options);
  document.startViewTransition(() => affiche(id, options));
}

function affiche(id, { scroll = true } = {}) {
  panels.forEach((p) => p.classList.toggle("is-active", p.dataset.panel === id));
  navBtns.forEach((b) => {
    b.classList.toggle("is-active", b.dataset.nav === id);
    // sur téléphone, la rangée d'onglets défile : l'onglet ouvert reste visible
    if (b.dataset.nav === id) b.parentElement.scrollLeft = b.offsetLeft - (b.parentElement.clientWidth - b.offsetWidth) / 2;
  });
  document.body.classList.toggle("theme-cours", id === "cours");
  document.body.classList.toggle("theme-jeux", id === "jeux");
  if (logo) logo.src = id === "cours" ? LOGO_COURS : id === "jeux" ? LOGO_NUIT : LOGO_SIMPLE;
  const hash = id === "accueil" ? "" : `#${id}`;
  history.replaceState(history.state, "", `${location.pathname}${currentQuery()}${hash}`);
  if (scroll) window.scrollTo({ top: 0, behavior: "instant" });
  window.dispatchEvent(new CustomEvent("bukalab-panel", { detail: id }));
}

navBtns.forEach((btn) => {
  btn.addEventListener("click", () => showPanel(btn.dataset.nav, { anime: true }));
});

document.querySelectorAll("[data-goto]").forEach((el) => {
  el.addEventListener("click", (e) => {
    e.preventDefault();
    showPanel(el.dataset.goto, { anime: true });
  });
});

window.addEventListener("hashchange", () => {
  showPanel(location.hash.replace("#", "") || "accueil", { scroll: false });
});

const initialParams = new URLSearchParams(location.search);
const initialPanel =
  location.hash.replace("#", "") || (initialParams.get("carte") ? "cartographie" : "accueil");
showPanel(initialPanel, { scroll: false });

window.BukaLab = { showPanel, PANELS };
