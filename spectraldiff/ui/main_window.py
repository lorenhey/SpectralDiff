"""Ventana principal PyQt6 de SpectralDiff con soporte ES/EN. / Main PyQt6 window for SpectralDiff with ES/EN support."""

import sys
import os
import numpy as np
from PyQt6.QtWidgets import (
    QMainWindow, QWidget, QVBoxLayout, QHBoxLayout,
    QPushButton, QLabel, QFileDialog, QSplitter,
    QTabWidget, QComboBox, QCheckBox, QToolBar,
)
from PyQt6.QtCore import Qt

from spectraldiff.core.audio import AudioFile
from spectraldiff.core.stft import compute_stft
from spectraldiff.core.compare import align_signals, calculate_difference_spectrogram, calculate_residual
from spectraldiff.core.diagnostics import detect_spectral_cutoff, get_effective_bandwidth
from spectraldiff.ui.spectrogram_widget import SpectrogramWidget
from spectraldiff.ui.inspector_widget import InspectorWidget
from spectraldiff.ui.average_spectrum_widget import AverageSpectrumWidget


UI_TEXT = {
    "es": {
        "load_a": "Cargar A",
        "load_b": "Cargar B",
        "none_a": "A: Ninguno",
        "none_b": "B: Ninguno",
        "fft_size": "Tamaño FFT:",
        "window": "Ventana:",
        "lang": "Idioma:",
        "tab_a": "Espectrograma A",
        "tab_b": "Espectrograma B",
        "tab_diff": "Diferencia (A-B)",
        "tab_res": "Residuo (Prueba Nula)",
        "tab_inspector": "Inspector FFT",
        "tab_avg": "Espectro Promedio",
        "cursor_idle": "Cursor: 0.00 s | 0.0 Hz",
        "ready": "Listo",
        "open_a": "Abrir Pista A",
        "open_b": "Abrir Pista B",
        "audio_filter": "Archivos de audio (*.wav *.flac *.mp3 *.aac)",
        "bw": "AB",
        "cutoff": "Corte",
        "residual_rms": "RMS Residuo",
    },
    "en": {
        "load_a": "Load A",
        "load_b": "Load B",
        "none_a": "A: None",
        "none_b": "B: None",
        "fft_size": "FFT Size:",
        "window": "Window:",
        "lang": "Lang:",
        "tab_a": "Spectrogram A",
        "tab_b": "Spectrogram B",
        "tab_diff": "Difference (A-B)",
        "tab_res": "Residual (Null Test)",
        "tab_inspector": "FFT Inspector",
        "tab_avg": "Average Spectrum",
        "cursor_idle": "Cursor: 0.00 s | 0.0 Hz",
        "ready": "Ready",
        "open_a": "Open Track A",
        "open_b": "Open Track B",
        "audio_filter": "Audio Files (*.wav *.flac *.mp3 *.aac)",
        "bw": "BW",
        "cutoff": "Cutoff",
        "residual_rms": "Residual RMS",
    },
}


class MainWindow(QMainWindow):
    def __init__(self, lang="es"):
        super().__init__()
        self.lang = lang if lang in UI_TEXT else "es"
        self.setWindowTitle("SpectralDiff — Microscopio Espectral de Audio / Audio Spectral Microscope")
        self.resize(1200, 900)

        self.audio_a = None
        self.audio_b = None
        self.db_a = None
        self.db_b = None
        self.freqs = None
        self.times = None

        self.init_ui()
        self.apply_language(self.lang)

    def _tr(self, key):
        return UI_TEXT[self.lang][key]

    def init_ui(self):
        main_widget = QWidget()
        self.setCentralWidget(main_widget)
        layout = QVBoxLayout(main_widget)

        # Toolbar
        toolbar = QHBoxLayout()
        self.btn_load_a = QPushButton(self._tr("load_a"))
        self.btn_load_a.clicked.connect(self.load_a)
        toolbar.addWidget(self.btn_load_a)

        self.lbl_info_a = QLabel(self._tr("none_a"))
        toolbar.addWidget(self.lbl_info_a)

        self.btn_load_b = QPushButton(self._tr("load_b"))
        self.btn_load_b.clicked.connect(self.load_b)
        toolbar.addWidget(self.btn_load_b)

        self.lbl_info_b = QLabel(self._tr("none_b"))
        toolbar.addWidget(self.lbl_info_b)

        toolbar.addStretch()

        self.lbl_fft = QLabel(self._tr("fft_size"))
        toolbar.addWidget(self.lbl_fft)
        self.combo_fft = QComboBox()
        self.combo_fft.addItems(["1024", "2048", "4096", "8192", "16384", "32768"])
        self.combo_fft.setCurrentText("4096")
        self.combo_fft.currentTextChanged.connect(self.recompute)
        toolbar.addWidget(self.combo_fft)

        self.lbl_win = QLabel(self._tr("window"))
        toolbar.addWidget(self.lbl_win)
        self.combo_win = QComboBox()
        self.combo_win.addItems(["hann", "hamming", "blackman", "blackmanharris", "flattop"])
        self.combo_win.currentTextChanged.connect(self.recompute)
        toolbar.addWidget(self.combo_win)

        self.lbl_lang = QLabel(self._tr("lang"))
        toolbar.addWidget(self.lbl_lang)
        self.combo_lang = QComboBox()
        self.combo_lang.addItems(["ES", "EN"])
        self.combo_lang.setCurrentText(self.lang.upper())
        self.combo_lang.currentTextChanged.connect(lambda txt: self.apply_language(txt.lower()))
        toolbar.addWidget(self.combo_lang)

        layout.addLayout(toolbar)

        # Splitter
        self.splitter = QSplitter(Qt.Orientation.Vertical)
        layout.addWidget(self.splitter)

        # Top: Spectrograms Tab Widget
        self.spec_tabs = QTabWidget()
        self.splitter.addWidget(self.spec_tabs)

        self.spec_widget_a = SpectrogramWidget(lang=self.lang)
        self.spec_tabs.addTab(self.spec_widget_a, self._tr("tab_a"))
        self.spec_widget_a.set_mouse_callback(self.on_mouse_moved_a)

        self.spec_widget_b = SpectrogramWidget(lang=self.lang)
        self.spec_tabs.addTab(self.spec_widget_b, self._tr("tab_b"))
        self.spec_widget_b.set_mouse_callback(self.on_mouse_moved_b)

        self.spec_widget_diff = SpectrogramWidget(lang=self.lang)
        self.spec_tabs.addTab(self.spec_widget_diff, self._tr("tab_diff"))

        self.spec_widget_res = SpectrogramWidget(lang=self.lang)
        self.spec_tabs.addTab(self.spec_widget_res, self._tr("tab_res"))

        # Bottom: Inspector & Average
        self.bottom_tabs = QTabWidget()
        self.splitter.addWidget(self.bottom_tabs)

        self.inspector = InspectorWidget(lang=self.lang)
        self.bottom_tabs.addTab(self.inspector, self._tr("tab_inspector"))

        self.average_view = AverageSpectrumWidget(lang=self.lang)
        self.bottom_tabs.addTab(self.average_view, self._tr("tab_avg"))

        # Info bar
        self.lbl_cursor = QLabel(self._tr("cursor_idle"))
        layout.addWidget(self.lbl_cursor)

        self.lbl_diagnostics = QLabel(self._tr("ready"))
        layout.addWidget(self.lbl_diagnostics)

        self.splitter.setSizes([600, 300])

    def apply_language(self, lang):
        self.lang = lang if lang in UI_TEXT else "es"
        self.btn_load_a.setText(self._tr("load_a"))
        self.btn_load_b.setText(self._tr("load_b"))
        if not self.audio_a:
            self.lbl_info_a.setText(self._tr("none_a"))
        if not self.audio_b:
            self.lbl_info_b.setText(self._tr("none_b"))
        self.lbl_fft.setText(self._tr("fft_size"))
        self.lbl_win.setText(self._tr("window"))
        self.lbl_lang.setText(self._tr("lang"))

        self.spec_tabs.setTabText(0, self._tr("tab_a"))
        self.spec_tabs.setTabText(1, self._tr("tab_b"))
        self.spec_tabs.setTabText(2, self._tr("tab_diff"))
        self.spec_tabs.setTabText(3, self._tr("tab_res"))
        self.bottom_tabs.setTabText(0, self._tr("tab_inspector"))
        self.bottom_tabs.setTabText(1, self._tr("tab_avg"))

        self.spec_widget_a.set_language(self.lang)
        self.spec_widget_b.set_language(self.lang)
        self.spec_widget_diff.set_language(self.lang)
        self.spec_widget_res.set_language(self.lang)
        self.inspector.set_language(self.lang)
        self.average_view.set_language(self.lang)

        if not self.audio_a and not self.audio_b:
            self.lbl_cursor.setText(self._tr("cursor_idle"))
            self.lbl_diagnostics.setText(self._tr("ready"))
        else:
            self.recompute()

    def load_a(self):
        file_path, _ = QFileDialog.getOpenFileName(
            self, self._tr("open_a"), "", self._tr("audio_filter")
        )
        if file_path:
            self.audio_a = AudioFile(file_path)
            self.lbl_info_a.setText(f"A: {self.audio_a.filename} | {self.audio_a.sample_rate}Hz")
            self.recompute()

    def load_b(self):
        file_path, _ = QFileDialog.getOpenFileName(
            self, self._tr("open_b"), "", self._tr("audio_filter")
        )
        if file_path:
            self.audio_b = AudioFile(file_path)
            self.lbl_info_b.setText(f"B: {self.audio_b.filename} | {self.audio_b.sample_rate}Hz")
            self.recompute()

    def recompute(self):
        n_fft = int(self.combo_fft.currentText())
        hop_length = n_fft // 4
        window = self.combo_win.currentText()

        diag_a = ""
        diag_b = ""

        if self.audio_a:
            mono_a = self.audio_a.get_mid()
            self.freqs, self.times, self.db_a = compute_stft(mono_a, self.audio_a.sample_rate, n_fft, hop_length, window)
            self.spec_widget_a.set_data(self.db_a, self.freqs, self.times)

            cutoff_freq, pers, _ = detect_spectral_cutoff(self.db_a, self.freqs)
            bw = get_effective_bandwidth(np.mean(self.db_a, axis=1), self.freqs)
            diag_a = f"[A] {self._tr('bw')}: {bw:.0f}Hz"
            if cutoff_freq:
                diag_a += f" | {self._tr('cutoff')}: {cutoff_freq:.0f}Hz"

        if self.audio_b:
            mono_b = self.audio_b.get_mid()
            res_note = ""

            # Align if we have A
            if self.audio_a and self.audio_a.sample_rate == self.audio_b.sample_rate:
                offset, gain_db, pol = align_signals(mono_a, mono_b, self.audio_a.sample_rate)
                if offset < 0:
                    aligned_b = np.pad(mono_b[-offset:], (0, -offset))
                elif offset > 0:
                    aligned_b = np.pad(mono_b, (offset, 0))[:len(mono_b)]
                else:
                    aligned_b = mono_b

                gain_lin = 10**(gain_db/20.0)
                aligned_b = aligned_b * pol / gain_lin

                _, _, self.db_b = compute_stft(aligned_b, self.audio_a.sample_rate, n_fft, hop_length, window)
                self.spec_widget_b.set_data(self.db_b, self.freqs, self.times)

                delta_db = self.db_a - self.db_b
                self.spec_widget_diff.set_data(delta_db, self.freqs, self.times)

                min_len = min(len(mono_a), len(aligned_b))
                res, rms_db = calculate_residual(mono_a[:min_len], aligned_b[:min_len])
                _, _, db_res = compute_stft(res, self.audio_a.sample_rate, n_fft, hop_length, window)
                self.spec_widget_res.set_data(db_res, self.freqs, self.times)
                res_note = f" | {self._tr('residual_rms')}: {rms_db:.1f}dB"

            else:
                freqs_b, times_b, self.db_b = compute_stft(mono_b, self.audio_b.sample_rate, n_fft, hop_length, window)
                self.spec_widget_b.set_data(self.db_b, freqs_b, times_b)

            cutoff_freq_b, pers_b, _ = detect_spectral_cutoff(self.db_b, self.freqs if self.audio_a else freqs_b)
            bw_b = get_effective_bandwidth(np.mean(self.db_b, axis=1), self.freqs if self.audio_a else freqs_b)
            diag_b = f"[B] {self._tr('bw')}: {bw_b:.0f}Hz"
            if cutoff_freq_b:
                diag_b += f" | {self._tr('cutoff')}: {cutoff_freq_b:.0f}Hz"
            diag_b += res_note

        self.lbl_diagnostics.setText(f"{diag_a}   {diag_b}".strip() or self._tr("ready"))
        if self.freqs is not None:
            self.average_view.set_data(self.freqs, self.db_a, self.db_b)

    def on_mouse_moved_a(self, t, f):
        if self.times is not None and self.freqs is not None and self.db_a is not None:
            self.lbl_cursor.setText(f"Cursor A: {t:.3f} s | {f:.1f} Hz")
            idx = np.searchsorted(self.times, t)
            if idx < len(self.times):
                frame_mag = self.db_a[:, idx]
                self.inspector.set_data(self.freqs, frame_mag)

    def on_mouse_moved_b(self, t, f):
        if self.times is not None and self.freqs is not None and self.db_b is not None:
            self.lbl_cursor.setText(f"Cursor B: {t:.3f} s | {f:.1f} Hz")
            idx = np.searchsorted(self.times, t)
            if idx < len(self.times):
                frame_mag = self.db_b[:, idx]
                self.inspector.set_data(self.freqs, frame_mag)
