# coding=utf-8
from __future__ import absolute_import

import flask
import octoprint.plugin


class TaplinePlugin(
    octoprint.plugin.UiPlugin,
    octoprint.plugin.AssetPlugin,
    octoprint.plugin.TemplatePlugin,
    octoprint.plugin.SettingsPlugin,
    octoprint.plugin.SimpleApiPlugin,
):
    # --- Settings ---
    def get_settings_defaults(self):
        return {
            "theme": "dark",
            "accent": "#4f8cff",
            "make_default": False,  # serve Tapline instead of the stock UI
            "presets": [
                {"name": "PLA", "tool": 200, "bed": 60},
                {"name": "PETG", "tool": 235, "bed": 80},
                {"name": "ABS", "tool": 250, "bed": 100},
            ],
        }

    # --- Standalone UI (like TouchUI / Layer1) ---
    def will_handle_ui(self, request):
        if request.args.get("ui") == "classic":
            return False
        if request.args.get("ui") == "tapline":
            return True
        return bool(self._settings.get_boolean(["make_default"]))

    def on_ui_render(self, now, request, render_kwargs):
        render_kwargs.update(
            dict(
                tapline_theme=self._settings.get(["theme"]),
                tapline_accent=self._settings.get(["accent"]),
                tapline_presets=self._settings.get(["presets"]),
            )
        )
        return flask.make_response(flask.render_template("plugin_tapline/tapline_ui.jinja2", **render_kwargs))

    # --- Templates (settings pane + navbar link back to Tapline) ---
    def get_template_configs(self):
        return [
            {"type": "settings", "template": "tapline_settings.jinja2", "custom_bindings": False},
            {"type": "navbar", "template": "tapline_navbar.jinja2", "custom_bindings": False},
        ]

    def is_template_autoescaped(self):
        return True

    def is_api_protected(self):
        return True

    # --- API (GET /api/plugin/tapline) ---
    def on_api_get(self, request):
        return flask.jsonify(
            state=self._printer.get_state_string(),
            theme=self._settings.get(["theme"]),
        )

    # --- Update info ---
    def get_update_information(self):
        return {
            "tapline": {
                "displayName": "Tapline",
                "displayVersion": self._plugin_version,
                "type": "github_release",
                "user": "yourname",
                "repo": "OctoPrint-Tapline",
                "current": self._plugin_version,
                "pip": "https://github.com/yourname/OctoPrint-Tapline/archive/{target_version}.zip",
            }
        }


__plugin_name__ = "Tapline"
__plugin_pythoncompat__ = ">=3.7,<4"


def __plugin_load__():
    global __plugin_implementation__
    __plugin_implementation__ = TaplinePlugin()

    global __plugin_hooks__
    __plugin_hooks__ = {
        "octoprint.plugin.softwareupdate.check_config": __plugin_implementation__.get_update_information
    }
