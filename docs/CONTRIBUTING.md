# Contribuir a SpectralDiff / Contributing to SpectralDiff

[Español](#español) · [English](#english)

---

## Español

Gracias por el interés. SpectralDiff busca ser una herramienta de análisis de audio robusta y matemáticamente consistente.

### Filosofía

Antes de contribuir, leé el `README.md` y `docs/architecture.md`. Priorizamos:

1. **Evidencia por sobre veredictos**: si agregás una métrica o diagnóstico, asegurate de que informe lo que mide y no una verdad absoluta.
2. **Rendimiento**: el código DSP debe aprovechar la vectorización de `numpy`. No escribas bucles en Python puro para millones de muestras.
3. **Sobriedad de interfaz**: la interfaz debe verse como un instrumento de laboratorio, no como una aplicación web genérica. Evitá animaciones innecesarias, bordes redondeados o adornos superfluos.

### Entorno de desarrollo

```bash
git clone https://github.com/lorenhey/SpectralDiff.git
cd SpectralDiff
python -m venv venv
source venv/bin/activate  # O venv\Scripts\activate en Windows
pip install -r requirements.txt
```

### Ejecución de pruebas

Verificá siempre que las pruebas pasen antes de enviar un PR.

```bash
python -m unittest discover -s tests
node tests/test_spectral_engine.js
```

Si agregás una funcionalidad DSP nueva (por ejemplo, una métrica), sumá una prueba en `tests/test_dsp.py` contra una señal sintética conocida (archivo de referencia).

### Pull Requests

- Mantené los PR acotados. No mezcles refactorizaciones con nuevas funcionalidades.
- Usá anotaciones de tipos cuando corresponda.
- Documentá las fórmulas matemáticas utilizadas en `docs/` o en los docstrings.

---

## English

First, thank you for your interest! SpectralDiff aims to be a robust, mathematically sound audio analysis tool.

### Philosophy

Before contributing, please read `README.md` and `docs/architecture.md`. We prioritize:

1. **Evidence over Verdicts**: If adding a diagnostic feature, ensure it reports what it measures, not an absolute truth.
2. **Performance**: DSP code should leverage `numpy` vectorization. Do not write pure Python loops for millions of samples.
3. **UI Restraint**: The interface should look like a laboratory instrument, not a generic web app. Avoid unnecessary animations, rounded corners, or "modern" fluff.

### Development Setup

```bash
git clone https://github.com/lorenhey/SpectralDiff.git
cd SpectralDiff
python -m venv venv
source venv/bin/activate  # Or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

### Running Tests

Always ensure tests pass before submitting a PR.

```bash
python -m unittest discover -s tests
node tests/test_spectral_engine.js
```

If you add a new DSP feature (e.g. a new metric), add a test in `tests/test_dsp.py` against a synthetically generated known signal (golden file).

### Pull Requests

- Keep PRs focused. Do not mix refactoring with feature additions.
- Ensure type hints are used where appropriate.
- Document any mathematical formulas used in `docs/` or docstrings.
