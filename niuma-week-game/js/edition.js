// 画风与配色分别记录。切换只改表现层，不重建事件或写入游戏进度。
window.Edition = (() => {
  const key = "niuma_edition";
  const root = document.documentElement;
  const formalSheet = document.getElementById("formal-css");
  const roughSheet = document.getElementById("rough-css");
  const isRough = () => root.dataset.edition === "rough";
  const label = () => isRough() ? "粗糙" : "正式";

  function updateControl(button) {
    const next = isRough() ? "正式" : "粗糙";
    button.querySelector(".edition-name").textContent = label();
    button.setAttribute("aria-label", `当前画风为${label()}版，切换到${next}版`);
    button.title = `切换到${next}版`;
  }

  function updatePage() {
    document.querySelectorAll("[data-switch-edition]").forEach(updateControl);
    const bag = document.getElementById("side-toggle");
    if (bag) {
      const settings = document.getElementById("btn-settings");
      if (isRough()) document.getElementById("event-panel").append(bag);
      else settings.before(bag);
    }
  }

  function apply(value) {
    const rough = value === "rough";
    root.dataset.edition = rough ? "rough" : "formal";
    formalSheet.media = rough ? "not all" : "all";
    roughSheet.media = rough ? "all" : "not all";
    window.Theme.apply(window.Theme.current(), false);
    updatePage();
  }

  function toggle() {
    apply(isRough() ? "formal" : "rough");
    try { localStorage.setItem(key, root.dataset.edition); }
    catch { window.App.miniToast("浏览器未保存偏好，本页已切换"); }
  }

  function bind(button) {
    updateControl(button);
    button.addEventListener("click", toggle);
  }

  let saved;
  try { saved = localStorage.getItem(key); } catch { /* 仍可在本页切换 */ }
  apply(saved);
  document.addEventListener("DOMContentLoaded", () => {
    updatePage();
    bind(document.getElementById("btn-edition"));
  });
  window.addEventListener("storage", e => {
    if (e.key === key || e.key === null) apply(e.newValue);
  });
  return { isRough, bind };
})();
