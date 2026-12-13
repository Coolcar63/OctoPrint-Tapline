(function () {
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var body = document.body;

    OctoPrint.options.baseurl = BASEURL;

    var step = 10;
    var pending = { tool: 0, bed: 0 };
    var flags = {};

    function fmtTemp(t) { return t && t.actual != null ? Math.round(t.actual) + "°C" : "–"; }
    function fmtTarget(t) { return t && t.target ? " → " + Math.round(t.target) + "°" : ""; }
    function fmtTime(s) {
        if (s == null) return "–";
        var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
        return (h ? h + "h " : "") + m + "m left";
    }

    // ---------- live data ----------
    OctoPrint.socket.onMessage("current", function (msg) {
        var d = msg.data;
        flags = d.state.flags || {};
        $("#tl-state").textContent = d.state.text;

        var job = flags.printing || flags.paused || flags.pausing || flags.cancelling;
        var busy = flags.printing || flags.paused || flags.pausing || flags.cancelling;
        body.classList.toggle("offline", !flags.operational);
        body.classList.toggle("busy", !!busy);
        body.classList.toggle("has-job", !!job);

        var pct = d.progress && d.progress.completion != null ? Math.round(d.progress.completion) : 0;
        $("#tl-progress").textContent = pct + "%";
        $("#tl-bar-fill").style.width = pct + "%";
        $("#tl-file").textContent = (d.job && d.job.file && d.job.file.name) || "–";
        $("#tl-eta").textContent = fmtTime(d.progress && d.progress.printTimeLeft);
        $("#btn-pause").textContent = flags.paused ? "Resume" : "Pause";

        if (d.temps && d.temps.length) {
            var t = d.temps[d.temps.length - 1];
            $("#tl-hotend").textContent = fmtTemp(t.tool0);
            $("#tl-hotend-t").textContent = fmtTarget(t.tool0);
            $("#tl-bed").textContent = fmtTemp(t.bed);
            $("#tl-bed-t").textContent = fmtTarget(t.bed);
        }
    });
    OctoPrint.socket.onMessage("connected", function () { $("#tl-state").textContent = "Connected"; });
    OctoPrint.socket.connect();

    // ---------- modal ----------
    var modal = $("#modal"), onYes = null;
    function ask(text, yes) {
        $("#modal-text").textContent = text;
        onYes = yes;
        modal.hidden = false;
    }
    $("#modal-no").onclick = function () { modal.hidden = true; };
    $("#modal-yes").onclick = function () { modal.hidden = true; if (onYes) onYes(); };

    // ---------- navigation ----------
    $$(".tabbar button").forEach(function (b) {
        b.onclick = function () {
            $$(".tabbar button").forEach(function (x) { x.classList.toggle("on", x === b); });
            $$(".view").forEach(function (v) { v.classList.toggle("active", v.id === "view-" + b.dataset.view); });
            if (b.dataset.view === "files") loadFiles();
        };
    });

    // ---------- job controls ----------
    $$("[data-act]").forEach(function (b) {
        b.onclick = function () {
            switch (b.dataset.act) {
                case "pause": OctoPrint.job.togglePause(); break;
                case "cancel": ask("Cancel the current print?", function () { OctoPrint.job.cancel(); }); break;
                case "set-tool": OctoPrint.printer.setToolTargetTemperatures({ tool0: pending.tool }); break;
                case "set-bed": OctoPrint.printer.setBedTargetTemperature(pending.bed); break;
                case "cooldown":
                    OctoPrint.printer.setToolTargetTemperatures({ tool0: 0 });
                    OctoPrint.printer.setBedTargetTemperature(0);
                    break;
            }
        };
    });

    // ---------- temperature ----------
    $$(".stepper").forEach(function (st) {
        var kind = st.dataset.kind;
        $$("button", st).forEach(function (b) {
            b.onclick = function () {
                pending[kind] = Math.max(0, Math.min(kind === "bed" ? 130 : 300, pending[kind] + parseInt(b.dataset.d, 10)));
                $("#pend-" + kind).textContent = pending[kind];
            };
        });
    });
    var presetBox = $("#presets");
    (window.TAPLINE_PRESETS || []).forEach(function (p) {
        var b = document.createElement("button");
        b.className = "needs-printer";
        b.textContent = p.name + " " + p.tool + "/" + p.bed;
        b.onclick = function () {
            OctoPrint.printer.setToolTargetTemperatures({ tool0: p.tool });
            OctoPrint.printer.setBedTargetTemperature(p.bed);
        };
        presetBox.appendChild(b);
    });

    // ---------- move ----------
    $$("[data-step]").forEach(function (b) {
        b.onclick = function () {
            step = parseFloat(b.dataset.step);
            $$("[data-step]").forEach(function (x) { x.classList.toggle("on", x === b); });
        };
    });
    $$("[data-jog]").forEach(function (b) {
        b.onclick = function () {
            var parts = b.dataset.jog.split(":"), o = {};
            o[parts[0]] = parts[1] === "+" ? step : -step;
            OctoPrint.printer.jog(o);
        };
    });
    $$("[data-home]").forEach(function (b) {
        b.onclick = function () { OctoPrint.printer.home(b.dataset.home.split(",")); };
    });
    $$("[data-ext]").forEach(function (b) {
        b.onclick = function () { OctoPrint.printer.extrude(parseInt(b.dataset.ext, 10)); };
    });

    // ---------- files ----------
    function loadFiles() {
        var ul = $("#file-list");
        ul.innerHTML = "<li class='muted'>Loading…</li>";
        OctoPrint.files.listForLocation("local", true).done(function (r) {
            var out = [];
            (function walk(items) {
                items.forEach(function (f) {
                    if (f.type === "folder") { walk(f.children || []); }
                    else if (f.type === "machinecode") { out.push(f); }
                });
            })(r.files || []);
            out.sort(function (a, b) { return (b.date || 0) - (a.date || 0); });
            ul.innerHTML = "";
            if (!out.length) { ul.innerHTML = "<li class='muted'>No files</li>"; return; }
            out.forEach(function (f) {
                var li = document.createElement("li");
                li.textContent = f.display || f.name;
                li.onclick = function () {
                    ask("Print " + (f.display || f.name) + "?", function () {
                        OctoPrint.files.select("local", f.path || f.name, true);
                        $(".tabbar button[data-view=home]").click();
                    });
                };
                ul.appendChild(li);
            });
        }).fail(function () { ul.innerHTML = "<li class='muted'>Could not load files (logged in?)</li>"; });
    }
})();
