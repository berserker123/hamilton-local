// The map lives at hamiltonlocal.nz/play/waikato/: the way back to the site in the reader's language, and a short
// guide on the first visit.
const SEEN = "hl-waikato-intro";

// The site keeps its language in "hl-lang". A visitor who has never been there is judged by the browser's languages.
export function readsChinese({ stored, languages }) {
  if (stored === "zh" || stored === "en") return stored === "zh";
  return (languages || []).some((l) => /^zh\b/i.test(l));
}

export function initSiteLinks() {
  let stored = null, seen = false;
  try { stored = localStorage.getItem("hl-lang"); seen = !!localStorage.getItem(SEEN); } catch { /* storage blocked */ }
  const zh = readsChinese({ stored, languages: navigator.languages || [navigator.language] });
  const home = `/?lang=${zh ? "zh" : "en"}`;
  for (const link of document.querySelectorAll("#site-link, [data-site-link]")) link.href = home;

  const el = document.getElementById("intro");
  if (!el || seen) return;
  el.innerHTML = `<h2 id="intro-title">Waikato Hex Map</h2>
    <p>The real Waikato, drawn like a strategy-game map.</p>
    <ul>
      <li><b>Select a town's name</b> for its people, incomes and jobs</li>
      <li><b>Select a number in the top bar</b> to rank districts and towns</li>
      <li><b>Use the buttons at the bottom right</b> to colour the map by forest, farmland and more</li>
    </ul>
    <p class="muted">Town figures are from the 2023 Census. GDP for towns and districts is our own estimate.</p>
    <p class="intro-site">Made by <a href="${home}">Hamilton Local</a>, a free local guide to Hamilton.</p>
    <button type="button" class="btn">Explore the map</button>`;
  el.hidden = false;
  const close = () => {
    el.hidden = true;
    removeEventListener("keydown", onKey, true);
    try { localStorage.setItem(SEEN, "1"); } catch { /* private mode: it shows again next time */ }
  };
  const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  addEventListener("keydown", onKey, true);
  const button = el.querySelector("button");
  button.addEventListener("click", close);
  button.focus();
}
