# OctoPrint-Tapline

A modern, touch-friendly dashboard for OctoPrint.

## Install (development)

    source ~/oprint/bin/activate
    pip install -e .
    # restart OctoPrint

## Layout

- `octoprint_tapline/__init__.py` – plugin class
- `octoprint_tapline/templates/` – `tapline_ui.jinja2` (standalone page), settings, navbar link
- `octoprint_tapline/static/` – plain JS (OctoPrint socket client) and CSS

## Usage

Tapline is a standalone touch UI (no tab) with job, temperature, move and file screens; see `kiosk/` to run it on a printer touchscreen. Open `http://<octopi>/?ui=tapline`, or enable
"Use Tapline as the default UI" in its settings. Add `?ui=classic` for the stock UI.
