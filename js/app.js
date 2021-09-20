/**
 * app.js - Controlador de la interfaz web de SpectralDiff / SpectralDiff Browser Workbench Controller
 * Conduce el análisis STFT sintético, gráficos sincronizados, lecturas de correlación cruzada,
 * exportación de informes, idioma ES/EN y tema Sistema/Oscuro/Claro.
 */

document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  var engine = window.SpectralEngine;
  if (!engine) {
    console.error('SpectralEngine not loaded.');
    return;
  }

  var THEME_STORAGE_KEY = 'spectraldiff-theme';
  var LANG_STORAGE_KEY = 'spectraldiff-lang';
  var FFT_SIZE = 512;
  var HOP_SIZE = 128;

  var I18N = {
    es: {
      subtitle: 'Comparador de espectro de audio STFT y analizador de corte espectral',
      headerSource: 'Código en GitHub',
      langGroupAria: 'Idioma',
      langLabel: 'Idioma:',
      themeGroupAria: 'Tema de color',
      themeLabel: 'Tema:',
      themeSystem: 'Sistema',
      themeDark: 'Oscuro',
      themeLight: 'Claro',
      sidebarAria: 'Controles y mediciones',
      signalPairLegend: 'Par de señales de prueba (A vs B)',
      presetLabel: 'Caso sintético de referencia',
      presetMp3: 'MP3 128 kbps — corte abrupto en 16 kHz (48 kHz)',
      presetUpsample: 'CD remuestreado en contenedor 96 kHz — límite 22 kHz',
      presetEq: 'EQ high-shelf (+4 dB > 10 kHz) + zumbido de 50 Hz',
      presetClip: 'Limitador con recorte duro (dispersión armónica)',
      presetClean: 'Copia sin pérdida idéntica (referencia nula)',
      paramWindow: 'Ventana',
      paramHop: 'Salto (75% solap.)',
      paramBin: 'Resolución (Δf)',
      paramWinDur: 'Duración ventana (T)',
      headingMeasurements: 'Parámetros medidos',
      rowSampleRate: 'Frec. muestreo (f<sub>s</sub>)',
      rowNyquist: 'Nyquist (f<sub>s</sub> / 2)',
      rowEffBw: 'Ancho de banda efectivo',
      rowCutoff: 'Corte detectado',
      rowCutoffPers: 'Persistencia del corte',
      rowAlignLag: 'Retardo alineación (τ*)',
      rowAlignGain: 'Delta de ganancia RMS',
      rowAlignPol: 'Polaridad de señal',
      sectionsNavAria: 'Secciones del documento',
      headingSections: 'Secciones',
      navEvidence: 'Evidencia diagnóstica',
      navSpectrograms: 'Espectrogramas (A, B, B − A)',
      navInspector: 'Corte FFT instantáneo',
      navAlignment: 'Alineación por correlación cruzada',
      navReport: 'Informe técnico y exportación',
      navDesktop: 'Aplicación de escritorio',
      sec1Title: '1. Evidencia diagnóstica',
      sec2Title: '2. Espectrogramas y diferencia espectral',
      btnUnlock: 'Liberar',
      captionSpecA: '<strong>Referencia (A)</strong> — Fuente sin procesar · Escala Magma (−100 a −10 dBFS)',
      ariaSpecA: 'Espectrograma de referencia A',
      captionSpecB: '<strong>Objetivo (B)</strong> — Señal analizada · Magma (−100 a −10 dBFS)',
      ariaSpecB: 'Espectrograma objetivo B',
      captionSpecDiff: '<strong>Diferencia (B − A)</strong> — Azul: −24 dB · Neutro: 0 dB · Rojo: +24 dB',
      ariaSpecDiff: 'Espectrograma de diferencia B menos A',
      sec3Title: '3. Corte FFT instantáneo',
      ariaInspector: 'Comparación de magnitud FFT instantánea entre A y B',
      ariaReadoutTable: 'Lectura espectral en el cursor',
      colTimeFrame: 'Tiempo (trama)',
      colFreq: 'Frecuencia',
      colRefA: 'Referencia (A)',
      colTgtB: 'Objetivo (B)',
      colDelta: 'Delta (B − A)',
      methodNoteDelta: '<strong>Lectura de Δ(t, f):</strong> Se define como <code>Δ(t, f) = L<sub>B</sub>(t, f) − L<sub>A</sub>(t, f)</code> en dB. Una diferencia sostenida <code>≤ −60 dB</code> por encima de una frecuencia fija es compatible con un filtro pasa-bajos abrupto o truncamiento de un códec con pérdida; las diferencias positivas en bandas altas reflejan ecualización tipo shelf o distorsión armónica no lineal.',
      sec4Title: '4. Alineación temporal y de ganancia por correlación cruzada',
      sec4Note: 'Retardo en el dominio del tiempo, relación RMS y verificación de polaridad',
      ariaAlignTable: 'Mediciones de alineación',
      colEstLag: 'Retardo estimado (τ*)',
      colTimeOffset: 'Desplazamiento temporal',
      colRmsGain: 'Diferencia de ganancia RMS',
      colPolarity: 'Polaridad detectada',
      colSearchWin: 'Ventana de búsqueda',
      searchWindowVal: '±400 muestras (tramo de 0.5 s)',
      ariaFormula: 'Fórmula de correlación cruzada discreta',
      methodNoteAlign: 'Antes de comparar espectros o calcular un residuo temporal, la señal objetivo <var>B</var> se contrasta contra la referencia <var>A</var> mediante correlación cruzada discreta. El pico de retardo <var>τ*</var> detecta retardos fijos de inicialización de códecs (como el retardo de 576 muestras del codificador MP3), inversión de polaridad (giro de fase de 180°) y diferencias de nivel RMS.',
      sec5Title: '5. Informe técnico y exportación',
      btnCopyReport: 'Copiar Markdown',
      btnCopied: 'Copiado',
      btnExportMd: 'Descargar .md',
      btnExportJson: 'Descargar .json',
      reportAreaLabel: 'Informe técnico generado',
      sec6Title: '6. Aplicación de escritorio (archivos de audio locales)',
      desktopNote: 'Este banco de trabajo en navegador ejecuta el motor STFT autónomo en JavaScript (<code>js/spectral-engine.js</code>) completamente sin conexión sobre pares sintéticos deterministas. Para inspeccionar grabaciones locales WAV, FLAC, MP3, OGG o AIFF directamente desde disco con gráficos multirresolución en PyQtGraph y pruebas de anulación de residuo, ejecutá la aplicación de escritorio en Python desde el repositorio:',
      footerPrimary: '<strong>SpectralDiff</strong> — Código original, pruebas, archivos sintéticos, documentación e interfaz web dedicados al <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">Dominio Público (CC0 1.0 Universal)</a>. Ver <a href="LICENSE">LICENSE</a>.',
      footerMeta: 'Todos los cálculos se ejecutan localmente en el navegador sin solicitudes de red externas. Las dependencias Python externas del cliente de escritorio (NumPy, SciPy, SoundFile/libsndfile, Librosa, PyQt6, PyQtGraph, colorcet) conservan sus respectivas licencias.',
      cursorLive: 'Cursor: seguimiento libre (clic en cualquier gráfico para fijar)',
      cursorLockedPrefix: 'Cursor fijado en t = ',
      sliceMetaFrame: 'Trama #',
      sliceMetaAt: ' en t = ',
      sliceMetaCursor: ' s · cursor en ',
      none: 'Ninguno',
      samplesShort: 'mstr',
      samplesLong: 'muestras',
      polNormal: '+1 (Normal)',
      polInverted: '−1 (Invertida 180°)',
      polInvertedPlain: '-1 (Invertida)',
      legendRef: 'Referencia (A)',
      legendTgt: 'Objetivo (B)',
      methodLimitation: 'Nota metodológica: la detección de corte compara la energía media y por trama frente a un piso de −85 dBFS; la evidencia espectral por sí sola no prueba con certeza el origen del códec.'
    },
    en: {
      subtitle: 'STFT audio spectrum comparator and cutoff analyzer',
      headerSource: 'Source on GitHub',
      langGroupAria: 'Language',
      langLabel: 'Language:',
      themeGroupAria: 'Color theme',
      themeLabel: 'Theme:',
      themeSystem: 'System',
      themeDark: 'Dark',
      themeLight: 'Light',
      sidebarAria: 'Controls and measurements',
      signalPairLegend: 'Test signal pair (A vs B)',
      presetLabel: 'Synthetic benchmark case',
      presetMp3: 'MP3 128 kbps — 16 kHz brickwall cutoff (48 kHz)',
      presetUpsample: 'Upsampled CD in 96 kHz container — 22 kHz limit',
      presetEq: 'High-shelf EQ (+4 dB > 10 kHz) + 50 Hz hum',
      presetClip: 'Hard-clipped limiter (harmonic splatter)',
      presetClean: 'Identical lossless copy (null baseline)',
      paramWindow: 'Window',
      paramHop: 'Hop (75% ovlp)',
      paramBin: 'Freq. bin (Δf)',
      paramWinDur: 'Window length (T)',
      headingMeasurements: 'Measured parameters',
      rowSampleRate: 'Sample rate (f<sub>s</sub>)',
      rowNyquist: 'Nyquist (f<sub>s</sub> / 2)',
      rowEffBw: 'Effective bandwidth',
      rowCutoff: 'Detected cutoff',
      rowCutoffPers: 'Cutoff persistence',
      rowAlignLag: 'Align lag (τ*)',
      rowAlignGain: 'RMS gain delta',
      rowAlignPol: 'Signal polarity',
      sectionsNavAria: 'Document sections',
      headingSections: 'Sections',
      navEvidence: 'Diagnostic evidence',
      navSpectrograms: 'Spectrograms (A, B, B − A)',
      navInspector: 'Instantaneous FFT slice',
      navAlignment: 'Cross-correlation alignment',
      navReport: 'Technical report & export',
      navDesktop: 'Desktop application',
      sec1Title: '1. Diagnostic evidence',
      sec2Title: '2. Spectrograms and spectral difference',
      btnUnlock: 'Unlock',
      captionSpecA: '<strong>Reference (A)</strong> — Unprocessed source · Magma intensity scale (−100 to −10 dBFS)',
      ariaSpecA: 'Reference spectrogram A',
      captionSpecB: '<strong>Target (B)</strong> — Investigated signal · Magma (−100 to −10 dBFS)',
      ariaSpecB: 'Target spectrogram B',
      captionSpecDiff: '<strong>Difference (B − A)</strong> — Blue: −24 dB · Neutral: 0 dB · Red: +24 dB',
      ariaSpecDiff: 'Difference spectrogram B minus A',
      sec3Title: '3. Instantaneous FFT slice',
      ariaInspector: 'Instantaneous FFT magnitude comparison between A and B',
      ariaReadoutTable: 'Crosshair spectral readout',
      colTimeFrame: 'Time (frame)',
      colFreq: 'Frequency',
      colRefA: 'Reference (A)',
      colTgtB: 'Target (B)',
      colDelta: 'Delta (B − A)',
      methodNoteDelta: '<strong>Reading Δ(t, f):</strong> Defined as <code>Δ(t, f) = L<sub>B</sub>(t, f) − L<sub>A</sub>(t, f)</code> in dB. A sustained delta of <code>≤ −60 dB</code> above a fixed frequency is consistent with brickwall low-pass filtering or lossy codec truncation; positive deltas in upper bands reflect shelving equalization or nonlinear harmonic distortion.',
      sec4Title: '4. Cross-correlation temporal and gain alignment',
      sec4Note: 'Time-domain lag, RMS level ratio, and polarity check',
      ariaAlignTable: 'Alignment measurements',
      colEstLag: 'Estimated lag (τ*)',
      colTimeOffset: 'Time offset',
      colRmsGain: 'RMS gain difference',
      colPolarity: 'Detected polarity',
      colSearchWin: 'Search window',
      searchWindowVal: '±400 samples (0.5 s slice)',
      ariaFormula: 'Discrete cross-correlation formula',
      methodNoteAlign: 'Before comparing spectra or computing a time-domain residual, target signal <var>B</var> is checked against reference <var>A</var> via discrete cross-correlation. The peak lag <var>τ*</var> detects fixed codec priming delays (such as the 576-sample MP3 encoder delay), inverted polarity (180° phase flip), and RMS loudness offsets.',
      sec5Title: '5. Technical report and export',
      btnCopyReport: 'Copy Markdown',
      btnCopied: 'Copied',
      btnExportMd: 'Download .md',
      btnExportJson: 'Download .json',
      reportAreaLabel: 'Generated technical report',
      sec6Title: '6. Desktop application (local audio files)',
      desktopNote: 'This browser workbench runs the standalone JavaScript STFT engine (<code>js/spectral-engine.js</code>) entirely offline against deterministic synthetic test pairs. To inspect local WAV, FLAC, MP3, OGG, or AIFF recordings directly from disk with multi-resolution PyQtGraph plotting and residual null testing, run the Python desktop application from the repository:',
      footerPrimary: '<strong>SpectralDiff</strong> — Original code, tests, synthetic fixtures, documentation, and web interface dedicated to the <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">Public Domain (CC0 1.0 Universal)</a>. See <a href="LICENSE">LICENSE</a>.',
      footerMeta: 'All calculations run locally in your browser with zero external network requests. External Python dependencies of the desktop client (NumPy, SciPy, SoundFile/libsndfile, Librosa, PyQt6, PyQtGraph, colorcet) remain under their respective licenses.',
      cursorLive: 'Cursor: live hover (click any plot to lock time)',
      cursorLockedPrefix: 'Cursor locked at t = ',
      sliceMetaFrame: 'Frame #',
      sliceMetaAt: ' at t = ',
      sliceMetaCursor: ' s · cursor at ',
      none: 'None',
      samplesShort: 'spl',
      samplesLong: 'samples',
      polNormal: '+1 (Normal)',
      polInverted: '−1 (Inverted 180°)',
      polInvertedPlain: '-1 (Inverted)',
      legendRef: 'Reference (A)',
      legendTgt: 'Target (B)',
      methodLimitation: 'Method note: cutoff detection checks mean and per-frame energy against a −85 dBFS floor; spectral evidence alone cannot prove codec provenance with certainty.'
    }
  };

  var state = {
    lang: 'es',
    activePresetKey: 'mp3_128k',
    sampleRate: 48000,
    track: null,
    stftRef: null,
    stftTgt: null,
    stftDiff: null,
    alignment: null,
    auditRef: null,
    auditTgt: null,
    cursorLocked: false,
    inspector: {
      activeFrameIdx: 0,
      activeBinIdx: 0,
      activeFreqHz: 0,
      activeTimeSec: 0,
      levelRefDb: -120.0,
      levelTgtDb: -120.0,
      levelDiffDb: 0.0
    }
  };

  function t(key) {
    var dict = I18N[state.lang] || I18N.es;
    return dict[key] !== undefined ? dict[key] : (I18N.es[key] || key);
  }

  // --- Language controller (ES default, EN second, 100% offline) ---
  var langButtons = document.querySelectorAll('[data-lang-choice]');

  function getStoredLang() {
    try {
      var v = localStorage.getItem(LANG_STORAGE_KEY);
      if (v === 'es' || v === 'en') return v;
    } catch (e) {}
    return 'es';
  }

  function applyLanguage(lang, persist) {
    var valid = (lang === 'en' || lang === 'es') ? lang : 'es';
    state.lang = valid;
    document.documentElement.setAttribute('lang', valid);
    if (persist) {
      try { localStorage.setItem(LANG_STORAGE_KEY, valid); } catch (e) {}
    }

    langButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-lang-choice') === valid;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-html');
      el.innerHTML = t(key);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria');
      el.setAttribute('aria-label', t(key));
    });

    if (state.stftRef) {
      updateInspectorReadout();
      updateEvidenceUI();
      updateAlignmentUI();
      updateCursorBanner();
      updateReportUI();
      redrawAll();
    }
  }

  langButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyLanguage(btn.getAttribute('data-lang-choice'), true);
    });
  });

  // --- Theme controller (System default, classic pure white / pure black) ---
  var themeButtons = document.querySelectorAll('[data-theme-choice]');
  var darkMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getStoredTheme() {
    try {
      var v = localStorage.getItem(THEME_STORAGE_KEY);
      if (v === 'light' || v === 'dark' || v === 'system') return v;
    } catch (e) {}
    return 'system';
  }

  function isEffectiveDark() {
    var pref = document.documentElement.getAttribute('data-theme') || 'system';
    if (pref === 'dark') return true;
    if (pref === 'light') return false;
    return !!(darkMedia && darkMedia.matches);
  }

  function applyTheme(pref, persist) {
    var valid = (pref === 'light' || pref === 'dark' || pref === 'system') ? pref : 'system';
    document.documentElement.setAttribute('data-theme', valid);
    if (persist) {
      try { localStorage.setItem(THEME_STORAGE_KEY, valid); } catch (e) {}
    }
    themeButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-theme-choice') === valid;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    redrawAll();
  }

  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-theme-choice'), true);
    });
  });

  if (darkMedia) {
    var onMediaChange = function () {
      if ((document.documentElement.getAttribute('data-theme') || 'system') === 'system') {
        redrawAll();
      }
    };
    if (typeof darkMedia.addEventListener === 'function') {
      darkMedia.addEventListener('change', onMediaChange);
    } else if (typeof darkMedia.addListener === 'function') {
      darkMedia.addListener(onMediaChange);
    }
  }

  // --- DOM references ---
  var selectPreset = document.getElementById('select-track-preset');
  var canvasSpecA = document.getElementById('canvas-spec-a');
  var canvasSpecB = document.getElementById('canvas-spec-b');
  var canvasSpecDiff = document.getElementById('canvas-spec-diff');
  var canvasInspectorFft = document.getElementById('canvas-inspector-fft');
  var cursorStateText = document.getElementById('cursor-state-text');
  var btnUnlockCursor = document.getElementById('btn-unlock-cursor');

  // --- Perceptual Magma colormap LUT (0..1) ---
  var MAGMA_STOPS = [
    [0.00,   0,   0,   4],
    [0.14,  28,  16,  68],
    [0.29,  79,  18, 123],
    [0.43, 129,  37, 129],
    [0.57, 181,  54, 122],
    [0.71, 229,  80, 100],
    [0.86, 251, 135,  97],
    [1.00, 252, 253, 191]
  ];

  function dbToMagmaRgb(db, dbMin, dbMax) {
    var norm = (db - dbMin) / (dbMax - dbMin);
    if (norm <= 0) return [0, 0, 4];
    if (norm >= 1) return [252, 253, 191];

    for (var i = 0; i < MAGMA_STOPS.length - 1; i++) {
      var a = MAGMA_STOPS[i];
      var b = MAGMA_STOPS[i + 1];
      if (norm >= a[0] && norm <= b[0]) {
        var tFrac = (norm - a[0]) / (b[0] - a[0]);
        return [
          Math.round(a[1] + tFrac * (b[1] - a[1])),
          Math.round(a[2] + tFrac * (b[2] - a[2])),
          Math.round(a[3] + tFrac * (b[3] - a[3]))
        ];
      }
    }
    return [252, 253, 191];
  }

  function diffDbToRgb(deltaDb) {
    var clamped = Math.max(-24, Math.min(24, deltaDb));
    if (Math.abs(clamped) < 0.8) {
      return [24, 24, 24];
    }
    if (clamped < 0) {
      var loss = Math.abs(clamped) / 24.0;
      return [
        Math.round(24 * (1 - loss * 0.7)),
        Math.round(24 + loss * 116),
        Math.round(24 + loss * 224)
      ];
    }
    var boost = clamped / 24.0;
    return [
      Math.round(24 + boost * 224),
      Math.round(24 + boost * 56),
      Math.round(24 * (1 - boost * 0.7))
    ];
  }

  // --- Scenario Loading & Analysis ---
  function setInspectorPoint(frameIdx, binIdx) {
    if (!state.stftRef || !state.stftTgt || !state.stftDiff) return;
    var fIdx = Math.max(0, Math.min(state.stftRef.numFrames - 1, frameIdx));
    var bIdx = Math.max(0, Math.min(state.stftRef.numBins - 1, binIdx));

    state.inspector.activeFrameIdx = fIdx;
    state.inspector.activeBinIdx = bIdx;
    state.inspector.activeFreqHz = state.stftRef.binFreqs[bIdx];
    state.inspector.activeTimeSec = (fIdx * HOP_SIZE) / state.sampleRate;
    state.inspector.levelRefDb = state.stftRef.magDbMatrix[fIdx][bIdx];
    state.inspector.levelTgtDb = state.stftTgt.magDbMatrix[fIdx][bIdx];
    state.inspector.levelDiffDb = state.stftDiff.diffMatrix[fIdx][bIdx];

    updateInspectorReadout();
  }

  function formatSigned(val, decimals, unit) {
    var sign = val > 0 ? '+' : (val < 0 ? '−' : '');
    return sign + Math.abs(val).toFixed(decimals) + (unit ? ' ' + unit : '');
  }

  function updateInspectorReadout() {
    var insp = state.inspector;
    document.getElementById('insp-time').textContent =
      insp.activeTimeSec.toFixed(3) + ' s (#' + insp.activeFrameIdx + ')';
    document.getElementById('insp-freq').textContent =
      (insp.activeFreqHz / 1e3).toFixed(2) + ' kHz';
    document.getElementById('insp-ref-db').textContent =
      formatSigned(insp.levelRefDb, 1, 'dBFS');
    document.getElementById('insp-tgt-db').textContent =
      formatSigned(insp.levelTgtDb, 1, 'dBFS');

    var diffCell = document.getElementById('insp-diff-db');
    diffCell.textContent = formatSigned(insp.levelDiffDb, 1, 'dB');
    diffCell.classList.toggle('value-alert', Math.abs(insp.levelDiffDb) >= 12.0);

    var sliceMeta = document.getElementById('insp-slice-meta');
    if (sliceMeta) {
      sliceMeta.textContent =
        t('sliceMetaFrame') + insp.activeFrameIdx + t('sliceMetaAt') + insp.activeTimeSec.toFixed(3) +
        t('sliceMetaCursor') + (insp.activeFreqHz / 1e3).toFixed(2) + ' kHz';
    }
  }

  function updateCursorBanner() {
    if (!cursorStateText || !btnUnlockCursor) return;
    if (state.cursorLocked) {
      cursorStateText.textContent =
        t('cursorLockedPrefix') + state.inspector.activeTimeSec.toFixed(3) +
        ' s, f = ' + (state.inspector.activeFreqHz / 1e3).toFixed(2) + ' kHz';
      btnUnlockCursor.hidden = false;
    } else {
      cursorStateText.textContent = t('cursorLive');
      btnUnlockCursor.hidden = true;
    }
  }

  function loadTrackScenario(presetKey) {
    state.activePresetKey = presetKey;
    state.sampleRate = presetKey === 'fake_hires_upsample' ? 96000 : 48000;
    state.cursorLocked = false;

    state.track = engine.generateSyntheticTrack(presetKey, state.sampleRate, 1.0);
    state.stftRef = engine.computeSTFT(state.track.refSamples, state.sampleRate, FFT_SIZE, HOP_SIZE);
    state.stftTgt = engine.computeSTFT(state.track.tgtSamples, state.sampleRate, FFT_SIZE, HOP_SIZE);
    state.stftDiff = engine.computeDifferenceSpectrogram(state.stftRef, state.stftTgt);
    state.alignment = engine.alignSignals(state.track.refSamples, state.track.tgtSamples, state.sampleRate);
    state.auditRef = engine.auditAudioIntegrity(state.stftRef, state.sampleRate);
    state.auditTgt = engine.auditAudioIntegrity(state.stftTgt, state.sampleRate);

    // Pick a deterministic, informative initial cursor bin
    var defaultFrame = Math.floor(state.stftRef.numFrames / 2);
    var defaultFreqHz = state.auditTgt.cutoff.hasCutoff
      ? Math.min(state.sampleRate / 2 - 500, state.auditTgt.cutoff.cutoffFreqHz + 1500)
      : (presetKey === 'analog_eq_shelf' ? 13500 : 16000);
    var binWidth = state.sampleRate / FFT_SIZE;
    var defaultBin = Math.round(defaultFreqHz / binWidth);

    setInspectorPoint(defaultFrame, defaultBin);
    updateParametersUI();
    updateEvidenceUI();
    updateAlignmentUI();
    updateCursorBanner();
    updateReportUI();
    redrawAll();
  }

  function updateParametersUI() {
    var binWidth = state.sampleRate / FFT_SIZE;
    var winMs = (FFT_SIZE / state.sampleRate) * 1e3;
    document.getElementById('val-bin-width').textContent = binWidth.toFixed(2) + ' Hz';
    document.getElementById('val-win-duration').textContent = winMs.toFixed(2) + ' ms';
    document.getElementById('val-sample-rate').textContent = (state.sampleRate / 1e3).toFixed(1) + ' kHz';
    document.getElementById('val-nyquist').textContent = (state.sampleRate / 2e3).toFixed(1) + ' kHz';
  }

  function getLocalizedFindings(audit) {
    if (state.lang !== 'es') {
      return audit.findings.slice();
    }
    var list = [];
    if (audit.cutoff.hasCutoff && audit.cutoff.persistence > 0.85) {
      var cfKhz = audit.cutoff.cutoffFreqKhz;
      var pct = Math.round(audit.cutoff.persistence * 100);
      if (cfKhz >= 14.5 && cfKhz <= 16.8) {
        list.push('Corte abrupto en 16 kHz detectado (persistencia ' + pct + '%). Característico del filtro pasa-bajos psicoacústico de MP3 a 128 kbps.');
      } else if (cfKhz >= 18.5 && cfKhz <= 19.8) {
        list.push('Corte abrupto en 19-20 kHz detectado (persistencia ' + pct + '%). Característico de codificación MP3 a 256-320 kbps.');
      } else if (cfKhz >= 21.0 && cfKhz <= 22.5 && state.sampleRate >= 88200) {
        list.push('Corte abrupto en 22.05 kHz detectado en alta frecuencia de muestreo (' + (state.sampleRate / 1e3) + ' kHz). El archivo está remuestreado desde audio CD 44.1 kHz y carece de contenido por encima de 22 kHz.');
      } else {
        list.push('Corte de altas frecuencias detectado en ' + cfKhz.toFixed(1) + ' kHz.');
      }
    } else {
      list.push('Energía espectral continua extendiéndose hacia Nyquist (' + audit.effectiveBandwidthKhz.toFixed(1) + ' kHz efectivos). Sin corte abrupto.');
    }
    return list;
  }

  function updateEvidenceUI() {
    var audit = state.auditTgt;
    var titleEl = document.getElementById('verdict-title-text');
    var badgeEl = document.getElementById('verdict-badge');
    var descEl = document.getElementById('verdict-desc-text');
    var findingsEl = document.getElementById('findings-list');

    var isAlert = false;
    var isEs = state.lang === 'es';

    if (audit.verdict === 'FAKE_UPSAMPLED_HIRES' || (state.sampleRate >= 88200 && audit.cutoff.hasCutoff && audit.cutoff.cutoffFreqKhz <= 22.5)) {
      if (isEs) {
        titleEl.textContent = 'Contenido limitado en banda dentro de un contenedor de ' + (state.sampleRate / 1e3).toFixed(1) + ' kHz';
        badgeEl.textContent = '[REMUESTREO LIMITADO]';
        descEl.textContent = 'Medición: Nyquist nominal es ' + (state.sampleRate / 2e3).toFixed(1) +
          ' kHz, mientras la energía espectral significativa termina cerca de ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
          ' kHz en el ' + Math.round(audit.cutoff.persistence * 100) +
          '% de las tramas. Interpretación: compatible con una fuente de menor frecuencia de muestreo (44.1/48 kHz) remuestreada a ' +
          (state.sampleRate / 1e3).toFixed(0) + ' kHz.';
      } else {
        titleEl.textContent = 'Band-limited content inside a ' + (state.sampleRate / 1e3).toFixed(1) + ' kHz container';
        badgeEl.textContent = '[BAND-LIMITED UPSAMPLE]';
        descEl.textContent = 'Measurement: nominal Nyquist is ' + (state.sampleRate / 2e3).toFixed(1) +
          ' kHz, while significant spectral energy ends near ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
          ' kHz across ' + Math.round(audit.cutoff.persistence * 100) +
          '% of frames. Interpretation: compatible with a lower-sample-rate source (44.1/48 kHz) subsequently resampled to ' +
          (state.sampleRate / 1e3).toFixed(0) + ' kHz.';
      }
      isAlert = true;
    } else if (audit.verdict === 'LOSSY_MP3_128K') {
      if (isEs) {
        titleEl.textContent = 'Corte pasa-bajos persistente cerca de ' + audit.cutoff.cutoffFreqKhz.toFixed(1) + ' kHz';
        badgeEl.textContent = '[CORTE PASA-BAJOS]';
        descEl.textContent = 'Medición: la energía espectral por encima de ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
          ' kHz cae por debajo de −85 dBFS en el ' + Math.round(audit.cutoff.persistence * 100) +
          '% de las tramas. Interpretación: compatible con un codificador perceptual con pérdida (p. ej., MP3 128 kbps).';
      } else {
        titleEl.textContent = 'Persistent low-pass cutoff near ' + audit.cutoff.cutoffFreqKhz.toFixed(1) + ' kHz';
        badgeEl.textContent = '[LOW-PASS CUTOFF]';
        descEl.textContent = 'Measurement: spectral energy above ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
          ' kHz drops below −85 dBFS in ' + Math.round(audit.cutoff.persistence * 100) +
          '% of frames. Interpretation: compatible with a lossy perceptual encoder (e.g., MP3 128 kbps).';
      }
      isAlert = true;
    } else if (audit.verdict === 'LOSSY_MP3_320K') {
      if (isEs) {
        titleEl.textContent = 'Atenuación abrupta de agudos cerca de ' + audit.cutoff.cutoffFreqKhz.toFixed(1) + ' kHz';
        badgeEl.textContent = '[CORTE EN BANDA ALTA]';
        descEl.textContent = 'Medición: la energía termina cerca de ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
          ' kHz con una persistencia del ' + Math.round(audit.cutoff.persistence * 100) +
          '% de las tramas. Interpretación: compatible con codificación con pérdida de tasa alta.';
      } else {
        titleEl.textContent = 'High-frequency roll-off near ' + audit.cutoff.cutoffFreqKhz.toFixed(1) + ' kHz';
        badgeEl.textContent = '[UPPER-BAND CUTOFF]';
        descEl.textContent = 'Measurement: energy terminates near ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
          ' kHz with ' + Math.round(audit.cutoff.persistence * 100) +
          '% frame persistence. Interpretation: compatible with high-bitrate lossy encoding.';
      }
      isAlert = true;
    } else if (state.activePresetKey === 'analog_eq_shelf') {
      if (isEs) {
        titleEl.textContent = 'Elevación high-shelf y componente de red de 50 Hz';
        badgeEl.textContent = '[DESVIACIÓN ESPECTRAL]';
        descEl.textContent = 'Medición: el espectrograma de diferencia muestra una elevación aproximada de +4 dB por encima de 10 kHz respecto de la referencia A, junto con una línea estrecha continua en 50 Hz.';
      } else {
        titleEl.textContent = 'High-shelf gain elevation and 50 Hz mains component';
        badgeEl.textContent = '[SPECTRAL DEVIATION]';
        descEl.textContent = 'Measurement: Difference spectrogram shows approximately +4 dB elevation above 10 kHz relative to reference A, plus a continuous narrowband line at 50 Hz.';
      }
    } else if (state.activePresetKey === 'clipped_master') {
      if (isEs) {
        titleEl.textContent = 'Dispersión armónica de banda ancha por recorte duro';
        badgeEl.textContent = '[DISTORSIÓN NO LINEAL]';
        descEl.textContent = 'Medición: energía de banda ancha elevada en bins superiores de B − A sin un corte pasa-bajos aislado. Interpretación: compatible con recorte de picos / limitación dura.';
      } else {
        titleEl.textContent = 'Broadband upper-harmonic splatter from hard clipping';
        badgeEl.textContent = '[NONLINEAR DISTORTION]';
        descEl.textContent = 'Measurement: elevated broadband energy across upper frequency bins in B − A without an isolated low-pass shelf. Interpretation: consistent with waveform flat-topping / hard limiting.';
      }
      isAlert = true;
    } else {
      if (isEs) {
        titleEl.textContent = 'Espectro continuo hasta el límite efectivo de Nyquist';
        badgeEl.textContent = '[ANCHO DE BANDA COMPLETO]';
        descEl.textContent = 'Medición: el espectro objetivo coincide con la referencia A sin cortes abruptos persistentes por debajo de Nyquist (ancho de banda efectivo ' +
          audit.effectiveBandwidthKhz.toFixed(1) + ' kHz).';
      } else {
        titleEl.textContent = 'Continuous spectrum up to effective Nyquist limit';
        badgeEl.textContent = '[FULL BANDWIDTH]';
        descEl.textContent = 'Measurement: target spectrum matches reference A with no persistent brickwall cutoff below Nyquist (effective bandwidth ' +
          audit.effectiveBandwidthKhz.toFixed(1) + ' kHz).';
      }
    }

    badgeEl.classList.toggle('is-alert', isAlert);

    // Populate measured findings list
    if (findingsEl) {
      findingsEl.innerHTML = '';
      getLocalizedFindings(audit).forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        findingsEl.appendChild(li);
      });
      var limLi = document.createElement('li');
      limLi.textContent = t('methodLimitation');
      findingsEl.appendChild(limLi);
    }

    // Sidebar table
    document.getElementById('val-eff-bw').textContent = audit.effectiveBandwidthKhz.toFixed(1) + ' kHz';
    var cutoffCell = document.getElementById('val-cutoff-freq');
    cutoffCell.textContent = audit.cutoff.hasCutoff ? audit.cutoff.cutoffFreqKhz.toFixed(1) + ' kHz' : t('none');
    cutoffCell.classList.toggle('value-alert', audit.cutoff.hasCutoff);
    document.getElementById('val-cutoff-pers').textContent = audit.cutoff.hasCutoff
      ? Math.round(audit.cutoff.persistence * 100) + '%'
      : '0%';
  }

  function updateAlignmentUI() {
    var al = state.alignment;
    if (!al) return;
    var lagStr = al.lagSamples + ' ' + t('samplesShort') + ' (' + al.lagMs.toFixed(2) + ' ms)';
    var gainStr = formatSigned(al.gainDb, 2, 'dB');
    var polStr = al.polarity > 0 ? t('polNormal') : t('polInverted');

    document.getElementById('val-align-lag').textContent = lagStr;
    document.getElementById('val-align-gain').textContent = gainStr;
    document.getElementById('val-align-pol').textContent = polStr;

    document.getElementById('align-table-lag').textContent = al.lagSamples + ' ' + t('samplesLong');
    document.getElementById('align-table-ms').textContent = al.lagMs.toFixed(3) + ' ms';
    document.getElementById('align-table-gain').textContent = gainStr;
    document.getElementById('align-table-pol').textContent = polStr;
  }

  // --- Spectrogram & FFT Slice Renderers ---
  var SPEC_PAD = { left: 46, right: 54, top: 10, bottom: 24 };

  function getCanvasMetrics(canvas, cssHeight) {
    var parentW = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
    if (parentW <= 0) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = Math.floor(parentW);
    var cssH = cssHeight;
    if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }
    return { cssW: cssW, cssH: cssH, dpr: dpr };
  }

  function renderSpectrogram(canvas, stft, isDiff) {
    if (!canvas || !stft) return;
    var m = getCanvasMetrics(canvas, 215);
    if (!m) return;

    var ctx = canvas.getContext('2d');
    var dark = isEffectiveDark();
    var bgHex = dark ? '#000000' : '#ffffff';
    var fgHex = dark ? '#e5e5e5' : '#111111';
    var mutedHex = dark ? '#999999' : '#555555';
    var borderHex = dark ? '#555555' : '#333333';

    var plotX = SPEC_PAD.left;
    var plotY = SPEC_PAD.top;
    var plotW = Math.max(1, m.cssW - SPEC_PAD.left - SPEC_PAD.right);
    var plotH = Math.max(1, m.cssH - SPEC_PAD.top - SPEC_PAD.bottom);

    ctx.save();
    ctx.scale(m.dpr, m.dpr);
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, m.cssW, m.cssH);

    // Draw heatmap at CSS pixel resolution into an offscreen ImageData canvas
    var off = document.createElement('canvas');
    off.width = plotW;
    off.height = plotH;
    var offCtx = off.getContext('2d');
    var imgData = offCtx.createImageData(plotW, plotH);
    var px = imgData.data;

    var numFrames = stft.numFrames;
    var numBins = stft.numBins;

    for (var x = 0; x < plotW; x++) {
      var frameIdx = Math.min(numFrames - 1, Math.floor((x / plotW) * numFrames));
      var frame = isDiff ? stft.diffMatrix[frameIdx] : stft.magDbMatrix[frameIdx];

      for (var y = 0; y < plotH; y++) {
        var binIdx = Math.min(numBins - 1, Math.floor(((plotH - 1 - y) / plotH) * numBins));
        var val = frame[binIdx];
        var rgb = isDiff ? diffDbToRgb(val) : dbToMagmaRgb(val, -100, -10);
        var idx = (y * plotW + x) * 4;
        px[idx] = rgb[0];
        px[idx + 1] = rgb[1];
        px[idx + 2] = rgb[2];
        px[idx + 3] = 255;
      }
    }
    offCtx.putImageData(imgData, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, plotX, plotY, plotW, plotH);

    // Plot border
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 1;
    ctx.strokeRect(plotX + 0.5, plotY + 0.5, plotW - 1, plotH - 1);

    // Colorbar on right
    var cbX = plotX + plotW + 10;
    var cbW = 10;
    for (var cy = 0; cy < plotH; cy++) {
      var tFrac = 1 - cy / Math.max(1, plotH - 1);
      var cRgb = isDiff
        ? diffDbToRgb(-24 + tFrac * 48)
        : dbToMagmaRgb(-100 + tFrac * 90, -100, -10);
      ctx.fillStyle = 'rgb(' + cRgb[0] + ',' + cRgb[1] + ',' + cRgb[2] + ')';
      ctx.fillRect(cbX, plotY + cy, cbW, 1);
    }
    ctx.strokeStyle = borderHex;
    ctx.strokeRect(cbX + 0.5, plotY + 0.5, cbW - 1, plotH - 1);

    // Colorbar labels
    ctx.font = '10px "Liberation Mono", "Courier New", monospace';
    ctx.fillStyle = mutedHex;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isDiff ? '+24' : '-10', cbX + cbW + 4, plotY);
    ctx.textBaseline = 'middle';
    ctx.fillText(isDiff ? '  0' : '-55', cbX + cbW + 4, plotY + plotH / 2);
    ctx.textBaseline = 'bottom';
    ctx.fillText(isDiff ? '-24' : '-100', cbX + cbW + 4, plotY + plotH);

    // Frequency Y-axis ticks & labels
    var maxFreqKhz = stft.binFreqs[numBins - 1] / 1e3;
    var yTicks = [0, 0.25, 0.5, 0.75, 1.0];
    ctx.fillStyle = fgHex;
    ctx.strokeStyle = borderHex;
    ctx.textAlign = 'right';
    for (var yi = 0; yi < yTicks.length; yi++) {
      var frac = yTicks[yi];
      var ty = plotY + plotH - frac * plotH;
      ctx.beginPath();
      ctx.moveTo(plotX - 4, ty + 0.5);
      ctx.lineTo(plotX, ty + 0.5);
      ctx.stroke();

      var labelFreq = (frac * maxFreqKhz);
      var txt = frac === 0 ? '0 Hz' : labelFreq.toFixed(0) + ' k';
      ctx.textBaseline = frac === 1 ? 'top' : (frac === 0 ? 'bottom' : 'middle');
      ctx.fillText(txt, plotX - 6, ty);
    }

    // Time X-axis ticks & labels
    var durationSec = state.track ? state.track.durationSec : 1.0;
    var xTicks = [0, 0.25, 0.5, 0.75, 1.0];
    ctx.textBaseline = 'top';
    for (var xi = 0; xi < xTicks.length; xi++) {
      var xf = xTicks[xi];
      var tx = plotX + xf * plotW;
      ctx.beginPath();
      ctx.moveTo(tx + 0.5, plotY + plotH);
      ctx.lineTo(tx + 0.5, plotY + plotH + 4);
      ctx.stroke();

      ctx.textAlign = xf === 0 ? 'left' : (xf === 1 ? 'right' : 'center');
      ctx.fillText((xf * durationSec).toFixed(2) + 's', tx, plotY + plotH + 6);
    }

    // Active crosshair (vertical time + horizontal frequency)
    var crossX = plotX + ((state.inspector.activeFrameIdx + 0.5) / numFrames) * plotW;
    var crossY = plotY + plotH - ((state.inspector.activeBinIdx + 0.5) / numBins) * plotH;
    ctx.strokeStyle = state.cursorLocked ? '#ffffff' : 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1;
    ctx.setLineDash(state.cursorLocked ? [] : [3, 3]);
    ctx.beginPath();
    ctx.moveTo(Math.round(crossX) + 0.5, plotY);
    ctx.lineTo(Math.round(crossX) + 0.5, plotY + plotH);
    ctx.moveTo(plotX, Math.round(crossY) + 0.5);
    ctx.lineTo(plotX + plotW, Math.round(crossY) + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function renderInspectorFft(canvas) {
    if (!canvas || !state.stftRef || !state.stftTgt) return;
    var m = getCanvasMetrics(canvas, 240);
    if (!m) return;

    var ctx = canvas.getContext('2d');
    var dark = isEffectiveDark();
    var bgHex = dark ? '#000000' : '#ffffff';
    var fgHex = dark ? '#ffffff' : '#000000';
    var mutedHex = dark ? '#a0a0a0' : '#555555';
    var gridHex = dark ? '#262626' : '#dcdcdc';
    var axisHex = dark ? '#666666' : '#333333';
    var refHex = dark ? '#7ab3ff' : '#003380';
    var tgtHex = dark ? '#ff6b6b' : '#b81d13';

    var padL = 54, padR = 18, padT = 26, padB = 30;
    var plotW = Math.max(1, m.cssW - padL - padR);
    var plotH = Math.max(1, m.cssH - padT - padB);

    ctx.save();
    ctx.scale(m.dpr, m.dpr);
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, m.cssW, m.cssH);

    var fIdx = Math.min(state.inspector.activeFrameIdx, state.stftRef.numFrames - 1);
    var frameA = state.stftRef.magDbMatrix[fIdx];
    var frameB = state.stftTgt.magDbMatrix[fIdx];
    var numBins = state.stftRef.numBins;
    var freqs = state.stftRef.binFreqs;
    var dbMin = -120;
    var dbMax = 0;

    // Horizontal dBFS grid
    ctx.font = '10.5px "Liberation Mono", "Courier New", monospace';
    ctx.lineWidth = 1;
    for (var db = 0; db >= dbMin; db -= 20) {
      var gy = padT + ((dbMax - db) / (dbMax - dbMin)) * plotH;
      ctx.strokeStyle = gridHex;
      ctx.beginPath();
      ctx.moveTo(padL, Math.round(gy) + 0.5);
      ctx.lineTo(padL + plotW, Math.round(gy) + 0.5);
      ctx.stroke();

      ctx.fillStyle = mutedHex;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(db + ' dB', padL - 7, gy);
    }

    // Vertical frequency grid (2 divisions on narrow viewports, 4 on wide)
    var maxFKhz = freqs[numBins - 1] / 1e3;
    var fDivs = plotW < 360 ? 2 : 4;
    for (var fi = 0; fi <= fDivs; fi++) {
      var frac = fi / fDivs;
      var gx = padL + frac * plotW;
      ctx.strokeStyle = gridHex;
      ctx.beginPath();
      ctx.moveTo(Math.round(gx) + 0.5, padT);
      ctx.lineTo(Math.round(gx) + 0.5, padT + plotH);
      ctx.stroke();

      ctx.fillStyle = mutedHex;
      ctx.textAlign = fi === 0 ? 'left' : (fi === fDivs ? 'right' : 'center');
      ctx.textBaseline = 'top';
      var fLabel = fi === 0 ? '0 Hz' : (frac * maxFKhz).toFixed(1) + ' kHz';
      ctx.fillText(fLabel, gx, padT + plotH + 7);
    }

    // Plot border
    ctx.strokeStyle = axisHex;
    ctx.strokeRect(padL + 0.5, padT + 0.5, plotW - 1, plotH - 1);

    // Reference trace (A)
    ctx.strokeStyle = refHex;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var i = 0; i < numBins; i++) {
      var xA = padL + (i / (numBins - 1)) * plotW;
      var yA = padT + ((dbMax - Math.max(dbMin, Math.min(dbMax, frameA[i]))) / (dbMax - dbMin)) * plotH;
      if (i === 0) ctx.moveTo(xA, yA);
      else ctx.lineTo(xA, yA);
    }
    ctx.stroke();

    // Target trace (B)
    ctx.strokeStyle = tgtHex;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var j = 0; j < numBins; j++) {
      var xB = padL + (j / (numBins - 1)) * plotW;
      var yB = padT + ((dbMax - Math.max(dbMin, Math.min(dbMax, frameB[j]))) / (dbMax - dbMin)) * plotH;
      if (j === 0) ctx.moveTo(xB, yB);
      else ctx.lineTo(xB, yB);
    }
    ctx.stroke();

    // Active frequency marker line + intersection dots
    var bIdx = Math.min(numBins - 1, Math.max(0, state.inspector.activeBinIdx));
    var markX = padL + (bIdx / (numBins - 1)) * plotW;
    var markYA = padT + ((dbMax - Math.max(dbMin, Math.min(dbMax, frameA[bIdx]))) / (dbMax - dbMin)) * plotH;
    var markYB = padT + ((dbMax - Math.max(dbMin, Math.min(dbMax, frameB[bIdx]))) / (dbMax - dbMin)) * plotH;

    ctx.strokeStyle = fgHex;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(Math.round(markX) + 0.5, padT);
    ctx.lineTo(Math.round(markX) + 0.5, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = refHex;
    ctx.beginPath();
    ctx.arc(markX, markYA, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = tgtHex;
    ctx.beginPath();
    ctx.arc(markX, markYB, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Top legend bar (clean, single row inside top margin)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '11px Helvetica, Arial, sans-serif';

    ctx.fillStyle = refHex;
    ctx.fillRect(padL, 11, 14, 2.5);
    ctx.fillStyle = fgHex;
    ctx.fillText(t('legendRef'), padL + 19, 12);

    ctx.fillStyle = tgtHex;
    ctx.fillRect(padL + 122, 11, 14, 2.5);
    ctx.fillStyle = fgHex;
    ctx.fillText(t('legendTgt'), padL + 141, 12);

    ctx.restore();
  }

  function redrawAll() {
    if (!state.stftRef) return;
    renderSpectrogram(canvasSpecA, state.stftRef, false);
    renderSpectrogram(canvasSpecB, state.stftTgt, false);
    renderSpectrogram(canvasSpecDiff, state.stftDiff, true);
    renderInspectorFft(canvasInspectorFft);
  }

  // --- Interactive Spectrogram Cursor (hover + click-to-lock) ---
  function coordsFromPointerEvent(canvas, e) {
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var plotW = rect.width - SPEC_PAD.left - SPEC_PAD.right;
    var plotH = rect.height - SPEC_PAD.top - SPEC_PAD.bottom;
    if (plotW <= 0 || plotH <= 0) return null;
    if (x < SPEC_PAD.left || x > SPEC_PAD.left + plotW || y < SPEC_PAD.top || y > SPEC_PAD.top + plotH) {
      return null;
    }
    var normX = (x - SPEC_PAD.left) / plotW;
    var normY = (SPEC_PAD.top + plotH - y) / plotH;
    var fIdx = Math.min(state.stftRef.numFrames - 1, Math.max(0, Math.floor(normX * state.stftRef.numFrames)));
    var bIdx = Math.min(state.stftRef.numBins - 1, Math.max(0, Math.floor(normY * state.stftRef.numBins)));
    return { fIdx: fIdx, bIdx: bIdx };
  }

  function setupSpectrogramPointer(canvas) {
    if (!canvas) return;
    canvas.addEventListener('mousemove', function (e) {
      if (!state.stftRef || state.cursorLocked) return;
      var pos = coordsFromPointerEvent(canvas, e);
      if (!pos) return;
      setInspectorPoint(pos.fIdx, pos.bIdx);
      redrawAll();
    });

    canvas.addEventListener('click', function (e) {
      if (!state.stftRef) return;
      var pos = coordsFromPointerEvent(canvas, e);
      if (!pos) return;
      if (state.cursorLocked && pos.fIdx === state.inspector.activeFrameIdx && pos.bIdx === state.inspector.activeBinIdx) {
        state.cursorLocked = false;
      } else {
        setInspectorPoint(pos.fIdx, pos.bIdx);
        state.cursorLocked = true;
      }
      updateCursorBanner();
      redrawAll();
    });
  }

  setupSpectrogramPointer(canvasSpecA);
  setupSpectrogramPointer(canvasSpecB);
  setupSpectrogramPointer(canvasSpecDiff);

  if (btnUnlockCursor) {
    btnUnlockCursor.addEventListener('click', function () {
      state.cursorLocked = false;
      updateCursorBanner();
      redrawAll();
    });
  }

  if (selectPreset) {
    selectPreset.addEventListener('change', function () {
      loadTrackScenario(selectPreset.value);
    });
  }

  window.addEventListener('resize', redrawAll);

  // --- Technical Report Export ---
  var reportArea = document.getElementById('report-text-area');
  var btnCopyReport = document.getElementById('btn-copy-report');
  var btnExportMd = document.getElementById('btn-export-md');
  var btnExportJson = document.getElementById('btn-export-json');

  function generateMarkdownReport() {
    var dateIso = new Date().toISOString().replace('T', ' ').substring(0, 19);
    var audit = state.auditTgt;
    var al = state.alignment;
    var binWidth = state.sampleRate / FFT_SIZE;
    var winMs = (FFT_SIZE / state.sampleRate) * 1e3;
    var findings = getLocalizedFindings(audit);

    if (state.lang === 'es') {
      return [
        '# SpectralDiff — Informe Técnico de Análisis',
        'Generado: ' + dateIso + ' UTC',
        'Escenario: `' + state.activePresetKey + '`',
        '',
        '## 1. Mediciones Espectrales y Evidencia',
        '- Código de clasificación del motor: `' + audit.verdict + '` (confianza heurística: ' + audit.confidence + ')',
        '- Frecuencia de muestreo: ' + state.sampleRate + ' Hz (Nyquist: ' + (state.sampleRate / 2e3).toFixed(1) + ' kHz)',
        '- Ancho de banda efectivo (> -85 dBFS): ' + audit.effectiveBandwidthKhz.toFixed(2) + ' kHz',
        '- Corte detectado: ' + (audit.cutoff.hasCutoff
          ? audit.cutoff.cutoffFreqKhz.toFixed(2) + ' kHz (persistencia por trama: ' + Math.round(audit.cutoff.persistence * 100) + '%)'
          : 'No detectado'),
        '',
        '### Hallazgos',
        findings.map(function (f) { return '- ' + f; }).join('\n'),
        '',
        '## 2. Alineación por Correlación Cruzada (A vs B)',
        '- Desplazamiento (lag): ' + al.lagSamples + ' muestras (' + al.lagMs.toFixed(3) + ' ms)',
        '- Diferencia de ganancia RMS: ' + (al.gainDb >= 0 ? '+' : '') + al.gainDb.toFixed(2) + ' dB',
        '- Polaridad: ' + (al.polarity > 0 ? '+1 (Normal)' : t('polInvertedPlain')),
        '',
        '## 3. Configuración STFT',
        '- Tamaño FFT (N): ' + FFT_SIZE + ' muestras',
        '- Salto (H): ' + HOP_SIZE + ' muestras',
        '- Ventana: Hann (T = ' + winMs.toFixed(2) + ' ms, df = ' + binWidth.toFixed(2) + ' Hz)',
        '- Delta medio en banda media (B - A): ' + (state.stftDiff
          ? state.stftDiff.meanDiff[Math.floor(state.stftDiff.numBins / 2)].toFixed(2) + ' dB'
          : 'N/D')
      ].join('\n');
    }

    return [
      '# SpectralDiff — Technical Analysis Report',
      'Generated: ' + dateIso + ' UTC',
      'Scenario: `' + state.activePresetKey + '`',
      '',
      '## 1. Spectral Measurements & Evidence',
      '- Engine classification code: `' + audit.verdict + '` (heuristic confidence: ' + audit.confidence + ')',
      '- Sample rate: ' + state.sampleRate + ' Hz (Nyquist: ' + (state.sampleRate / 2e3).toFixed(1) + ' kHz)',
      '- Effective bandwidth (> -85 dBFS): ' + audit.effectiveBandwidthKhz.toFixed(2) + ' kHz',
      '- Detected cutoff: ' + (audit.cutoff.hasCutoff
        ? audit.cutoff.cutoffFreqKhz.toFixed(2) + ' kHz (frame persistence: ' + Math.round(audit.cutoff.persistence * 100) + '%)'
        : 'None detected'),
      '',
      '### Findings',
      findings.map(function (f) { return '- ' + f; }).join('\n'),
      '',
      '## 2. Cross-Correlation Alignment (A vs B)',
      '- Lag offset: ' + al.lagSamples + ' samples (' + al.lagMs.toFixed(3) + ' ms)',
      '- RMS gain difference: ' + (al.gainDb >= 0 ? '+' : '') + al.gainDb.toFixed(2) + ' dB',
      '- Polarity: ' + (al.polarity > 0 ? '+1 (Normal)' : '-1 (Inverted)'),
      '',
      '## 3. STFT Configuration',
      '- FFT size (N): ' + FFT_SIZE + ' samples',
      '- Hop size (H): ' + HOP_SIZE + ' samples',
      '- Window: Hann (T = ' + winMs.toFixed(2) + ' ms, df = ' + binWidth.toFixed(2) + ' Hz)',
      '- Mid-band mean delta (B - A): ' + (state.stftDiff
        ? state.stftDiff.meanDiff[Math.floor(state.stftDiff.numBins / 2)].toFixed(2) + ' dB'
        : 'N/A')
    ].join('\n');
  }

  function updateReportUI() {
    if (reportArea) {
      reportArea.value = generateMarkdownReport();
    }
  }

  if (btnCopyReport) {
    btnCopyReport.addEventListener('click', function () {
      updateReportUI();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(reportArea.value).then(function () {
          btnCopyReport.textContent = t('btnCopied');
          setTimeout(function () { btnCopyReport.textContent = t('btnCopyReport'); }, 1600);
        });
      }
    });
  }

  if (btnExportMd) {
    btnExportMd.addEventListener('click', function () {
      updateReportUI();
      var blob = new Blob([reportArea.value], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'spectraldiff-report.md';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  if (btnExportJson) {
    btnExportJson.addEventListener('click', function () {
      var jsonObj = {
        scenario: state.activePresetKey,
        sampleRate: state.sampleRate,
        stft: { fftSize: FFT_SIZE, hopSize: HOP_SIZE, window: 'hann' },
        classificationCode: state.auditTgt.verdict,
        effectiveBandwidthKhz: state.auditTgt.effectiveBandwidthKhz,
        cutoff: state.auditTgt.cutoff,
        findings: state.auditTgt.findings,
        alignment: state.alignment,
        inspector: state.inspector
      };
      var blob = new Blob([JSON.stringify(jsonObj, null, 2)], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'spectraldiff-audit.json';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // Initialize language, theme state, and initial synthetic pair
  applyLanguage(getStoredLang(), false);
  applyTheme(getStoredTheme(), false);
  loadTrackScenario('mp3_128k');
});
