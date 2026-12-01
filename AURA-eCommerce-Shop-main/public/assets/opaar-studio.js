(() => {
  const studio = document.querySelector('[data-opaar-studio]');
  const engine = window.OpaarLockupEngine;
  if (!studio || !engine) return;

  let payload = null;
  try {
    const raw = document.getElementById('opaar-studio-payload')?.textContent;
    if (raw) payload = JSON.parse(raw);
  } catch {
    return;
  }
  if (!payload?.markHref) return;

  const state = {
    layout: 'horizontal',
    surface: 'both',
    inkMode: 'flagship',
    tracking: engine.DEFAULT_TRACKING,
    pngWidthPx: 2400
  };

  let hdMarkImgPromise = null;
  const loadHdMarkImage = () => {
    if (hdMarkImgPromise) return hdMarkImgPromise;
    hdMarkImgPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not load Antique Gold symbol artwork.'));
      img.src = payload.markHdHref || payload.markHref;
    });
    return hdMarkImgPromise;
  };

  const toast = studio.querySelector('[data-opaar-toast]');
  const trackingSlider = studio.querySelector('[data-tracking-slider]');
  const trackingReadout = studio.querySelector('[data-tracking-readout]');
  const trackingPresets = [...studio.querySelectorAll('[data-tracking-preset]')];

  const announce = msg => {
    if (toast) toast.textContent = msg;
  };

  const triggerBlobDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const textHexFor = key => {
    if (key === 'gold' || state.inkMode === 'gold') return '#C5AD70';
    if (key === 'paper') {
      return state.inkMode === 'sage' ? '#55632A' : '#2F332B';
    }
    if (state.inkMode === 'ivory') return '#F4F2EE';
    if (state.inkMode === 'sage') return '#D0D3C4';
    return '#FFFFFF';
  };

  const syncUi = () => {
    studio.setAttribute('data-surface-filter', state.surface);
    studio.setAttribute('data-layout-mode', state.layout);

    const specMoss = engine.buildLockupSpec({
      layout: state.layout,
      textColor: textHexFor('moss'),
      tracking: state.tracking,
      markHref: payload.markHref,
      title: 'OPAAR on Moss Nocturne'
    });
    const specPaper = engine.buildLockupSpec({
      layout: state.layout,
      textColor: textHexFor('paper'),
      tracking: state.tracking,
      markHref: payload.markHref,
      title: 'OPAAR on Warm Paper'
    });
    const specGold = engine.buildLockupSpec({
      layout: state.layout,
      textColor: '#C5AD70',
      tracking: state.tracking,
      markHref: payload.markHref,
      title: 'OPAAR Antique Gold Foil'
    });

    const stageMap = {
      moss: specMoss.svg,
      paper: specPaper.svg,
      gold: specGold.svg,
      'sim-moss': engine.buildLockupSpec({
        layout: 'horizontal',
        textColor: textHexFor('moss'),
        tracking: state.tracking,
        markHref: payload.markHref,
        title: 'OPAAR header dark preview'
      }).svg,
      'sim-paper': engine.buildLockupSpec({
        layout: 'horizontal',
        textColor: textHexFor('paper'),
        tracking: state.tracking,
        markHref: payload.markHref,
        title: 'OPAAR header paper preview'
      }).svg
    };
    Object.entries(stageMap).forEach(([key, svg]) => {
      const host = studio.querySelector(`[data-opaar-stage="${key}"]`);
      if (host) host.innerHTML = svg;
    });

    const scaleMap = {
      'moss-34': specMoss.svg,
      'moss-28': specMoss.svg,
      'paper-34': specPaper.svg,
      'paper-28': specPaper.svg
    };
    Object.entries(scaleMap).forEach(([key, svg]) => {
      const host = studio.querySelector(`[data-opaar-scale="${key}"]`);
      if (host) host.innerHTML = svg;
    });

    const dimsText = `${specMoss.width} × ${specMoss.height}`;
    if (trackingSlider) trackingSlider.value = String(state.tracking);
    if (trackingReadout) trackingReadout.textContent = `+${state.tracking} u · ${dimsText}`;

    const layoutTitle = state.layout === 'stacked'
      ? 'Stacked Crest'
      : (state.layout === 'wordmark' ? 'Wordmark Only' : '1.5× Emblem + Wordmark');

    studio.querySelectorAll('[data-opaar-dim-label]').forEach((el, idx) => {
      if (idx === 0) {
        el.textContent = `OPAAR · ${layoutTitle} · ${textHexFor('moss')} (${dimsText})`;
      } else if (idx === 1) {
        el.textContent = `OPAAR · ${layoutTitle} · ${textHexFor('paper')} (${dimsText})`;
      } else {
        el.textContent = `All Antique Gold · ${layoutTitle} (${dimsText})`;
      }
    });

    trackingPresets.forEach(btn => {
      const target = Number(btn.getAttribute('data-tracking-preset'));
      btn.setAttribute('aria-pressed', Math.abs(target - state.tracking) <= 5 ? 'true' : 'false');
    });

    studio.querySelectorAll('[data-download-png]').forEach(btn => {
      btn.textContent = `Download HD PNG (${state.pngWidthPx} px)`;
    });
  };

  const bindSegmented = (attr, onPick) => {
    const buttons = [...studio.querySelectorAll(`[${attr}]`)];
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute(attr);
        if (!val) return;
        buttons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        onPick(val);
        syncUi();
      });
    });
  };

  bindSegmented('data-layout-choice', val => {
    state.layout = val;
    announce(`Switched lockup layout to ${val === 'stacked' ? 'Stacked Crest' : (val === 'wordmark' ? 'Wordmark Only' : '1.5× Symbol + OPAAR')}.`);
  });

  bindSegmented('data-surface-choice', val => {
    state.surface = val;
    announce(`Showing ${val === 'both' ? 'all editions' : `${val} edition`}.`);
  });

  bindSegmented('data-ink-choice', val => {
    state.inkMode = val;
    const labels = {
      flagship: 'Pure White (#FFFFFF) on Moss / Deep Moss (#2F332B) on Paper',
      ivory: 'Warm Ivory (#F4F2EE) off-white on Moss / Deep Moss (#2F332B) on Paper',
      sage: 'Sage Mist (#D0D3C4) on Moss / Herbarium (#55632A) on Paper',
      gold: 'All Antique Gold (#C5AD70)'
    };
    announce(`Wordmark ink set to ${labels[val] || labels.flagship}.`);
  });

  bindSegmented('data-width-choice', val => {
    state.pngWidthPx = Number(val) || 2400;
    announce(`HD transparent PNG export width set to ${state.pngWidthPx} px.`);
  });

  trackingPresets.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-tracking-preset'));
      if (!Number.isFinite(target)) return;
      state.tracking = target;
      syncUi();
      announce(`Letter tracking set to +${target} units.`);
    });
  });

  if (trackingSlider) {
    trackingSlider.addEventListener('input', () => {
      state.tracking = Number(trackingSlider.value) || engine.DEFAULT_TRACKING;
      syncUi();
    });
  }

  studio.querySelectorAll('[data-download-svg]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-download-svg') || 'moss';
      const spec = engine.buildLockupSpec({
        layout: state.layout,
        textColor: textHexFor(key),
        tracking: state.tracking,
        markHref: payload.markDataUri || payload.markHref,
        title: `OPAAR (${key}, ${state.layout})`
      });
      const filename = `opaar-${state.layout}-${key}.svg`;
      triggerBlobDownload(new Blob([spec.svg], { type: 'image/svg+xml;charset=utf-8' }), filename);
      announce(`Downloaded crisp self-contained SVG (${filename}).`);
    });
  });

  studio.querySelectorAll('[data-download-png]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const key = btn.getAttribute('data-download-png') || 'moss';
      try {
        const markImage = await loadHdMarkImage();
        const canvas = document.createElement('canvas');
        const res = engine.renderPngCanvas(canvas, markImage, {
          layout: state.layout,
          textColor: textHexFor(key),
          tracking: state.tracking,
          targetWidthPx: state.pngWidthPx
        });
        if (!res) return;
        canvas.toBlob(blob => {
          if (!blob) {
            announce('Could not encode transparent PNG in this browser.');
            return;
          }
          const filename = `opaar-${state.layout}-${key}-${res.widthPx}w.png`;
          triggerBlobDownload(blob, filename);
          announce(`Downloaded transparent HD PNG (${res.widthPx} × ${res.heightPx} px) — ${filename}.`);
        }, 'image/png');
      } catch (err) {
        announce(err instanceof Error ? err.message : 'Unable to export PNG.');
      }
    });
  });

  syncUi();
})();
