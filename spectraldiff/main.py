"""Punto de entrada de la aplicación de escritorio SpectralDiff. / SpectralDiff desktop application entry point."""

import argparse
import sys
from PyQt6.QtWidgets import QApplication
from spectraldiff.ui.main_window import MainWindow


def parse_args(argv=None):
    parser = argparse.ArgumentParser(
        prog="spectraldiff",
        description=(
            "Visor de espectrogramas STFT de audio y comparación A/B. / "
            "Audio STFT spectrogram viewer and A/B comparison tool."
        ),
    )
    parser.add_argument(
        "--lang",
        choices=["es", "en"],
        default="es",
        help="Idioma de la interfaz (es|en) / Interface language (es|en)",
    )
    return parser.parse_known_args(argv)


def main():
    args, qt_args = parse_args(sys.argv[1:])
    app = QApplication([sys.argv[0]] + qt_args)

    app.setStyle("Fusion")

    window = MainWindow(lang=args.lang)
    window.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
