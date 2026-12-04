"""
MyLearning – Watchdog monitor for C:\\School
Watches for new/modified HTML QCM files and re-runs extract_qcm.py.

Usage:
  pip install watchdog
  python watchdog_monitor.py

The script runs continuously. Press Ctrl+C to stop.
When a new or modified QCM HTML file is detected, it re-extracts all
questions and updates public/data/ues.json.
"""

import sys
import time
import subprocess
import logging
from pathlib import Path
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

SCHOOL = r"C:\School"
EXTRACT_SCRIPT = Path(__file__).parent / "extract_qcm.py"
PYTHON = sys.executable

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("watchdog")


class QCMHandler(FileSystemEventHandler):
    _last_run = 0
    _DEBOUNCE = 3  # seconds

    def _should_process(self, path: str) -> bool:
        p = path.lower()
        return p.endswith(".html") and "qcm_" in Path(p).stem.lower()

    def _run_extract(self):
        now = time.time()
        if now - self._last_run < self._DEBOUNCE:
            return
        self._last_run = now
        log.info("Changement détecté — re-extraction des QCM...")
        result = subprocess.run(
            [PYTHON, str(EXTRACT_SCRIPT)],
            capture_output=True, text=True,
        )
        if result.returncode == 0:
            log.info("✅ Extraction réussie.\n%s", result.stdout)
        else:
            log.error("❌ Échec de l'extraction :\n%s", result.stderr)

    def on_created(self, event):
        if not event.is_directory and self._should_process(event.src_path):
            log.info("Nouveau fichier : %s", event.src_path)
            self._run_extract()

    def on_modified(self, event):
        if not event.is_directory and self._should_process(event.src_path):
            log.info("Fichier modifié : %s", event.src_path)
            self._run_extract()


def main():
    log.info("MyLearning Watchdog démarré — surveillance de %s", SCHOOL)
    log.info("Appuyez sur Ctrl+C pour arrêter.")

    event_handler = QCMHandler()
    observer = Observer()
    observer.schedule(event_handler, SCHOOL, recursive=True)
    observer.start()

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        log.info("Arrêt du watchdog.")
        observer.stop()
    observer.join()


if __name__ == "__main__":
    main()
