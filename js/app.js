/**
 * app.js - SpectralDiff Browser Workbench Controller
 * Drives synthetic STFT analysis, synchronized spectrogram/FFT slice plots,
 * cross-correlation readouts, report export, and System/Dark/Light theming.
 */

document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  var engine = window.SpectralEngine;
  if (!engine) {
    console.error('SpectralEngine not loaded.');
    return;
  }

  var THEME_STORAGE_KEY = 'spectraldiff-theme';
  var FFT_SIZE = 512;
  var HOP_SIZE = 128;

  var state = {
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
        var t = (norm - a[0]) / (b[0] - a[0]);
        return [
          Math.round(a[1] + t * (b[1] - a[1])),
          Math.round(a[2] + t * (b[2] - a[2])),
          Math.round(a[3] + t * (b[3] - a[3]))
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
        'Frame #' + insp.activeFrameIdx + ' at t = ' + insp.activeTimeSec.toFixed(3) +
        ' s · cursor at ' + (insp.activeFreqHz / 1e3).toFixed(2) + ' kHz';
    }
  }

  function updateCursorBanner() {
    if (!cursorStateText || !btnUnlockCursor) return;
    if (state.cursorLocked) {
      cursorStateText.textContent =
        'Cursor locked at t = ' + state.inspector.activeTimeSec.toFixed(3) +
        ' s, f = ' + (state.inspector.activeFreqHz / 1e3).toFixed(2) + ' kHz';
      btnUnlockCursor.hidden = false;
    } else {
      cursorStateText.textContent = 'Cursor: live hover (click any plot to lock time)';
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

  function updateEvidenceUI() {
    var audit = state.auditTgt;
    var titleEl = document.getElementById('verdict-title-text');
    var badgeEl = document.getElementById('verdict-badge');
    var descEl = document.getElementById('verdict-desc-text');
    var findingsEl = document.getElementById('findings-list');

    var isAlert = false;

    if (audit.verdict === 'FAKE_UPSAMPLED_HIRES' || (state.sampleRate >= 88200 && audit.cutoff.hasCutoff && audit.cutoff.cutoffFreqKhz <= 22.5)) {
      titleEl.textContent = 'Band-limited content inside a ' + (state.sampleRate / 1e3).toFixed(1) + ' kHz container';
      badgeEl.textContent = '[BAND-LIMITED UPSAMPLE]';
      descEl.textContent = 'Measurement: nominal Nyquist is ' + (state.sampleRate / 2e3).toFixed(1) +
        ' kHz, while significant spectral energy ends near ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
        ' kHz across ' + Math.round(audit.cutoff.persistence * 100) +
        '% of frames. Interpretation: compatible with a lower-sample-rate source (44.1/48 kHz) subsequently resampled to ' +
        (state.sampleRate / 1e3).toFixed(0) + ' kHz.';
      isAlert = true;
    } else if (audit.verdict === 'LOSSY_MP3_128K') {
      titleEl.textContent = 'Persistent low-pass cutoff near ' + audit.cutoff.cutoffFreqKhz.toFixed(1) + ' kHz';
      badgeEl.textContent = '[LOW-PASS CUTOFF]';
      descEl.textContent = 'Measurement: spectral energy above ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
        ' kHz drops below −85 dBFS in ' + Math.round(audit.cutoff.persistence * 100) +
        '% of frames. Interpretation: compatible with a lossy perceptual encoder (e.g., MP3 128 kbps).';
      isAlert = true;
    } else if (audit.verdict === 'LOSSY_MP3_320K') {
      titleEl.textContent = 'High-frequency roll-off near ' + audit.cutoff.cutoffFreqKhz.toFixed(1) + ' kHz';
      badgeEl.textContent = '[UPPER-BAND CUTOFF]';
      descEl.textContent = 'Measurement: energy terminates near ' + audit.cutoff.cutoffFreqKhz.toFixed(1) +
        ' kHz with ' + Math.round(audit.cutoff.persistence * 100) +
        '% frame persistence. Interpretation: compatible with high-bitrate lossy encoding.';
      isAlert = true;
    } else if (state.activePresetKey === 'analog_eq_shelf') {
      titleEl.textContent = 'High-shelf gain elevation and 50 Hz mains component';
      badgeEl.textContent = '[SPECTRAL DEVIATION]';
      descEl.textContent = 'Measurement: Difference spectrogram shows approximately +4 dB elevation above 10 kHz relative to reference A, plus a continuous narrowband line at 50 Hz.';
    } else if (state.activePresetKey === 'clipped_master') {
      titleEl.textContent = 'Broadband upper-harmonic splatter from hard clipping';
      badgeEl.textContent = '[NONLINEAR DISTORTION]';
      descEl.textContent = 'Measurement: elevated broadband energy across upper frequency bins in B − A without an isolated low-pass shelf. Interpretation: consistent with waveform flat-topping / hard limiting.';
      isAlert = true;
    } else {
      titleEl.textContent = 'Continuous spectrum up to effective Nyquist limit';
      badgeEl.textContent = '[FULL BANDWIDTH]';
      descEl.textContent = 'Measurement: target spectrum matches reference A with no persistent brickwall cutoff below Nyquist (effective bandwidth ' +
        audit.effectiveBandwidthKhz.toFixed(1) + ' kHz).';
    }

    badgeEl.classList.toggle('is-alert', isAlert);

    // Populate measured findings list
    if (findingsEl) {
      findingsEl.innerHTML = '';
      audit.findings.forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        findingsEl.appendChild(li);
      });
      var limLi = document.createElement('li');
      limLi.textContent = 'Method note: cutoff detection checks mean and per-frame energy against a −85 dBFS floor; spectral evidence alone cannot prove codec provenance with certainty.';
      findingsEl.appendChild(limLi);
    }

    // Sidebar table
    document.getElementById('val-eff-bw').textContent = audit.effectiveBandwidthKhz.toFixed(1) + ' kHz';
    var cutoffCell = document.getElementById('val-cutoff-freq');
    cutoffCell.textContent = audit.cutoff.hasCutoff ? audit.cutoff.cutoffFreqKhz.toFixed(1) + ' kHz' : 'None';
    cutoffCell.classList.toggle('value-alert', audit.cutoff.hasCutoff);
    document.getElementById('val-cutoff-pers').textContent = audit.cutoff.hasCutoff
      ? Math.round(audit.cutoff.persistence * 100) + '%'
      : '0%';
  }

  function updateAlignmentUI() {
    var al = state.alignment;
    if (!al) return;
    var lagStr = al.lagSamples + ' spl (' + al.lagMs.toFixed(2) + ' ms)';
    var gainStr = formatSigned(al.gainDb, 2, 'dB');
    var polStr = al.polarity > 0 ? '+1 (Normal)' : '−1 (Inverted 180°)';

    document.getElementById('val-align-lag').textContent = lagStr;
    document.getElementById('val-align-gain').textContent = gainStr;
    document.getElementById('val-align-pol').textContent = polStr;

    document.getElementById('align-table-lag').textContent = al.lagSamples + ' samples';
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
      var t = 1 - cy / Math.max(1, plotH - 1);
      var cRgb = isDiff
        ? diffDbToRgb(-24 + t * 48)
        : dbToMagmaRgb(-100 + t * 90, -100, -10);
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
    ctx.fillText('Reference (A)', padL + 19, 12);

    ctx.fillStyle = tgtHex;
    ctx.fillRect(padL + 115, 11, 14, 2.5);
    ctx.fillStyle = fgHex;
    ctx.fillText('Target (B)', padL + 134, 12);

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

    var md = [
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
      audit.findings.map(function (f) { return '- ' + f; }).join('\n'),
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
    ];

    return md.join('\n');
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
          var orig = btnCopyReport.textContent;
          btnCopyReport.textContent = 'Copied';
          setTimeout(function () { btnCopyReport.textContent = orig; }, 1600);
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

  // Initialize theme state and initial synthetic pair
  applyTheme(getStoredTheme(), false);
  loadTrackScenario('mp3_128k');
});
