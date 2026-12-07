(() => {
  const studio = document.querySelector('[data-nabat-studio]');
  const engine = window.NabatDielineEngine;
  if (!studio || !engine) return;

  let payload = {
    emblemD: '',
    ingredients: [],
    runDefaults: {},
    defaultTagline: 'Thirteen botanicals, steeped slowly for body, breath, and daily ritual.'
  };
  try {
    const raw = document.getElementById('nabat-studio-payload')?.textContent;
    if (raw) payload = JSON.parse(raw);
  } catch {
    // fallback already initialized
  }

  const state = {
    edition: 'paper',
    widthIn: 6.25,
    heightIn: 3.0,
    scale: 'fit',
    pressMode: 'digital-bopp',
    dpi: 600,
    rotationDeg: 0,
    includeBleed: true,
    showTrimGuide: true,
    showSafeGuide: true,
    showGlueGuide: true,
    tagline: payload.defaultTagline,
    runFields: {
      batchNo: payload.runDefaults?.batchNo || 'Batch: NB-01',
      mfgDate: payload.runDefaults?.mfgDate || 'Mfg: 11/2026',
      expDate: payload.runDefaults?.expDate || 'Exp: 11/2028',
      mrpBdt: payload.runDefaults?.mrpBdt || 'MRP ৳220',
      researchCenter: payload.runDefaults?.researchCenter || 'Chittagong Unani Research Center',
      originLine: payload.runDefaults?.originLine || 'OPAAR · Dhaka · opaar.shop',
      glanceLine: payload.runDefaults?.glanceLine || '13 BOTANICALS · HAND-BLENDED · UNANI CRAFT',
      qrUrl: payload.runDefaults?.qrUrl || 'https://opaar.shop/shop/nabat/',
      barcodeDigits: payload.runDefaults?.barcodeDigits || '8906001015012'
    }
  };

  const toast = studio.querySelector('[data-nabat-toast]');
  const paperStage = studio.querySelector('[data-label-stage="paper"]');
  const mossStage = studio.querySelector('[data-label-stage="moss"]');
  const paperHost = studio.querySelector('[data-dieline-svg-host="paper"]');
  const mossHost = studio.querySelector('[data-dieline-svg-host="moss"]');
  const bottleRect = studio.querySelector('[data-bottle-label-rect]');
  const bottleDimText = studio.querySelector('[data-bottle-label-dim]');
  const readoutTrim = studio.querySelector('[data-readout-trim]');
  const readoutPanel = studio.querySelector('[data-readout-panel]');
  const readoutGlue = studio.querySelector('[data-readout-glue]');
  const readoutPx = studio.querySelector('[data-readout-px]');
  const paperBottleImg = studio.querySelector('[data-bottle-base="paper"]');
  const mossBottleImg = studio.querySelector('[data-bottle-base="moss"]');
  const paperBottleCanvas = studio.querySelector('[data-bottle-mockup="paper"]');
  const mossBottleCanvas = studio.querySelector('[data-bottle-mockup="moss"]');
  const rotateSlider = studio.querySelector('[data-rotate-slider]');
  const rotateReadout = studio.querySelector('[data-rotate-readout]');
  const rotatePresets = [...studio.querySelectorAll('[data-rotate-preset]')];

  const qrPreviewHost = studio.querySelector('[data-qr-preview-host]');
  const qrCaptionToggle = studio.querySelector('[data-qr-caption-toggle]');

  let mockupRenderSeq = 0;
  let mockupRafPending = false;

  const angleLabelFor = deg => {
    const d = Math.round(((deg % 360) + 360) % 360);
    if (d <= 28 || d >= 332) return `${d}° · Center Hero`;
    if (d >= 85 && d <= 145) return `${d}° · Right · Dates & QR Code`;
    if (d >= 155 && d <= 205) return `${d}° · Back · 0.25" Glue Seam`;
    if (d >= 215 && d <= 280) return `${d}° · Left · 13-Herb Formula`;
    return `${d}° · Custom Angle`;
  };

  const buildVariantState = (variant, forExport = false) => ({
    variant,
    widthIn: state.widthIn,
    heightIn: state.heightIn,
    pressMode: state.pressMode,
    dpi: state.dpi,
    includeBleed: state.includeBleed,
    showTrimGuide: state.showTrimGuide,
    showSafeGuide: state.showSafeGuide,
    showGlueGuide: state.showGlueGuide,
    tagline: state.tagline,
    runFields: state.runFields,
    emblemD: payload.emblemD,
    ingredients: payload.ingredients,
    forExport
  });

  const scheduleMockupRender = () => {
    if (mockupRafPending) return;
    mockupRafPending = true;
    const trigger = () => {
      mockupRafPending = false;
      const seq = ++mockupRenderSeq;
      const renderPair = async () => {
        if (typeof engine.renderBottleMockup !== 'function') return;
        if (paperBottleCanvas) {
          await engine.renderBottleMockup(paperBottleCanvas, paperBottleImg, {
            ...buildVariantState('paper', true),
            rotationDeg: state.rotationDeg
          });
        }
        if (seq !== mockupRenderSeq) return;
        if (mossBottleCanvas) {
          await engine.renderBottleMockup(mossBottleCanvas, mossBottleImg, {
            ...buildVariantState('moss', true),
            rotationDeg: state.rotationDeg
          });
        }
      };
      renderPair().catch(() => {});
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(trigger);
    } else {
      setTimeout(trigger, 0);
    }
  };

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

  const syncTurntableControls = () => {
    const deg = Math.round(((state.rotationDeg % 360) + 360) % 360);
    if (rotateSlider) rotateSlider.value = String(deg);
    if (rotateReadout) rotateReadout.textContent = angleLabelFor(deg);
    rotatePresets.forEach(btn => {
      const target = Number(btn.getAttribute('data-rotate-preset'));
      btn.setAttribute('aria-pressed', Math.abs(target - deg) <= 4 ? 'true' : 'false');
    });
  };

  const syncUi = () => {
    const m = engine.computeMetrics({
      widthIn: state.widthIn,
      heightIn: state.heightIn,
      dpi: state.dpi,
      includeBleed: state.includeBleed
    });

    if (paperHost) {
      paperHost.innerHTML = engine.buildSvg(buildVariantState('paper', false));
    }
    if (mossHost) {
      mossHost.innerHTML = engine.buildSvg(buildVariantState('moss', false));
    }
    if (qrPreviewHost && typeof engine.buildStandaloneQrSvg === 'function') {
      const includeCaption = qrCaptionToggle ? qrCaptionToggle.checked : true;
      qrPreviewHost.innerHTML = engine.buildStandaloneQrSvg(state.runFields.qrUrl, {
        variant: state.edition === 'moss' ? 'moss' : 'paper',
        includeCaption
      });
    }

    if (paperStage) paperStage.hidden = state.edition === 'moss';
    if (mossStage) mossStage.hidden = state.edition === 'paper';

    if (bottleRect) {
      const bodyHeightPx = 130;
      const labelPx = Math.round((m.heightIn / 3.0) * bodyHeightPx);
      const yTop = Math.round(68 + (bodyHeightPx - labelPx) / 2);
      bottleRect.setAttribute('y', String(yTop));
      bottleRect.setAttribute('height', String(labelPx));
    }
    if (bottleDimText) {
      bottleDimText.textContent = `${m.widthIn.toFixed(2)}" × ${m.heightIn.toFixed(2)}"`;
    }
    if (readoutTrim) {
      readoutTrim.textContent = `${m.widthIn.toFixed(2)}" × ${m.heightIn.toFixed(2)}" (${m.trimMmW} × ${m.trimMmH} mm)`;
    }
    if (readoutPanel) {
      readoutPanel.textContent = `3 × ${m.panelIn.toFixed(2)}" (${m.panelMm} mm)`;
    }
    if (readoutGlue) {
      readoutGlue.textContent = `${m.glueIn.toFixed(2)}" (${m.glueMm} mm) seam`;
    }
    if (readoutPx) {
      readoutPx.textContent = `${m.pxW} × ${m.pxH} px (${m.dpi} DPI)`;
    }

    const bleedNote = state.includeBleed ? '+2 mm bleed' : 'trim only';
    studio.querySelectorAll('[data-stage-dims]').forEach(el => {
      el.textContent = `${m.widthIn.toFixed(2)}" × ${m.heightIn.toFixed(2)}" (${m.trimMmW} × ${m.trimMmH} mm) · 3 × ${m.panelIn.toFixed(2)}" panels + ${m.glueIn.toFixed(2)}" glue seam · ${bleedNote} · ${m.dpi} DPI: ${m.pxW} × ${m.pxH} px`;
    });

    studio.querySelectorAll('[data-mockup-spec]').forEach(el => {
      el.textContent = `${m.widthIn.toFixed(2)}" × ${m.heightIn.toFixed(2)}" · 3-Panel Wrap`;
    });

    studio.querySelectorAll('[data-download-png]').forEach(btn => {
      btn.textContent = `Download PNG (${m.dpi} DPI)`;
    });
    studio.querySelectorAll('[data-download-jpg]').forEach(btn => {
      btn.textContent = `Download JPEG (${m.dpi} DPI)`;
    });

    syncTurntableControls();
    scheduleMockupRender();
  };

  const bindSegmented = (attr, key, onChange) => {
    const buttons = [...studio.querySelectorAll(`[${attr}]`)];
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute(attr);
        if (!val) return;
        buttons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        state[key] = (key === 'widthIn' || key === 'heightIn' || key === 'dpi') ? Number(val) : val;
        if (onChange) onChange(state[key]);
        syncUi();
      });
    });
  };

  bindSegmented('data-surface-choice', 'edition', val => {
    announce(`Showing ${val === 'split' ? 'both Warm Ivory Flagship and Moss Nocturne' : val === 'paper' ? 'Warm Ivory Flagship 3-panel label' : 'Moss Nocturne companion label'}.`);
  });

  bindSegmented('data-width-choice', 'widthIn', val => {
    announce(`Updated wrap width to ${val.toFixed(2)}" (3 equal panels + right glue seam).`);
  });

  bindSegmented('data-height-choice', 'heightIn', val => {
    announce(`Updated label height to ${val.toFixed(2)}" along the 3.00" bottle body.`);
  });

  bindSegmented('data-scale-choice', 'scale', val => {
    studio.setAttribute('data-scale', val);
    announce(val === 'actual' ? `Scaled to true ${state.widthIn.toFixed(2)}" × ${state.heightIn.toFixed(2)}" physical size at 100% browser zoom.` : 'Scaled to Studio Fit.');
  });

  bindSegmented('data-press-choice', 'pressMode', val => {
    announce(`Previewing ${val === 'hot-foil' ? 'Antique Gold Hot-Foil finish spec' : 'Digital Matte BOPP CMYK ink finish'}.`);
  });

  bindSegmented('data-dpi-choice', 'dpi', val => {
    announce(`Raster PNG and JPEG export set to ${val} DPI.`);
  });

  studio.querySelectorAll('[data-guide-toggle]').forEach(cb => {
    cb.addEventListener('change', () => {
      const target = cb.getAttribute('data-guide-toggle');
      if (target === 'trim') state.showTrimGuide = cb.checked;
      if (target === 'safe') state.showSafeGuide = cb.checked;
      if (target === 'glue') state.showGlueGuide = cb.checked;
      syncUi();
      announce('Updated non-printing press overlay guides.');
    });
  });

  const bleedToggle = studio.querySelector('[data-export-bleed]');
  if (bleedToggle) {
    bleedToggle.addEventListener('change', () => {
      state.includeBleed = bleedToggle.checked;
      syncUi();
      announce(state.includeBleed ? 'Downloads will include 2 mm bleed and crop marks.' : 'Downloads set to exact trim size.');
    });
  }

  studio.querySelectorAll('[data-run-field]').forEach(input => {
    input.addEventListener('input', () => {
      const field = input.getAttribute('data-run-field');
      if (!field) return;
      state.runFields[field] = input.value;
      syncUi();
    });
  });

  const taglineButtons = [...studio.querySelectorAll('[data-tagline-choice]')];
  taglineButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      state.tagline = btn.getAttribute('data-tagline-text') || state.tagline;
      taglineButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      syncUi();
      announce('Updated front bottle signature tagline across live SVG and PNG/JPEG exports.');
    });
  });

  studio.querySelectorAll('[data-download-svg]').forEach(btn => {
    btn.addEventListener('click', () => {
      const variant = btn.getAttribute('data-download-svg') || 'paper';
      const svgMarkup = engine.buildSvg(buildVariantState(variant, true));
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const filename = `opaar-nabat-${variant}-${state.widthIn.toFixed(2)}x${state.heightIn.toFixed(2)}in.svg`;
      triggerBlobDownload(blob, filename);
      announce(`Downloaded Vector SVG (${filename}).`);
    });
  });

  const exportRaster = async (variant, format) => {
    const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
    const ext = format === 'jpg' ? 'jpg' : 'png';
    const canvas = document.createElement('canvas');
    announce(`Rendering ${state.dpi} DPI ${ext.toUpperCase()} artwork...`);
    try {
      const metrics = await engine.renderToCanvas(canvas, buildVariantState(variant, true));
      canvas.toBlob(blob => {
        if (!blob) {
          announce(`Could not encode ${ext.toUpperCase()} file in this browser.`);
          return;
        }
        const filename = `opaar-nabat-${variant}-${metrics.widthIn.toFixed(2)}x${metrics.heightIn.toFixed(2)}in-${metrics.dpi}dpi.${ext}`;
        triggerBlobDownload(blob, filename);
        announce(`Downloaded ${metrics.dpi} DPI ${ext.toUpperCase()} (${metrics.pxW} × ${metrics.pxH} px) — ${filename}.`);
      }, mime, format === 'jpg' ? 0.98 : undefined);
    } catch {
      announce(`Export failed for ${ext.toUpperCase()}; try Vector SVG export.`);
    }
  };

  studio.querySelectorAll('[data-download-png]').forEach(btn => {
    btn.addEventListener('click', () => exportRaster(btn.getAttribute('data-download-png') || 'paper', 'png'));
  });

  studio.querySelectorAll('[data-download-jpg]').forEach(btn => {
    btn.addEventListener('click', () => exportRaster(btn.getAttribute('data-download-jpg') || 'paper', 'jpg'));
  });

  if (qrCaptionToggle) {
    qrCaptionToggle.addEventListener('change', () => {
      syncUi();
      announce(qrCaptionToggle.checked ? 'Standalone QR includes OPAAR caption.' : 'Standalone QR set to matrix only.');
    });
  }

  studio.querySelectorAll('[data-download-qr-svg]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (typeof engine.buildStandaloneQrSvg !== 'function') return;
      const includeCaption = qrCaptionToggle ? qrCaptionToggle.checked : true;
      const svgMarkup = engine.buildStandaloneQrSvg(state.runFields.qrUrl, { includeCaption });
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const filename = 'opaar-nabat-qr-code.svg';
      triggerBlobDownload(blob, filename);
      announce(`Downloaded Standalone QR SVG (${filename}).`);
    });
  });

  studio.querySelectorAll('[data-download-qr-png]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (typeof engine.renderStandaloneQrCanvas !== 'function') return;
      const includeCaption = qrCaptionToggle ? qrCaptionToggle.checked : true;
      const canvas = document.createElement('canvas');
      announce('Rendering 1200 px standalone QR PNG...');
      try {
        const info = await engine.renderStandaloneQrCanvas(canvas, state.runFields.qrUrl, {
          sizePx: 1200,
          includeCaption
        });
        canvas.toBlob(blob => {
          if (!blob) {
            announce('Could not encode standalone QR PNG in this browser.');
            return;
          }
          const filename = 'opaar-nabat-qr-code.png';
          triggerBlobDownload(blob, filename);
          announce(`Downloaded Standalone QR PNG (${info.width} × ${info.height} px) — ${filename}.`);
        }, 'image/png');
      } catch {
        announce('QR PNG export failed; try Standalone QR SVG download.');
      }
    });
  });

  const leafletFilterButtons = [...studio.querySelectorAll('[data-leaflet-filter]')];
  const leafletCards = [...studio.querySelectorAll('[data-leaflet-card]')];
  leafletFilterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-leaflet-filter');
      leafletFilterButtons.forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      let shown = 0;
      leafletCards.forEach(card => {
        const group = card.getAttribute('data-group');
        const hasCaution = card.getAttribute('data-has-caution') === 'true';
        const match = filter === 'all'
          || (filter === 'cautions' && hasCaution)
          || group === filter
          || (filter === 'internal' && (group === 'respiratory' || group === 'oral'));
        card.hidden = !match;
        if (match) shown += 1;
      });
      announce(`Showing ${shown} folded leaflet ${shown === 1 ? 'panel' : 'panels'}.`);
    });
  });

  studio.querySelectorAll('[data-print-sheet]').forEach(btn => {
    btn.addEventListener('click', () => window.print());
  });

  const copyText = async (text, label) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      announce(`Copied ${label} to clipboard.`);
    } catch {
      announce(`Copy failed automatically; select the text for ${label} manually.`);
    }
  };

  studio.querySelectorAll('[data-copy-text]').forEach(btn => {
    btn.addEventListener('click', () => {
      copyText(btn.getAttribute('data-copy-text') || '', btn.getAttribute('data-copy-label') || 'specification');
    });
  });

  const setRotation = (deg, shouldAnnounce = false) => {
    state.rotationDeg = ((Number(deg) || 0) % 360 + 360) % 360;
    syncTurntableControls();
    scheduleMockupRender();
    if (shouldAnnounce) {
      announce(`Rotated both 15 mL bottle mockups to ${angleLabelFor(state.rotationDeg)}.`);
    }
  };

  rotatePresets.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-rotate-preset'));
      if (Number.isFinite(target)) setRotation(target, true);
    });
  });

  if (rotateSlider) {
    rotateSlider.addEventListener('input', () => {
      setRotation(Number(rotateSlider.value), false);
    });
  }

  studio.querySelectorAll('[data-mockup-drag]').forEach(surface => {
    let dragging = false;
    let startX = 0;
    let startDeg = 0;

    surface.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      startX = e.clientX;
      startDeg = state.rotationDeg;
      surface.classList.add('is-dragging');
      if (surface.setPointerCapture) surface.setPointerCapture(e.pointerId);
    });

    surface.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      setRotation(startDeg - dx * 0.65, false);
    });

    const endDrag = e => {
      if (!dragging) return;
      dragging = false;
      surface.classList.remove('is-dragging');
      if (surface.releasePointerCapture && surface.hasPointerCapture?.(e.pointerId)) {
        surface.releasePointerCapture(e.pointerId);
      }
    };
    surface.addEventListener('pointerup', endDrag);
    surface.addEventListener('pointercancel', endDrag);
  });

  [paperBottleImg, mossBottleImg].forEach(img => {
    if (!img) return;
    img.addEventListener('load', () => scheduleMockupRender());
    img.addEventListener('error', () => scheduleMockupRender());
  });

  studio.querySelectorAll('[data-download-mockup]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const variant = btn.getAttribute('data-download-mockup') === 'moss' ? 'moss' : 'paper';
      const canvas = variant === 'moss' ? mossBottleCanvas : paperBottleCanvas;
      const img = variant === 'moss' ? mossBottleImg : paperBottleImg;
      if (!canvas) return;
      if (typeof engine.renderBottleMockup === 'function') {
        await engine.renderBottleMockup(canvas, img, {
          ...buildVariantState(variant, true),
          rotationDeg: state.rotationDeg
        });
      }
      canvas.toBlob(blob => {
        if (!blob) {
          announce('Could not encode bottle mockup PNG in this browser.');
          return;
        }
        const deg = Math.round(((state.rotationDeg % 360) + 360) % 360);
        const filename = `opaar-nabat-bottle-${variant}-${state.widthIn.toFixed(2)}x${state.heightIn.toFixed(2)}in-${deg}deg.png`;
        triggerBlobDownload(blob, filename);
        announce(`Saved live 15 mL bottle mockup PNG (${filename}).`);
      }, 'image/png');
    });
  });

  studio.querySelectorAll('[data-copy-prompt]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-copy-prompt');
      const pre = targetId ? document.getElementById(targetId) : null;
      if (pre) copyText(pre.textContent || '', btn.getAttribute('data-copy-label') || 'design prompt');
    });
  });

  syncUi();
})();
