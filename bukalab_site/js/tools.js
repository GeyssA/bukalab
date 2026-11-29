// Onglet Outils : chaque outil tourne dans un iframe, qu'on peut passer en plein écran.
// Sans plein écran possible (iPhone, navigateurs intégrés), on ouvre l'outil seul dans l'onglet.
(() => {
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;

  document.querySelectorAll("[data-tool-fullscreen]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".tool-card");
      const frame = card.querySelector(".tool-frame");
      const url = card.querySelector("iframe").getAttribute("src");
      const go = () => { if (!fsEl()) location.href = url; };
      // certains navigateurs intégrés (applis mobiles) ne répondent jamais : on bascule au bout de 1,5 s
      if (frame.requestFullscreen) { frame.requestFullscreen().catch(go); setTimeout(go, 1500); }
      else if (frame.webkitRequestFullscreen) frame.webkitRequestFullscreen();
      else go();
    });
  });

  document.querySelectorAll("[data-tool-exit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    });
  });

  // une fois en plein écran, le clavier va directement à la carte (molette, flèches)
  const onChange = () => {
    const el = fsEl();
    if (el && el.classList.contains("tool-frame")) el.querySelector("iframe").focus();
  };
  document.addEventListener("fullscreenchange", onChange);
  document.addEventListener("webkitfullscreenchange", onChange);
})();
