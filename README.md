# SpectralDiff

> **See what changed in the sound.**
> A spectral microscope for audio.

**Browser Workbench (offline-capable):** [https://lorenhey.github.io/SpectralDiff/](https://lorenhey.github.io/SpectralDiff/)

SpectralDiff is a tool for musicians, audio engineers, and researchers to visualize, inspect, and quantitatively compare the spectral content of audio signals.

While standard spectrogram viewers like Spek show the spectrum of a single file, SpectralDiff focuses on **comparison and measurable evidence**: STFT difference spectrograms, instantaneous FFT slices, cross-correlation alignment, and cutoff persistence diagnostics.

## Browser Workbench vs Desktop Application

- **Browser Workbench (`index.html`, `css/style.css`, `js/`)**: Pure HTML, CSS, and JavaScript with zero external CDN dependencies. Runs `js/spectral-engine.js` locally in the browser against deterministic synthetic A/B benchmark pairs (MP3 128 kbps cutoff, 96 kHz upsampled CD, high-shelf EQ + 50 Hz hum, hard-clipped limiter, and lossless null baseline), displaying Reference (A), Target (B), and Difference (B − A) spectrograms, a synchronized instantaneous FFT slice, cross-correlation lag/gain/polarity readouts, and Markdown/JSON report export. Supports `System` (default), `Dark`, and `Light` themes.
- **Desktop Application (`spectraldiff/`)**: Python 3 + PyQt6 + PyQtGraph client for loading local audio files (WAV, FLAC, OGG, MP3, AIFF via `soundfile`) with OpenGL-accelerated spectrograms, A/B cross-correlation alignment, residual null calculation, average/peak spectrum plots, and cutoff heuristics.

## Core Capabilities

- **STFT Spectrograms**: Windowed Short-Time Fourier Transform normalized to dBFS with calibrated frequency/time axes and intensity scale bars.
- **Instantaneous FFT Slice Inspector**: Scrub over any spectrogram to inspect the exact STFT frame magnitude curve for Reference (A) and Target (B), with click-to-lock cursor readout.
- **A/B Cross-Correlation Alignment**: Estimates sample lag, RMS gain difference, and polarity inversion before spectral comparison or residual computation.
- **Difference Spectrogram (B − A)**: Diverging scale highlighting attenuated bands, boosted shelving, and harmonic splatter.
- **Quantitative Diagnostics (Evidence over Verdict)**:
  - **Effective Bandwidth**: Highest frequency bin with energy above the noise floor threshold.
  - **Persistent Cutoff Detection**: Measures cutoff frequency and per-frame persistence rather than issuing opaque quality scores.

## Running the Desktop Application

### Prerequisites
- Python 3.10+
- Install dependencies:

```bash
pip install -r requirements.txt
```

### Launch

```bash
python spectraldiff/main.py
```

## Running Tests

```bash
# Python DSP tests
PYTHONPATH=. python -m unittest discover tests

# Browser engine tests (Node.js)
node tests/test_spectral_engine.js
```

## Architecture

- `spectraldiff/core/audio.py`: Audio loading and SHA-256 hashing via `soundfile`.
- `spectraldiff/core/stft.py`: Window-normalized STFT computation via `librosa` and `scipy.signal`.
- `spectraldiff/core/compare.py`: Cross-correlation alignment, difference spectrogram, and time-domain residual.
- `spectraldiff/core/diagnostics.py`: Effective bandwidth and persistent cutoff estimation.
- `spectraldiff/ui/`: Desktop GUI built with PyQt6 and PyQtGraph.
- `js/spectral-engine.js`, `js/app.js`, `index.html`, `css/style.css`: Standalone browser STFT workbench.

## Public Domain Dedication (CC0 1.0 Universal)

All original works in this repository — including the Python and JavaScript source code, unit tests, synthetically generated audio test fixtures, documentation, and static web interface — are dedicated to the **Public Domain** under the [CC0 1.0 Universal (CC0 1.0) Public Domain Dedication](https://creativecommons.org/publicdomain/zero/1.0/). See the complete legal text in [LICENSE](LICENSE).

### Scope and External Dependencies

No third-party code, fonts, icons, or copyrighted datasets are embedded or vendored in this repository. External third-party libraries installed separately via package managers (`NumPy`, `SciPy`, `SoundFile`/`libsndfile`, `Librosa`, `PyQt6`, `PyQtGraph`, `colorcet`) and GitHub Actions workflow actions remain subject to their own respective licenses.
