/**
 * @file js/widget-builder.js
 * @description Generador interactivo de código <iframe> para incrustar cualquier emisora
 * de TuneIn Cinema & Jazz en blogs, webs personales o páginas de Notion.
 */

document.addEventListener('DOMContentLoaded', () => {
  if (typeof STATIONS === 'undefined') return;

  const stationSelect = document.getElementById('widget-station-select');
  const langSelect = document.getElementById('widget-lang-select');
  const previewFrame = document.getElementById('widget-preview-iframe');
  const codeBox = document.getElementById('widget-embed-code');
  const copyBtn = document.getElementById('widget-copy-btn');

  if (!stationSelect || !previewFrame || !codeBox) return;

  const pageLang = document.documentElement.lang === 'en' ? 'en' : 'es';
  const params = new URLSearchParams(window.location.search);
  const initialStation = params.get('station') || 'movies-on-radio';

  // Poblar desplegable con las 19 emisoras
  STATIONS.forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st.id;
    opt.textContent = `${st.name} (${st.dial})`;
    stationSelect.appendChild(opt);
  });

  if (STATIONS.some((s) => s.id === initialStation)) {
    stationSelect.value = initialStation;
  }
  if (langSelect) {
    langSelect.value = pageLang;
  }

  function updateWidget() {
    const stId = stationSelect.value || 'movies-on-radio';
    const lang = langSelect ? langSelect.value : pageLang;
    const st = STATIONS.find((s) => s.id === stId) || STATIONS[0];
    const embedUrl = `https://tunein-cinema-jazz.vercel.app/embed.html?station=${encodeURIComponent(st.id)}&lang=${lang}`;

    // Actualizar vista previa local usando ruta relativa para funcionar también en desarrollo
    previewFrame.src = `/embed.html?station=${encodeURIComponent(st.id)}&lang=${lang}`;

    const snippet = `<iframe src="${embedUrl}" title="${st.name} — TuneIn Cinema & Jazz" width="100%" height="112" style="border:0;border-radius:14px;overflow:hidden;max-width:680px;" loading="lazy" allow="autoplay"></iframe>`;
    codeBox.value = snippet;
  }

  stationSelect.addEventListener('change', updateWidget);
  if (langSelect) langSelect.addEventListener('change', updateWidget);

  if (copyBtn) {
    const defaultLabel = copyBtn.textContent;
    let resetTimer = null;

    copyBtn.addEventListener('click', async () => {
      let ok = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(codeBox.value);
          ok = true;
        } catch (_) {}
      }
      if (!ok) {
        codeBox.select();
        try {
          ok = document.execCommand('copy');
        } catch (_) {}
      }
      if (ok) {
        copyBtn.textContent = pageLang === 'en' ? '✓ Embed Code Copied!' : '✓ ¡Código Copiado!';
        copyBtn.classList.add('is-copied');
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyBtn.textContent = defaultLabel;
          copyBtn.classList.remove('is-copied');
        }, 2500);
      }
    });
  }

  updateWidget();
});
