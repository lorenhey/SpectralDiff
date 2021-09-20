# Arquitectura de SpectralDiff / SpectralDiff Architecture

[Español](#español) · [English](#english)

---

## Español

SpectralDiff está diseñada como una aplicación de escritorio rápida, mantenible y técnicamente precisa.
La pila tecnológica elegida es **Python 3**, con **PyQt6** y **PyQtGraph** para la interfaz, y **NumPy/SciPy/Librosa** para el backend DSP.

### Por qué esta pila tecnológica

Se evaluaron alternativas como Rust, C++, PyQt y Tauri con criterios explícitos: no elegir tecnología por moda, mantener una separación clara entre DSP e interfaz y procesar archivos grandes con rapidez.

Si bien Rust ofrece un backend muy rápido, construir desde cero una interfaz de visualización científica (por ejemplo con `egui`) que maneje espectrogramas interactivos, zoom multirresolución y alineación A/B por correlación cruzada exige mucho esfuerzo de mantenimiento. Python, combinado con `pyqtgraph` (capaz de renderizar millones de puntos con aceleración nativa) y `numpy` (enlazado a bibliotecas C/Fortran optimizadas como BLAS y LAPACK para FFT y DSP), ofrece el mismo rendimiento en el cálculo pesado mientras hace que la interfaz sea más robusta y mantenible. El trabajo intensivo (FFT y correlación cruzada) se ejecuta en código C compilado.

### Módulos principales

#### `audio.py`
Gestiona la lectura de archivos de audio en múltiples formatos mediante `soundfile`. Extrae metadatos básicos, carga los datos en arreglos `float32` normalizados entre -1.0 y 1.0 y calcula un hash SHA-256 para reproducibilidad.

#### `stft.py`
Núcleo del análisis espectral. Utiliza `librosa.stft` para calcular la Transformada de Fourier de Tiempo Corto (STFT) y normaliza la magnitud según la función ventana elegida (Hann, Hamming, Blackman, etc.) para que las amplitudes reflejen niveles físicos consistentes en dBFS.

#### `compare.py`
Implementa la alineación de señales y el cálculo del residuo.
Al cargar la Pista A y la Pista B, `compare.py` utiliza correlación cruzada para determinar el desplazamiento entre ambas señales. Luego estima la diferencia de ganancia comparando la potencia RMS y alinea la Pista B respecto de la Pista A en tiempo y amplitud, permitiendo una prueba de anulación (*null test*) y un espectrograma de diferencia consistentes.

#### `diagnostics.py`
Heurísticas y mediciones cuantitativas:
- **Ancho de banda efectivo**: determina el bin de frecuencia más alto con energía por encima de un piso de ruido.
- **Detección de corte espectral**: identifica filtros pasa-bajos abruptos (*brickwall*, por ejemplo en 16 kHz o 20 kHz) típicos de codificadores MP3/AAC, aportando evidencia cuando un archivo sin pérdida proviene de una fuente con pérdida.

### Capa de interfaz

- `main_window.py`: coordina el flujo de trabajo, gestiona los paneles divisibles y dispara el recálculo cuando cambian los parámetros de la FFT.
- `spectrogram_widget.py`: widget basado en `pyqtgraph.ImageItem` que renderiza la matriz de magnitud STFT con un mapa de color perceptualmente uniforme (`magma`) para representar niveles de energía sin distorsiones visuales.
- `inspector_widget.py`: gráfico de línea que se actualiza en tiempo real al mover el cursor sobre el espectrograma, mostrando la respuesta en frecuencia de esa trama temporal.
- `average_spectrum_widget.py`: calcula y muestra el espectro medio y el espectro de pico de toda la pista sobre un eje de frecuencia logarítmico.

---

## English

SpectralDiff is designed as a fast, maintainable, and scientifically accurate desktop application.
The tech stack chosen is **Python 3**, using **PyQt6** and **PyQtGraph** for the frontend, and **NumPy/SciPy/Librosa** for the DSP backend.

### Why this stack?

Alternatives such as Rust, C++, PyQt, and Tauri were evaluated under explicit criteria: avoid choosing technology for fashion, maintain a clear separation between DSP and UI, and handle large files quickly.

While Rust is exceptionally fast for the backend, developing a custom scientific visualization UI from scratch (or via egui) to handle complex interactive spectrograms, multiresolution zoom, and A/B cross-correlation alignment is very time-consuming. Python, combined with `pyqtgraph` (which uses OpenGL natively to draw millions of data points efficiently) and `numpy` (which binds directly to optimized C/Fortran LAPACK and BLAS libraries for FFT and DSP), provides the same computational speed for DSP operations while making UI iteration significantly more robust and maintainable. The heavy lifting (FFT, cross-correlation) is entirely done in C code under the hood.

### Core Modules

#### `audio.py`
Handles reading audio files across multiple formats using `soundfile`. It extracts basic metadata and reads the data into `float32` arrays, normalized from -1.0 to 1.0. It also computes a SHA-256 hash for reproducibility.

#### `stft.py`
The heart of the spectral analysis. It uses `librosa.stft` to compute the Short-Time Fourier Transform. Crucially, it normalizes the magnitude output based on the chosen window function (Hann, Hamming, Blackman, etc.) so that the resulting amplitudes accurately reflect physical levels (dBFS).

#### `compare.py`
Implements the signal alignment and residual calculations.
When a user loads Track A and Track B, `compare.py` uses cross-correlation to find the exact sample offset between the two signals. It then estimates the gain difference by comparing RMS power, aligning Track B to Track A in both time and amplitude. This makes a true "Null Test" or difference spectrogram mathematically sound.

#### `diagnostics.py`
Heuristics and measurements:
- **Effective Bandwidth**: Finds the highest frequency bin that contains energy above a noise floor.
- **Cutoff Detection**: Identifies steep brick-wall filters (e.g. at 16kHz or 20kHz) typical of MP3/AAC encoders, allowing the application to estimate if a lossless file was transcoded from a lossy source.

### UI Layer

- `main_window.py`: Orchestrates the flow, manages the splitters, and holds the logic for triggering re-computation when FFT parameters change.
- `spectrogram_widget.py`: A `pyqtgraph.ImageItem` based widget that renders the STFT magnitude matrix. It uses a perceptually uniform colormap (`magma`) to accurately represent energy levels without misleading the eye (unlike typical "rainbow" colormaps).
- `inspector_widget.py`: A line plot that updates in real-time as the user hovers over the spectrogram, showing the exact frequency response of that specific time frame.
- `average_spectrum_widget.py`: Calculates and displays the mean and peak spectrum across the entire track, plotting it on a logarithmic frequency axis.
