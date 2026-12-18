// The map lives at hamiltonlocal.nz/play/waikato/: the way back to the site, and a short Chinese guide for its Chinese
// readers, because the map itself is in English only.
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
  const link = document.getElementById("site-link");
  if (link) link.href = `/?lang=${zh ? "zh" : "en"}`;

  const el = document.getElementById("intro-zh");
  if (!el || !zh || seen) return;
  el.innerHTML = `<h2 id="intro-zh-title">怀卡托大地图</h2>
    <p>把真实的怀卡托画成策略游戏的样子。地图是英文的，这样看：</p>
    <ul>
      <li><b>点城镇牌</b>：看这个镇的人口、收入和产业</li>
      <li><b>点顶栏的数字</b>：看各区、各镇排名</li>
      <li><b>点右下角 Overlays</b>：给地图换颜色，看森林、农田等分布</li>
    </ul>
    <p class="muted">各镇数字来自 2023 年人口普查；城镇和区的 GDP 是估算。</p>
    <button type="button" class="btn">开始看</button>`;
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
