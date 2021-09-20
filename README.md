# SpectralDiff

[Español](#español) · [English](#english)

---

## Español

Visor de espectrogramas STFT de audio y herramienta de comparación espectral A/B.

### Características

- Cálculo de espectrograma STFT enventanado y normalizado a dBFS (`librosa` / `scipy.signal`).
- Vista de magnitud FFT de trama única sincronizada con el cursor.
- Alineación por correlación cruzada entre dos señales (desplazamiento en muestras, diferencia de ganancia RMS e inversión de polaridad).
- Cálculo de diferencia espectral (`B - A`) y residuo en el dominio del tiempo.
- Estimación de ancho de banda efectivo y corte persistente de altas frecuencias.
- Interfaz de escritorio construida con PyQt6 y PyQtGraph (`spectraldiff/`), más un módulo STFT autónomo en JavaScript (`js/spectral-engine.js`).

### Requisitos

- Python 3.10+
- Dependencias listadas en `requirements.txt` (`numpy`, `scipy`, `soundfile`, `librosa`, `PyQt6`, `pyqtgraph`, `colorcet`).

### Uso

```bash
pip install -r requirements.txt
python spectraldiff/main.py
```

Para elegir el idioma de la interfaz de escritorio desde línea de comandos:

```bash
python spectraldiff/main.py --lang es
python spectraldiff/main.py --lang en
```

### Pruebas

```bash
PYTHONPATH=. python -m unittest discover tests
node tests/test_spectral_engine.js
```

### Estructura del proyecto

```text
spectraldiff/
  core/
    audio.py         Carga de audio y cálculo de hash SHA-256
    stft.py          STFT normalizada por ventana
    compare.py       Alineación por correlación cruzada, diferencia y residuo
    diagnostics.py   Ancho de banda efectivo y detección de corte espectral
  ui/                Interfaz de escritorio PyQt6 / PyQtGraph
  main.py            Punto de entrada de la aplicación
js/
  spectral-engine.js Implementación autónoma de FFT/STFT en JS
tests/               Pruebas unitarias en Python/JS y archivos WAV sintéticos
```

### Licencia

El código original, las pruebas, los archivos sintéticos de referencia y la documentación de este repositorio se dedican al dominio público bajo [CC0 1.0 Universal](LICENSE). Las dependencias externas conservan sus respectivas licencias.

---

## English

Audio STFT spectrogram viewer and A/B spectral comparison tool.

### Features

- Windowed STFT spectrogram computation normalized to dBFS (`librosa` / `scipy.signal`).
- Cursor-linked single-frame FFT magnitude view.
- Cross-correlation alignment between two signals (sample offset, RMS gain difference, polarity inversion).
- Spectral difference (`B - A`) and time-domain residual calculation.
- Effective bandwidth and persistent high-frequency cutoff estimation.
- Desktop interface built with PyQt6 and PyQtGraph (`spectraldiff/`), plus a standalone JavaScript STFT module (`js/spectral-engine.js`).

### Requirements

- Python 3.10+
- Dependencies listed in `requirements.txt` (`numpy`, `scipy`, `soundfile`, `librosa`, `PyQt6`, `pyqtgraph`, `colorcet`).

### Usage

```bash
pip install -r requirements.txt
python spectraldiff/main.py
```

To select the desktop interface language from the command line:

```bash
python spectraldiff/main.py --lang es
python spectraldiff/main.py --lang en
```

### Tests

```bash
PYTHONPATH=. python -m unittest discover tests
node tests/test_spectral_engine.js
```

### Project Layout

```text
spectraldiff/
  core/
    audio.py         Audio loading and SHA-256 hashing
    stft.py          Window-normalized STFT
    compare.py       Cross-correlation alignment, difference, residual
    diagnostics.py   Effective bandwidth and cutoff detection
  ui/                PyQt6 / PyQtGraph desktop interface
  main.py            Application entry point
js/
  spectral-engine.js Standalone JS FFT/STFT implementation
tests/               Python and JS unit tests and synthetic WAV fixtures
```

### License

Original code, tests, synthetic fixtures, and documentation in this repository are dedicated to the public domain under [CC0 1.0 Universal](LICENSE). External dependencies retain their own licenses.
