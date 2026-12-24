// The Market data tabs on /gas-spot-market/: four charts, the price history table and the auction panel, drawn from the
// page's gasData (src/lib/spot/figures.js describes it).
import Chart from "chart.js/auto";
import { chartSvg } from "./chart-svg.js";

const gasData = window.gasData;

document.addEventListener("DOMContentLoaded", function () {

    const chartInstances = {};

    // Map Kadence tab ids -> your container ids
    const tabToChartMap = {
        "tab-dailypricebrhistory": "chart-dailypricehistory",
        "tab-forecastvsactualprice": "chart-forecastvsactualprice",
        "tab-monthlyvolumehistory": "chart-monthlyvolumehistory",
        "tab-dailyvolumehistory": "chart-dailyvolumehistory",
        "tab-pricehistorybrtable": "chart-pricehistory",
        "tab-bidinformationandscheduledgas": "chart-bidinformationandscheduledgas"
    };

    const DAILY_CHART_MOBILE_MQ = "(max-width: 639px)";
    const DAILY_CHART_TINY_MQ = "(max-width: 359px)";

    function gasChartViewportHeight() {
        const vv = window.visualViewport;
        return vv && typeof vv.height === "number" ? vv.height : window.innerHeight;
    }

    function gasChartStickyHeaderBottom() {
        const el =
            document.querySelector("#masthead") ||
            document.querySelector(".site-main-header-wrap") ||
            document.querySelector(".site-header") ||
            document.querySelector("header.site-header");
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return Math.max(0, r.bottom);
    }

    /**
     * Fit the whole chart block (toolbar + canvas + hint) into the visible viewport.
     * Triggered by the "Resize graph" toolbar button on Chart.js tabs.
     */
    function applyGasChartViewportFit(container, chart, opts) {
        if (!container || !chart) return;
        const o = opts || {};
        const minFitHeight = typeof o.minHeight === "number" ? o.minHeight : 550;
        const scrollYBefore = window.scrollY;
        const rect = container.getBoundingClientRect();
        const vh = gasChartViewportHeight();
        const hb = gasChartStickyHeaderBottom();
        const topBound = Math.max(rect.top, hb);
        const bottomPad = 24;
        const h = Math.max(minFitHeight, Math.max(260, Math.floor(vh - topBound - bottomPad)));
        container.classList.add("gas-chart-wrap--viewport-fit");
        container.style.height = h + "px";
        container.style.maxHeight = h + "px";
        container.style.overflow = "hidden";
        const host = container.querySelector(".gas-chart-canvas-host");
        if (host) {
            host.style.minHeight = "0";
            host.style.height = "auto";
        }
        requestAnimationFrame(() => {
            // Prevent page jump caused by height/layout changes.
            if (typeof scrollYBefore === "number") {
                window.scrollTo({ top: scrollYBefore, left: 0, behavior: "auto" });
            }
            if (chart && typeof chart.resize === "function") {
                chart.resize();
                chart.update("none");
            }
        });
    }

    function wireGasChartResizeGraphButton(container, chart, resizeBtn) {
        if (!container || !chart || !resizeBtn) return;
        resizeBtn.addEventListener("click", () => applyGasChartViewportFit(container, chart, { minHeight: 550 }));
    }

    function emIconSvg(name) {
        if (name === "calendar") {
            return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
        }
        if (name === "resize") {
            return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;
        }
        return "";
    }

    function buildCompactToolbar(containerId, dataMinPk, dataMaxPk, inputIdSuffixes) {
        const toolbar = document.createElement("div");
        toolbar.className = "gas-chart-daily-toolbar gas-chart-daily-toolbar--compact";

        const top = document.createElement("div");
        top.className = "gas-chart-toolbar-top";

        const actions = document.createElement("div");
        actions.className = "gas-chart-toolbar-actions";

        const dateBtn = document.createElement("button");
        dateBtn.type = "button";
        dateBtn.className = "gas-chart-icon-btn gas-chart-icon-btn--date-range button";
        dateBtn.setAttribute("aria-label", "Date range");
        dateBtn.innerHTML = emIconSvg("calendar") + '<span class="gas-chart-icon-btn__label">Date range</span>';

        const resizeBtn = document.createElement("button");
        resizeBtn.type = "button";
        resizeBtn.className = "gas-chart-icon-btn gas-chart-icon-btn--fit-screen button";
        resizeBtn.setAttribute("aria-label", "Fit to screen");
        resizeBtn.innerHTML = emIconSvg("resize") + '<span class="gas-chart-icon-btn__label">Fit to screen</span>';

        const dl = buildDownloadMenu();

        actions.appendChild(dateBtn);
        actions.appendChild(resizeBtn);
        actions.appendChild(dl.wrap);
        top.appendChild(actions);

        const panel = document.createElement("div");
        panel.className = "gas-chart-toolbar-panel";
        panel.hidden = true;

        const row = document.createElement("div");
        row.className = "gas-chart-toolbar-panel__row";

        const fromWrap = document.createElement("div");
        fromWrap.className = "gas-chart-daily-toolbar__field";
        const fromLbl = document.createElement("label");
        fromLbl.className = "gas-chart-daily-toolbar__label";
        fromLbl.htmlFor = `${containerId}-${inputIdSuffixes.from}`;
        fromLbl.textContent = "From";
        const fromInput = document.createElement("input");
        fromInput.type = "month";
        fromInput.id = `${containerId}-${inputIdSuffixes.from}`;
        fromInput.className = "gas-chart-daily-toolbar__input";
        fromInput.min = periodKeyToMonthValue(dataMinPk);
        fromInput.max = periodKeyToMonthValue(dataMaxPk);
        fromInput.value = periodKeyToMonthValue(dataMinPk);
        fromWrap.appendChild(fromLbl);
        fromWrap.appendChild(fromInput);

        const toWrap = document.createElement("div");
        toWrap.className = "gas-chart-daily-toolbar__field";
        const toLbl = document.createElement("label");
        toLbl.className = "gas-chart-daily-toolbar__label";
        toLbl.htmlFor = `${containerId}-${inputIdSuffixes.to}`;
        toLbl.textContent = "To";
        const toInput = document.createElement("input");
        toInput.type = "month";
        toInput.id = `${containerId}-${inputIdSuffixes.to}`;
        toInput.className = "gas-chart-daily-toolbar__input";
        toInput.min = periodKeyToMonthValue(dataMinPk);
        toInput.max = periodKeyToMonthValue(dataMaxPk);
        toInput.value = periodKeyToMonthValue(dataMaxPk);
        toWrap.appendChild(toLbl);
        toWrap.appendChild(toInput);

        const resetBtn = document.createElement("button");
        resetBtn.type = "button";
        resetBtn.className = "gas-chart-daily-toolbar__reset button";
        resetBtn.textContent = "Reset";

        row.appendChild(fromWrap);
        row.appendChild(toWrap);
        row.appendChild(resetBtn);
        panel.appendChild(row);

        dateBtn.addEventListener("click", () => {
            const next = !panel.hidden;
            panel.hidden = next;
        });

        toolbar.appendChild(top);
        toolbar.appendChild(panel);

        return { toolbar, dl, fromInput, toInput, resetBtn, resizeBtn, panel };
    }

    // --- Helpers -------------------------------------------------------------

    const norm = (k) => (k || "").toString().toLowerCase().replace(/[^a-z0-9]/g, "");

    function getVal(row, keys) {
        const map = {};
        Object.keys(row || {}).forEach(k => map[norm(k)] = row[k]);

        for (let k of keys) {
            const v = map[norm(k)];
            if (v !== undefined && v !== null && v !== "") return v;
        }
        return "";
    }

    function downloadBlob(filename, blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename || "download";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    function downloadTextFile(filename, text, mime) {
        const blob = new Blob([String(text || "")], { type: mime || "text/plain;charset=utf-8" });
        downloadBlob(filename, blob);
    }

    function downloadCanvasPng(canvas, filename) {
        if (!canvas || typeof canvas.toDataURL !== "function") {
            throw new Error("Canvas export unavailable.");
        }
        const url = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = url;
        a.download = filename || "chart.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
    }

    function downloadCanvasPngWithTitle(canvas, title, filename, legendItems) {
        if (!canvas) throw new Error("Canvas export unavailable.");

        const srcW = canvas.width || 0;
        const srcH = canvas.height || 0;
        if (srcW <= 0 || srcH <= 0) throw new Error("Canvas export unavailable.");

        const pad = 24;
        const titleH = 44;
        const items = Array.isArray(legendItems) ? legendItems.filter(Boolean) : [];
        const legendLineH = 20;
        const legendH = items.length ? (items.length * legendLineH + 10) : 0;
        const out = document.createElement("canvas");
        out.width = srcW + pad * 2;
        out.height = srcH + pad * 2 + titleH + legendH;

        const ctx = out.getContext("2d");
        if (!ctx) throw new Error("Canvas export unavailable.");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, out.width, out.height);

        const t = String(title || "").trim();
        if (t) {
            ctx.fillStyle = "#111111";
            ctx.font = "700 20px Arial, Helvetica, sans-serif";
            ctx.textBaseline = "top";
            ctx.fillText(t, pad, pad);
        }

        // chart image
        const img = new Image();
        img.onload = () => {
            ctx.drawImage(img, pad, pad + titleH, srcW, srcH);

            if (items.length) {
                const y = pad + titleH + srcH + 26;
                ctx.font = "600 13px Arial, Helvetica, sans-serif";
                ctx.textBaseline = "middle";

                // Single centered legend line (dot + text) * N.
                const dotR = 5;
                const dotTextGap = 8;
                const itemGap = 20;

                const widths = items.map((it) => {
                    const name = String(it.name || "").trim();
                    const tw = name ? ctx.measureText(name).width : 0;
                    return (dotR * 2) + dotTextGap + tw;
                });
                const total = widths.reduce((a, b) => a + b, 0) + itemGap * Math.max(0, items.length - 1);
                let x = Math.max(pad, (out.width - total) / 2);

                for (let i = 0; i < items.length; i++) {
                    const it = items[i];
                    const name = String(it.name || "").trim();
                    const color = String(it.color || "#111111");
                    if (!name) continue;

                    ctx.fillStyle = color;
                    ctx.beginPath();
                    ctx.arc(x + dotR, y, dotR, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = "#111111";
                    ctx.fillText(name, x + dotR * 2 + dotTextGap, y);

                    x += widths[i] + itemGap;
                }
            }

            const url = out.toDataURL("image/png");
            const a = document.createElement("a");
            a.href = url;
            a.download = filename || "chart.png";
            document.body.appendChild(a);
            a.click();
            a.remove();
        };
        img.src = canvas.toDataURL("image/png");
    }

    function csvEscapeCell(v) {
        const s = v === null || v === undefined ? "" : String(v);
        if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
        return s;
    }

    function buildCsvFromSlice(labels, series, formatter) {
        const labs = labels || [];
        const sers = Array.isArray(series) ? series : [];
        const fmt = typeof formatter === "function" ? formatter : (v) => (v === null || v === undefined ? "" : String(v));

        const out = [];
        out.push(["Month", ...sers.map(s => s.name || "Series")].map(csvEscapeCell).join(","));
        for (let i = 0; i < labs.length; i++) {
            const row = [labs[i] ?? ""];
            for (const s of sers) {
                const v = s.data && s.data.length > i ? s.data[i] : "";
                row.push(fmt(v, s));
            }
            out.push(row.map(csvEscapeCell).join(","));
        }
        return out.join("\n");
    }

    function buildDownloadMenu() {
        const wrap = document.createElement("div");
        wrap.className = "gas-chart-download";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "gas-chart-download__btn button";
        btn.setAttribute("aria-label", "Download");
        btn.innerHTML =
            '<span class="gas-chart-download__icon" aria-hidden="true">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>' +
            '<polyline points="7 10 12 15 17 10"/>' +
            '<line x1="12" y1="15" x2="12" y2="3"/>' +
            "</svg></span>";

        const menu = document.createElement("div");
        menu.className = "gas-chart-download__menu";
        menu.setAttribute("role", "menu");
        menu.hidden = true;

        const mkItem = (label) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "gas-chart-download__item";
            b.textContent = label;
            return b;
        };

        const itemSvg = mkItem("Download SVG");
        const itemPng = mkItem("Download PNG");
        const itemCsv = mkItem("Download CSV");

        menu.appendChild(itemSvg);
        menu.appendChild(itemPng);
        menu.appendChild(itemCsv);
        wrap.appendChild(btn);
        wrap.appendChild(menu);

        const closeMenu = () => (menu.hidden = true);
        const openMenu = () => (menu.hidden = false);
        const toggleMenu = () => (menu.hidden ? openMenu() : closeMenu());

        btn.addEventListener("click", (e) => {
            e.preventDefault();
            toggleMenu();
        });

        document.addEventListener("click", (e) => {
            if (!wrap.contains(e.target)) closeMenu();
        });

        return { wrap, itemCsv, itemPng, itemSvg, closeMenu, btn };
    }

    function wireDownloads(dl, opts) {
        const getSlice = opts.getSlice;
        const getSvgPayload = opts.getSvgPayload;
        const buildCsv = opts.buildCsv;
        const getPngCanvas = opts.getPngCanvas;
        const getTitle = opts.getTitle;
        const getLegendItems = opts.getLegendItems;
        const filenameBase = opts.filenameBase || "chart";

        dl.itemCsv.addEventListener("click", () => {
            dl.closeMenu();
            try {
                const csv = buildCsv(getSlice());
                downloadTextFile(`${filenameBase}-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv;charset=utf-8");
            } catch (e) {
                console.error(e);
                alert("CSV export failed. Please try again.");
            }
        });

        dl.itemPng.addEventListener("click", () => {
            dl.closeMenu();
            try {
                const canvas = getPngCanvas();
                const title = typeof getTitle === "function" ? getTitle() : "";
                const legend = typeof getLegendItems === "function" ? getLegendItems() : [];
                downloadCanvasPngWithTitle(canvas, title, `${filenameBase}-${new Date().toISOString().slice(0, 10)}.png`, legend);
            } catch (e) {
                console.error(e);
                alert("PNG export failed. Please try again.");
            }
        });

        dl.itemSvg.addEventListener("click", () => {
            dl.closeMenu();
            try {
                dl.btn.disabled = true;
                dl.btn.classList.add("is-loading");
                const payload = getSvgPayload(getSlice());
                const blob = new Blob([chartSvg(payload)], { type: "image/svg+xml;charset=utf-8" });
                downloadBlob(`${filenameBase}-${new Date().toISOString().replace(/[:.]/g, "-")}.svg`, blob);
            } catch (e) {
                console.error(e);
                alert("SVG export failed. Please try again.");
            } finally {
                dl.btn.disabled = false;
                dl.btn.classList.remove("is-loading");
            }
        });
    }

    function axisFromChartScale(scale, fallback) {
        const out = { ...(fallback || {}) };
        if (!scale) return out;
        const min = Number.isFinite(scale.min) ? Number(scale.min) : (Number.isFinite(out.min) ? out.min : undefined);
        const max = Number.isFinite(scale.max) ? Number(scale.max) : (Number.isFinite(out.max) ? out.max : undefined);
        if (Number.isFinite(min)) out.min = min;
        if (Number.isFinite(max)) out.max = max;

        const stepOpt = scale.options && scale.options.ticks ? scale.options.ticks.stepSize : undefined;
        if (Number.isFinite(stepOpt)) out.step = Number(stepOpt);

        return out;
    }

    function num(v) {
        if (v === null || v === undefined) return 0;
        const s = String(v).replace(/[^0-9.\-]/g, "");
        return s === "" ? 0 : parseFloat(s);
    }

    /** Price cell to number, or null when missing or placeholder (e.g. $-) */
    function parsePriceValue(v) {
        if (v === null || v === undefined) return null;
        const raw = String(v).trim();
        if (raw === "" || /^[\$\s]*\-[\s]*$/.test(raw)) return null;
        const s = raw.replace(/[^0-9.\-]/g, "");
        if (s === "" || s === "-" || s === ".") return null;
        const n = parseFloat(s);
        return Number.isFinite(n) ? n : null;
    }

    function findKeyAmong(obj, names) {
        if (!obj) return null;
        for (const name of names) {
            const hit = Object.keys(obj).find(k =>
                k.toLowerCase().replace(/\s+/g, "") === name.toLowerCase().replace(/\s+/g, "")
            );
            if (hit) return hit;
        }
        return null;
    }

    const MONTH_MAP = {
        jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
        jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
    };

    function labelMonthYearParts(label) {
        // Accept: "Jul 09", "Jul-09", "Jul/09", "Jul 2009", "Jul-2009"
        const m = String(label).trim().match(/^([A-Za-z]+)[\s/-]+(\d{1,4})$/);
        if (!m) return null;
        const monKey = m[1].toLowerCase().slice(0, 3);
        const mm = MONTH_MAP[monKey];
        const yr = parseInt(m[2], 10);
        if (!mm || !Number.isFinite(yr)) return null;
        const yyyy =
            yr >= 1000
                ? yr
                : yr >= 70
                    ? 1900 + yr
                    : 2000 + yr;
        return { mm, yyyy };
    }

    /** "Jul 09" style labels -> sortable period key (year * 12 + month) */
    function labelToPeriodKey(label) {
        const p = labelMonthYearParts(label);
        if (!p) return null;
        return p.yyyy * 12 + p.mm;
    }

    /** YYYY-MM (or YYYY-MM-DD) uses same numeric key as labelToPeriodKey */
    function periodIsoToKey(iso) {
        const s = String(iso).trim();
        let m = s.match(/^(\d{4})-(\d{2})$/);
        if (!m) {
            m = s.match(/^(\d{4})-(\d{2})-\d{2}/);
        }
        if (!m) return null;
        return parseInt(m[1], 10) * 12 + parseInt(m[2], 10);
    }

    function periodKeyToIso(pk) {
        if (!Number.isFinite(pk)) return null;
        const y = Math.floor((pk - 1) / 12);
        const mo = pk - y * 12;
        return `${y}-${String(mo).padStart(2, "0")}`;
    }

    const PRICE_TABLE_HDR_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

    function formatPriceHistoryTableHeader(iso) {
        const m = String(iso).match(/^(\d{4})-(\d{2})$/);
        if (!m) return String(iso);
        const mi = parseInt(m[2], 10) - 1;
        return `${PRICE_TABLE_HDR_MONTHS[mi]} ${m[1]}`;
    }

    function formatPriceHistoryMoney(val) {
        if (val === null || val === undefined || !Number.isFinite(Number(val))) return "—";
        return `$${Number(val).toFixed(2)}`;
    }

    const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    /** Tooltip title like reference - "01 Nov 2018" */
    function formatDailyTooltipTitle(label) {
        const p = labelMonthYearParts(label);
        if (!p) return String(label);
        return `01 ${MONTH_ABBR[p.mm - 1]} ${p.yyyy}`;
    }

    function gasCsvRowsOk(rows) {
        return Array.isArray(rows) && rows.length > 0;
    }

    /**
     * Clears the tab loader and shows a no-data state (Chart.js tabs when options are empty or CSV columns do not match).
     */
    function mountGasCsvEmptyState(containerId, mainMessage) {
        const el = document.getElementById(containerId);
        if (!el) return;
        if (chartInstances[containerId]) {
            try {
                chartInstances[containerId].destroy();
            } catch (err) {
                /* ignore */
            }
            delete chartInstances[containerId];
        }
        el.querySelectorAll(".gas-tab-loader").forEach((n) => n.remove());
        [...el.classList].filter((c) => c.startsWith("gas-")).forEach((c) => el.classList.remove(c));
        el.innerHTML = "";
        el.style.minHeight = "";
        el.classList.add("gas-chart-wrap", "gas-chart-wrap--empty");
        const wrap = document.createElement("div");
        wrap.className = "gas-chart-empty";
        wrap.setAttribute("role", "status");
        const p = document.createElement("p");
        p.className = "gas-chart-empty__text";
        p.textContent = mainMessage;
        wrap.appendChild(p);
        el.appendChild(wrap);
    }

    /** Monthly Volume tab only */
    const monthlyVolumeCrosshairPlugin = {
        id: "gasMonthlyVolumeCrosshair",
        afterDatasetsDraw(chart) {
            let x = chart.tooltip?.caretX;
            if (x == null && chart.tooltip && typeof chart.tooltip.x === "number") {
                x = chart.tooltip.x;
            }
            if (x == null) {
                const act = chart.getActiveElements();
                if (!act.length) return;
                const el = act[0].element;
                if (el && typeof el.x === "number") x = el.x;
            }
            if (x == null) return;
            const { ctx, chartArea } = chart;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(x, chartArea.top);
            ctx.lineTo(x, chartArea.bottom);
            ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.restore();
        }
    };

    /** Daily Volume History tab only */
    const dailyVolumeCrosshairPlugin = {
        id: "gasDailyVolumeCrosshair",
        afterDatasetsDraw(chart) {
            let x = chart.tooltip?.caretX;
            if (x == null && chart.tooltip && typeof chart.tooltip.x === "number") {
                x = chart.tooltip.x;
            }
            if (x == null) {
                const act = chart.getActiveElements();
                if (!act.length) return;
                const el = act[0].element;
                if (el && typeof el.x === "number") x = el.x;
            }
            if (x == null) return;
            const { ctx, chartArea } = chart;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(x, chartArea.top);
            ctx.lineTo(x, chartArea.bottom);
            ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.restore();
        }
    };

    /** Vertical dashed line at hover (gasTrading-style crosshair) */
    const dailyPriceCrosshairPlugin = {
        id: "gasDailyCrosshair",
        afterDatasetsDraw(chart) {
            let x = chart.tooltip?.caretX;
            if (x == null && chart.tooltip && typeof chart.tooltip.x === "number") {
                x = chart.tooltip.x;
            }
            if (x == null) {
                const act = chart.getActiveElements();
                if (!act.length) return;
                const el = act[0].element;
                if (el && typeof el.x === "number") x = el.x;
            }
            if (x == null) return;
            const { ctx, chartArea } = chart;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(x, chartArea.top);
            ctx.lineTo(x, chartArea.bottom);
            ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.restore();
        }
    };

    function monthInputToPeriodKey(value) {
        if (!value || !/^\d{4}-\d{2}$/.test(value)) return null;
        const parts = value.split("-");
        const y = parseInt(parts[0], 10);
        const mo = parseInt(parts[1], 10);
        if (!Number.isFinite(y) || !Number.isFinite(mo) || mo < 1 || mo > 12) return null;
        return y * 12 + mo;
    }

    function periodKeyToMonthValue(pk) {
        const y = Math.floor((pk - 1) / 12);
        const m = pk - y * 12;
        return `${y}-${String(m).padStart(2, "0")}`;
    }

    function trimTrailingEmptyRows(labels, maxArr, avgArr, minArr) {
        let n = labels.length;
        while (
            n > 0 &&
            maxArr[n - 1] === null &&
            avgArr[n - 1] === null &&
            minArr[n - 1] === null
        ) {
            n--;
        }
        return {
            labels: labels.slice(0, n),
            max: maxArr.slice(0, n),
            avg: avgArr.slice(0, n),
            min: minArr.slice(0, n)
        };
    }

    function trimForecastTrailingEmpty(labels, actPrice, actQty, fPrice, fQty) {
        let n = labels.length;
        while (
            n > 0 &&
            actPrice[n - 1] === null &&
            actQty[n - 1] === null &&
            fPrice[n - 1] === null &&
            fQty[n - 1] === null
        ) {
            n--;
        }
        return {
            labels: labels.slice(0, n),
            actPrice: actPrice.slice(0, n),
            actQty: actQty.slice(0, n),
            fPrice: fPrice.slice(0, n),
            fQty: fQty.slice(0, n)
        };
    }

    /** Trailing zero / empty / null from CSV — treated as “not yet available”. */
    function isGasCsvPendingZeroValue(v) {
        return v === null || v === 0;
    }

    /** Null trailing pending values so the line stops at the last month with real data. */
    function nullTrailingPendingSeries(series) {
        const out = Array.isArray(series) ? series.slice() : [];
        const n = out.length;
        if (n === 0 || !isGasCsvPendingZeroValue(out[n - 1])) {
            return { data: out, pendingLatest: false };
        }
        for (let i = n - 1; i >= 0; i--) {
            if (!isGasCsvPendingZeroValue(out[i])) {
                break;
            }
            out[i] = null;
        }
        return { data: out, pendingLatest: true };
    }

    function applyTrailingPendingZeros(labels, seriesList, datasetLabels) {
        const n = labels.length;
        const latestMonthLabel = n > 0 ? labels[n - 1] : "";
        const outSeries = [];
        const pendingByLabel = {};
        for (let s = 0; s < seriesList.length; s++) {
            const r = nullTrailingPendingSeries(seriesList[s]);
            outSeries.push(r.data);
            if (datasetLabels && datasetLabels[s]) {
                pendingByLabel[datasetLabels[s]] = r.pendingLatest;
            }
        }
        return { latestMonthLabel, series: outSeries, pendingByLabel };
    }

    function gasChartPendingTooltipFilter(item, latestMonthLabel, pendingByLabel) {
        const rowLabel = item.chart.data.labels[item.dataIndex];
        const dsLabel = item.dataset.label || "";
        if (rowLabel === latestMonthLabel && pendingByLabel[dsLabel]) {
            return true;
        }
        const v = item.parsed.y;
        return v !== null && Number.isFinite(v);
    }

    function gasChartPendingTooltipLabel(ctx, latestMonthLabel, pendingByLabel, formatValue) {
        const name = ctx.dataset.label || "";
        const rowLabel = ctx.chart.data.labels[ctx.dataIndex];
        const isLatest = rowLabel === latestMonthLabel;
        const lab = name ? `${name} - ` : "";
        if (isLatest && pendingByLabel[name]) {
            return `${lab}Not available`;
        }
        const v = ctx.parsed.y;
        if (v === null || !Number.isFinite(v)) {
            return `${lab}n/a`;
        }
        return `${lab}${formatValue(v)}`;
    }

    /** Forecast actuals only — every 0 / $0 / empty is hidden (line gaps, no dip to zero). */
    function applyForecastActualPendingMask(actPrice, actQty) {
        const maskSeries = (series) =>
            series.map((v) => (isGasCsvPendingZeroValue(v) ? null : v));
        return {
            actPrice: maskSeries(actPrice),
            actQty: maskSeries(actQty)
        };
    }

    function forecastActualTooltipFilter(item) {
        const dsLabel = item.dataset.label || "";
        if (dsLabel === "Actual Average Price" || dsLabel === "Actual Quantity") {
            const v = item.parsed.y;
            if (v === null || !Number.isFinite(v)) {
                return true;
            }
        }
        const v = item.parsed.y;
        return v !== null && Number.isFinite(v);
    }

    function forecastActualTooltipLabel(ctx) {
        const name = ctx.dataset.label || "";
        const lab = name ? `${name} - ` : "";
        const v = ctx.parsed.y;
        if (name === "Actual Average Price" || name === "Actual Quantity") {
            if (v === null || !Number.isFinite(v)) {
                return `${lab}Not available`;
            }
        }
        if (v === null || !Number.isFinite(v)) {
            return `${lab}n/a`;
        }
        if (ctx.dataset.yAxisID === "yPrice") {
            return `${lab}$${Number(v).toFixed(2)}`;
        }
        return `${lab}${Number(v).toFixed(0)}`;
    }

    function trimMonthlyVolumeTrailingEmpty(labels, volArr) {
        let n = labels.length;
        while (n > 0 && volArr[n - 1] === null) {
            n--;
        }
        return {
            labels: labels.slice(0, n),
            vol: volArr.slice(0, n)
        };
    }

    /** Volume column - allows stray $ in CSV */
    function parseQuantityValue(v) {
        if (v === null || v === undefined) return null;
        const raw = String(v).trim();
        if (raw === "" || /^[\$\s]*\-[\s]*$/.test(raw)) return null;
        const s = raw.replace(/[^0-9.\-]/g, "");
        if (s === "" || s === "-" || s === ".") return null;
        const n = parseFloat(s);
        return Number.isFinite(n) ? n : null;
    }

    /* Daily Price tab only */
    const DAILY_COLORS = {
        max: "#415a7e",
        avg: "#e47454",
        min: "#c0392b"
    };

    /** Forecast vs Actual tab - reference gasTrading line colours (client may replace later) */
    const FORECAST_VS_ACTUAL_COLORS = {
        actualAveragePrice: "#2f7ed8",
        forecastAveragePrice: "#e69138",
        actualQuantity: "#e53935",
        forecastQuantity: "#7f7f7f"
    };

    /** Monthly Volume History tab - reference gasTrading line (client may replace later) */
    const MONTHLY_VOLUME_COLORS = {
        line: "#2f7ed8"
    };

    /** Daily Volume History tab - Max / Ave / Min lines (client may replace later) */
    const DAILY_VOLUME_COLORS = {
        max: "#1f77b4",
        ave: "#2ca02c",
        min: "#ff7f0e"
    };

    function dailyPriceLineDataset(label, data, color) {
        return {
            label,
            data,
            borderColor: color,
            backgroundColor: "transparent",
            borderWidth: 2,
            tension: 0,
            spanGaps: false,
            pointRadius: 0,
            pointBorderWidth: 0,
            pointHitRadius: 12,
            pointHoverRadius: 6,
            pointHoverBorderWidth: 2,
            pointHoverBackgroundColor: color,
            pointHoverBorderColor: color,
            pointStyle: "circle"
        };
    }

    /**
     * HTML legend - filled colour dots + labels. Used by Daily, Forecast, and Monthly Volume tabs.
     */
    function buildHtmlChartLegend(elContainer, chart, ariaLabel) {
        const legend = document.createElement("div");
        legend.className = "gas-chart-daily-legend";
        legend.setAttribute("role", "group");
        legend.setAttribute("aria-label", ariaLabel || "Chart series");

        const buttons = [];
        chart.data.datasets.forEach((ds, i) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "gas-chart-daily-legend__item";
            btn.dataset.datasetIndex = String(i);
            btn.setAttribute("aria-pressed", "true");

            const dot = document.createElement("span");
            dot.className = "gas-chart-daily-legend__dot";
            dot.setAttribute("aria-hidden", "true");
            dot.style.backgroundColor = ds.borderColor;

            const text = document.createElement("span");
            text.className = "gas-chart-daily-legend__text";
            text.textContent = ds.label || "";

            btn.appendChild(dot);
            btn.appendChild(text);
            legend.appendChild(btn);
            buttons.push(btn);
        });

        function syncLegendButtons() {
            buttons.forEach((btn, i) => {
                const vis = chart.isDatasetVisible(i);
                btn.classList.toggle("gas-chart-daily-legend__item--muted", !vis);
                btn.setAttribute("aria-pressed", vis ? "true" : "false");
            });
        }

        legend.addEventListener("click", (e) => {
            const btn = e.target.closest(".gas-chart-daily-legend__item");
            if (!btn) return;
            const i = parseInt(btn.dataset.datasetIndex, 10);
            if (!Number.isFinite(i)) return;
            chart.setDatasetVisibility(i, !chart.isDatasetVisible(i));
            chart.update();
            syncLegendButtons();
        });

        elContainer.appendChild(legend);
        syncLegendButtons();
    }

    function buildDailyHtmlLegend(elContainer, chart) {
        buildHtmlChartLegend(elContainer, chart, "Price series");
    }

    function dailyChartIsMobileViewport() {
        return typeof window !== "undefined" && window.matchMedia(DAILY_CHART_MOBILE_MQ).matches;
    }

    function dailyChartIsTinyViewport() {
        return typeof window !== "undefined" && window.matchMedia(DAILY_CHART_TINY_MQ).matches;
    }

    function applyDailyChartResponsiveOptions(chart) {
        if (!chart || !chart.options) return;
        const mobile = dailyChartIsMobileViewport();
        const tiny = dailyChartIsTinyViewport();
        const opt = chart.options;

        opt.layout.padding = mobile
            ? { top: 2, right: 6, bottom: 4, left: 6 }
            : { top: 8, right: 6, bottom: 8, left: 6 };

        opt.scales.x.ticks.maxRotation = mobile ? 52 : 0;
        opt.scales.x.ticks.minRotation = mobile ? 48 : 0;
        opt.scales.x.ticks.font = { size: 11 };

        opt.scales.y.ticks.stepSize = 1;
        opt.scales.y.ticks.font = { size: 11 };
        opt.scales.y.title.display = true;
        opt.scales.y.title.font = tiny
            ? { size: 11, weight: "600" }
            : mobile
                ? { size: 12, weight: "600" }
                : { size: 12, weight: "600" };

        const tip = opt.plugins.tooltip;
        if (tip) {
            tip.padding = mobile ? 8 : 12;
            tip.titleFont = mobile ? { size: 12 } : { size: 13 };
            tip.bodyFont = mobile ? { size: 12 } : { size: 12 };
        }
    }

    function syncDailyChartMobileScrollWidth(chart, scrollInner) {
        if (!chart || !scrollInner) return;
        const n = chart.data && chart.data.labels ? chart.data.labels.length : 0;
        if (dailyChartIsMobileViewport() && n > 0) {
            const vw = window.innerWidth || 375;
            const perPoint = 6;
            const minW = Math.max(Math.floor(vw * 0.94), Math.min(2400, n * perPoint + 220));
            scrollInner.style.minWidth = minW + "px";
            scrollInner.style.width = minW + "px";
        } else {
            scrollInner.style.minWidth = "";
            scrollInner.style.width = "100%";
        }
    }

    function bindDailyChartResponsive(chart, scrollInner) {
        const onChange = () => {
            applyDailyChartResponsiveOptions(chart);
            syncDailyChartMobileScrollWidth(chart, scrollInner);
            chart.resize();
            chart.update();
        };
        onChange();

        const mq = window.matchMedia(DAILY_CHART_MOBILE_MQ);
        const mqTiny = window.matchMedia(DAILY_CHART_TINY_MQ);
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", onChange);
            mqTiny.addEventListener("change", onChange);
        } else {
            mq.addListener(onChange);
            mqTiny.addListener(onChange);
        }

        let resizeTimer;
        window.addEventListener("resize", () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(onChange, 120);
        });
    }

    function mountDailyPriceHistoryChart(containerId) {
        const container = document.getElementById(containerId);
        if (!container || chartInstances[containerId]) return;
        if (!gasCsvRowsOk(gasData.daily_price)) {
            mountGasCsvEmptyState(containerId, "No daily price history data is available.");
            return;
        }

        const rows = gasData.daily_price;
        const sample = rows[0];

        const monthKey = findKeyAmong(sample, ["Month", "Period", "Trading Month", "Date"]);
        const maxKey = findKeyAmong(sample, ["Max Price", "Maximum Price"]);
        const avgKey = findKeyAmong(sample, ["Ave Price", "Average Price", "Avg Price", "Mean Price"]);
        const minKey = findKeyAmong(sample, ["Min Price", "Minimum Price"]);

        if (!monthKey || !maxKey || !avgKey || !minKey) {
            mountGasCsvEmptyState(containerId, "No data available — the daily price CSV is missing expected columns.");
            return;
        }

        let labels = rows.map(r => String(r[monthKey] ?? "").trim());
        let maxArr = rows.map(r => parsePriceValue(r[maxKey]));
        let avgArr = rows.map(r => parsePriceValue(r[avgKey]));
        let minArr = rows.map(r => parsePriceValue(r[minKey]));

        const trimmed = trimTrailingEmptyRows(labels, maxArr, avgArr, minArr);
        labels = trimmed.labels;
        const pendingDaily = applyTrailingPendingZeros(
            labels,
            [trimmed.max, trimmed.avg, trimmed.min],
            ["Max Price", "Ave Price", "Min Price"]
        );
        maxArr = pendingDaily.series[0];
        avgArr = pendingDaily.series[1];
        minArr = pendingDaily.series[2];
        const latestMonthLabel = pendingDaily.latestMonthLabel;
        const pendingByLabel = pendingDaily.pendingByLabel;

        const periodKeys = labels.map(labelToPeriodKey);
        const validKeys = periodKeys.filter((k) => k !== null);
        if (!validKeys.length) {
            mountGasCsvEmptyState(containerId, "No data available — no valid months in the daily price CSV.");
            return;
        }

        const dataMinPk = Math.min(...validKeys);
        const dataMaxPk = Math.max(...validKeys);

        container.innerHTML = "";
        container.classList.add("gas-chart-wrap", "gas-chart-wrap--daily-price");
        container.style.minHeight = "";

        const tb = buildCompactToolbar(containerId, dataMinPk, dataMaxPk, { from: "from", to: "to" });
        const toolbar = tb.toolbar;
        const dl = tb.dl;
        const fromInput = tb.fromInput;
        const toInput = tb.toInput;
        const resetBtn = tb.resetBtn;
        const resizeGraphBtn = tb.resizeBtn;

        const host = document.createElement("div");
        host.className = "gas-chart-canvas-host gas-chart-canvas-host--panel";

        const scrollWrap = document.createElement("div");
        scrollWrap.className = "gas-chart-canvas-scroll";

        const scrollInner = document.createElement("div");
        scrollInner.className = "gas-chart-canvas-scroll__inner";

        const canvas = document.createElement("canvas");
        scrollInner.appendChild(canvas);
        scrollWrap.appendChild(scrollInner);
        host.appendChild(scrollWrap);

        container.appendChild(toolbar);
        container.appendChild(host);

        const scrollHint = document.createElement("p");
        scrollHint.className = "gas-chart-daily-scroll-hint";
        scrollHint.setAttribute("role", "note");
        scrollHint.textContent = "Swipe or scroll sideways to see the full timeline.";
        container.appendChild(scrollHint);

        function sliceByPeriodRange(fromPk, toPk) {
            let a = fromPk;
            let b = toPk;
            if (a > b) {
                const t = a;
                a = b;
                b = t;
            }
            const fi = [];
            for (let i = 0; i < labels.length; i++) {
                const pk = periodKeys[i];
                if (pk === null) continue;
                if (pk >= a && pk <= b) fi.push(i);
            }
            return {
                labels: fi.map((i) => labels[i]),
                max: fi.map((i) => maxArr[i]),
                avg: fi.map((i) => avgArr[i]),
                min: fi.map((i) => minArr[i])
            };
        }

        function currentRangeSlice() {
            const fp = monthInputToPeriodKey(fromInput.value) ?? dataMinPk;
            const tp = monthInputToPeriodKey(toInput.value) ?? dataMaxPk;
            return sliceByPeriodRange(fp, tp);
        }

        const initial = currentRangeSlice();

        const chart = new Chart(canvas, {
            type: "line",
            data: {
                labels: initial.labels,
                datasets: [
                    dailyPriceLineDataset("Max Price", initial.max, DAILY_COLORS.max),
                    dailyPriceLineDataset("Ave Price", initial.avg, DAILY_COLORS.avg),
                    dailyPriceLineDataset("Min Price", initial.min, DAILY_COLORS.min)
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                elements: {
                    line: { borderCapStyle: "round", borderJoinStyle: "round" },
                    point: { hoverBorderWidth: 2 }
                },
                layout: {
                    padding: { top: 8, right: 6, bottom: 8, left: 6 }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: "index",
                        intersect: false,
                        backgroundColor: "rgba(245, 245, 245, 0.96)",
                        titleColor: "#111111",
                        bodyColor: "#111111",
                        borderColor: "rgba(0, 0, 0, 0.12)",
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 10,
                        displayColors: true,
                        boxPadding: 6,
                        callbacks: {
                            title: (items) => {
                                if (!items.length) return "";
                                return formatDailyTooltipTitle(items[0].label);
                            },
                            label: (ctx) =>
                                gasChartPendingTooltipLabel(
                                    ctx,
                                    latestMonthLabel,
                                    pendingByLabel,
                                    (v) => `$${Number(v).toFixed(2)}`
                                ),
                            filter: (item) =>
                                gasChartPendingTooltipFilter(item, latestMonthLabel, pendingByLabel)
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false,
                            drawOnChartArea: false
                        },
                        border: {
                            display: true,
                            color: "rgba(0, 0, 0, 0.12)"
                        },
                        /** One tick per calendar year; drop the first year when there are 2+ (avoids leading-year crowding on mobile and desktop). Remaining years all shown on mobile (no thinning). */
                        afterBuildTicks: (axis) => {
                            const labs = axis.chart.data.labels || [];
                            const out = [];
                            for (let i = 0; i < labs.length; i++) {
                                const p = labelMonthYearParts(labs[i]);
                                if (!p) continue;
                                const prevP = i > 0 ? labelMonthYearParts(labs[i - 1]) : null;
                                if (i === 0 || !prevP || prevP.yyyy !== p.yyyy) {
                                    out.push({ value: i });
                                }
                            }
                            let ticks = out;
                            if (ticks.length > 1) {
                                ticks = ticks.slice(1);
                            }
                            axis.ticks = ticks;
                        },
                        ticks: {
                            maxRotation: 0,
                            autoSkip: false,
                            font: { size: 11 },
                            color: "#111111",
                            callback: function (rawValue) {
                                const labs = this.chart?.data?.labels || [];
                                const idx = Number(rawValue);
                                const lab = labs[idx];
                                const p = labelMonthYearParts(lab);
                                return p ? String(p.yyyy) : "";
                            }
                        }
                    },
                    y: {
                        min: 0,
                        max: 12,
                        beginAtZero: true,
                        grid: { color: "rgba(0, 0, 0, 0.06)" },
                        border: {
                            display: true,
                            color: "rgba(0, 0, 0, 0.12)"
                        },
                        title: {
                            display: true,
                            text: "AU$/GJ",
                            color: "#111111",
                            font: { size: 12, weight: "600" },
                            rotation: -90,
                            padding: { top: 0, bottom: 12, left: 0, right: 0 }
                        },
                        ticks: {
                            stepSize: 1,
                            font: { size: 11 },
                            color: "#111111",
                            callback: (value) => {
                                if (!Number.isFinite(value)) return "";
                                return "$" + Number(value).toFixed(2);
                            }
                        }
                    }
                }
            },
            plugins: [dailyPriceCrosshairPlugin]
        });

        chartInstances[containerId] = chart;

        buildDailyHtmlLegend(container, chart);
        bindDailyChartResponsive(chart, scrollInner);

        function applyRange() {
            const sl = currentRangeSlice();
            chart.data.labels = sl.labels;
            chart.data.datasets[0].data = sl.max;
            chart.data.datasets[1].data = sl.avg;
            chart.data.datasets[2].data = sl.min;
            syncDailyChartMobileScrollWidth(chart, scrollInner);
            chart.resize();
            chart.update();
        }

        fromInput.addEventListener("change", applyRange);
        toInput.addEventListener("change", applyRange);

        resetBtn.addEventListener("click", () => {
            fromInput.value = periodKeyToMonthValue(dataMinPk);
            toInput.value = periodKeyToMonthValue(dataMaxPk);
            applyRange();
        });

        wireDownloads(dl, {
            filenameBase: "daily-price-history",
            getSlice: currentRangeSlice,
            getPngCanvas: () => canvas,
            getTitle: () => "Daily price history",
            getLegendItems: () => ([
                { name: "Max Price", color: DAILY_COLORS.max },
                { name: "Ave Price", color: DAILY_COLORS.avg },
                { name: "Min Price", color: DAILY_COLORS.min }
            ]),
            buildCsv: (slice) => {
                const series = [
                    { name: "Max Price", data: slice.max },
                    { name: "Ave Price", data: slice.avg },
                    { name: "Min Price", data: slice.min }
                ];
                return buildCsvFromSlice(slice.labels, series, (v) => (v === null || v === undefined ? "" : Number(v).toFixed(2)));
            },
            getSvgPayload: (slice) => ({
                title: "Daily price history",
                labels: slice.labels,
                y: axisFromChartScale(chart.scales && chart.scales.y, { min: 0, max: 12, step: 1, label: "AU$/GJ" }),
                series: [
                    { name: "Max Price", color: DAILY_COLORS.max, data: slice.max },
                    { name: "Ave Price", color: DAILY_COLORS.avg, data: slice.avg },
                    { name: "Min Price", color: DAILY_COLORS.min, data: slice.min }
                ]
            })
        });
        wireGasChartResizeGraphButton(container, chart, resizeGraphBtn);
    }

    function syncForecastChartMobileScrollWidth(chart, scrollInner) {
        if (!chart || !scrollInner) return;
        const n = chart.data && chart.data.labels ? chart.data.labels.length : 0;
        if (dailyChartIsMobileViewport() && n > 0) {
            const vw = window.innerWidth || 375;
            const perPoint = 7;
            const minW = Math.max(Math.floor(vw * 0.94), Math.min(2400, n * perPoint + 280));
            scrollInner.style.minWidth = minW + "px";
            scrollInner.style.width = minW + "px";
        } else {
            scrollInner.style.minWidth = "";
            scrollInner.style.width = "100%";
        }
    }

    function applyForecastChartResponsiveOptions(chart) {
        if (!chart || !chart.options) return;
        const mobile = dailyChartIsMobileViewport();
        const tiny = dailyChartIsTinyViewport();
        const opt = chart.options;

        opt.layout.padding = mobile
            ? { top: 4, right: 10, bottom: 6, left: 4 }
            : { top: 8, right: 16, bottom: 8, left: 6 };

        const x = opt.scales && opt.scales.x;
        if (x && x.ticks) {
            x.ticks.maxRotation = mobile ? 52 : 0;
            x.ticks.minRotation = mobile ? 48 : 0;
            x.ticks.font = { size: 11 };
        }

        const yp = opt.scales && opt.scales.yPrice;
        if (yp && yp.ticks) yp.ticks.font = { size: 11 };

        const yv = opt.scales && opt.scales.yVol;
        if (yv && yv.ticks) yv.ticks.font = { size: 11 };

        if (yp && yp.title) {
            yp.title.font = tiny
                ? { size: 10, weight: "600" }
                : mobile
                    ? { size: 11, weight: "600" }
                    : { size: 12, weight: "600" };
        }
        if (yv && yv.title) {
            yv.title.font = tiny
                ? { size: 10, weight: "600" }
                : mobile
                    ? { size: 11, weight: "600" }
                    : { size: 12, weight: "600" };
        }

        const tip = opt.plugins && opt.plugins.tooltip;
        if (tip) {
            tip.padding = mobile ? 8 : 12;
            tip.titleFont = mobile ? { size: 12 } : { size: 13 };
            tip.bodyFont = mobile ? { size: 12 } : { size: 12 };
        }
    }

    function bindForecastChartResponsive(chart, scrollInner) {
        const onChange = () => {
            applyForecastChartResponsiveOptions(chart);
            syncForecastChartMobileScrollWidth(chart, scrollInner);
            chart.resize();
            chart.update();
        };
        onChange();

        const mq = window.matchMedia(DAILY_CHART_MOBILE_MQ);
        const mqTiny = window.matchMedia(DAILY_CHART_TINY_MQ);
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", onChange);
            mqTiny.addEventListener("change", onChange);
        } else {
            mq.addListener(onChange);
            mqTiny.addListener(onChange);
        }

        let resizeTimer;
        window.addEventListener("resize", () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(onChange, 120);
        });
    }

    /**
     * Forecast vs Actual - four line series (reference gasTrading), dual y-axis. Isolated from Daily Price tab.
     */
    function mountForecastVsActualChart(containerId) {
        const container = document.getElementById(containerId);
        if (!container || chartInstances[containerId]) return;
        if (!gasCsvRowsOk(gasData.forecast)) {
            mountGasCsvEmptyState(containerId, "No forecast vs actual data is available.");
            return;
        }

        const rows = gasData.forecast;
        const sample = rows[0];

        const monthKey = findKeyAmong(sample, ["Month", "Date", "Period", "Trading Month"]);
        const actPriceKey = findKeyAmong(sample, ["Actual Ave Price", "Actual Average Price"]);
        const actQtyKey = findKeyAmong(sample, ["Actual Quantity", "Actual Volume"]);
        const fPriceKey = findKeyAmong(sample, ["Forecast Ave Price", "Forecast Average Price"]);
        const fQtyKey = findKeyAmong(sample, ["Forecast Quantity", "Forecast Volume"]);

        if (!monthKey || !actPriceKey || !actQtyKey || !fPriceKey || !fQtyKey) {
            mountGasCsvEmptyState(containerId, "No data available — the forecast CSV is missing expected columns.");
            return;
        }

        let labels = rows.map(r => String(r[monthKey] ?? "").trim());
        let actPrice = rows.map(r => parsePriceValue(r[actPriceKey]));
        let actQty = rows.map(r => parseQuantityValue(r[actQtyKey]));
        let fPrice = rows.map(r => parsePriceValue(r[fPriceKey]));
        let fQty = rows.map(r => parseQuantityValue(r[fQtyKey]));

        const trimmed = trimForecastTrailingEmpty(labels, actPrice, actQty, fPrice, fQty);
        labels = trimmed.labels;
        fPrice = trimmed.fPrice;
        fQty = trimmed.fQty;

        const pendingActuals = applyForecastActualPendingMask(trimmed.actPrice, trimmed.actQty);
        actPrice = pendingActuals.actPrice;
        actQty = pendingActuals.actQty;

        const periodKeys = labels.map(labelToPeriodKey);
        const validKeys = periodKeys.filter(k => k !== null);
        if (!validKeys.length) {
            mountGasCsvEmptyState(containerId, "No data available — no valid months in the forecast CSV.");
            return;
        }

        const dataMinPk = Math.min(...validKeys);
        const dataMaxPk = Math.max(...validKeys);

        const C = FORECAST_VS_ACTUAL_COLORS;

        container.innerHTML = "";
        container.classList.add("gas-chart-wrap", "gas-chart-wrap--forecast-actual");
        container.style.minHeight = "";

        const tb = buildCompactToolbar(containerId, dataMinPk, dataMaxPk, { from: "forecast-from", to: "forecast-to" });
        const toolbar = tb.toolbar;
        const dl = tb.dl;
        const fromInput = tb.fromInput;
        const toInput = tb.toInput;
        const resetBtn = tb.resetBtn;
        const resizeGraphBtn = tb.resizeBtn;

        const host = document.createElement("div");
        host.className = "gas-chart-canvas-host gas-chart-canvas-host--panel gas-chart-canvas-host--forecast";

        const scrollWrap = document.createElement("div");
        scrollWrap.className = "gas-chart-canvas-scroll";

        const scrollInner = document.createElement("div");
        scrollInner.className = "gas-chart-canvas-scroll__inner";

        const canvas = document.createElement("canvas");
        scrollInner.appendChild(canvas);
        scrollWrap.appendChild(scrollInner);
        host.appendChild(scrollWrap);

        container.appendChild(toolbar);
        container.appendChild(host);

        const scrollHint = document.createElement("p");
        scrollHint.className = "gas-chart-daily-scroll-hint";
        scrollHint.setAttribute("role", "note");
        scrollHint.textContent = "Swipe or scroll sideways to see the full timeline.";
        container.appendChild(scrollHint);

        function sliceByPeriodRange(fromPk, toPk) {
            let a = fromPk;
            let b = toPk;
            if (a > b) {
                const t = a;
                a = b;
                b = t;
            }
            const fi = [];
            for (let i = 0; i < labels.length; i++) {
                const pk = periodKeys[i];
                if (pk === null) continue;
                if (pk >= a && pk <= b) fi.push(i);
            }
            return {
                labels: fi.map(i => labels[i]),
                actPrice: fi.map(i => actPrice[i]),
                actQty: fi.map(i => actQty[i]),
                fPrice: fi.map(i => fPrice[i]),
                fQty: fi.map(i => fQty[i])
            };
        }

        function currentRangeSlice() {
            const fp = monthInputToPeriodKey(fromInput.value) ?? dataMinPk;
            const tp = monthInputToPeriodKey(toInput.value) ?? dataMaxPk;
            return sliceByPeriodRange(fp, tp);
        }

        const initial = currentRangeSlice();

        const xAfterBuildTicks = (axis) => {
            const labs = axis.chart.data.labels || [];
            const out = [];
            for (let i = 0; i < labs.length; i++) {
                const p = labelMonthYearParts(labs[i]);
                if (!p) continue;
                const prevP = i > 0 ? labelMonthYearParts(labs[i - 1]) : null;
                if (i === 0 || !prevP || prevP.yyyy !== p.yyyy) {
                    out.push({ value: i });
                }
            }
            let ticks = out;
            if (ticks.length > 1) {
                ticks = ticks.slice(1);
            }
            axis.ticks = ticks;
        };

        const lineTension = 0.35;

        function forecastLineDataset(yAxisID, label, data, color, spanGaps = false) {
            return {
                yAxisID,
                label,
                data,
                borderColor: color,
                backgroundColor: "transparent",
                borderWidth: 2,
                tension: lineTension,
                spanGaps,
                pointRadius: 0,
                pointHitRadius: 12,
                pointHoverRadius: 5,
                pointHoverBackgroundColor: color,
                pointHoverBorderColor: color,
                fill: false
            };
        }

        const chart = new Chart(canvas, {
            type: "line",
            data: {
                labels: initial.labels,
                datasets: [
                    forecastLineDataset("yPrice", "Actual Average Price", initial.actPrice, C.actualAveragePrice, true),
                    forecastLineDataset("yPrice", "Forecast Average Price", initial.fPrice, C.forecastAveragePrice),
                    forecastLineDataset("yVol", "Actual Quantity", initial.actQty, C.actualQuantity, true),
                    forecastLineDataset("yVol", "Forecast Quantity", initial.fQty, C.forecastQuantity)
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                elements: {
                    line: { borderCapStyle: "round", borderJoinStyle: "round" },
                    point: { hoverBorderWidth: 2 }
                },
                layout: {
                    padding: { top: 8, right: 16, bottom: 8, left: 6 }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: "index",
                        intersect: false,
                        backgroundColor: "rgba(245, 245, 245, 0.96)",
                        titleColor: "#111111",
                        bodyColor: "#111111",
                        borderColor: "rgba(0, 0, 0, 0.12)",
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 10,
                        displayColors: true,
                        boxPadding: 6,
                        callbacks: {
                            title: (items) => {
                                if (!items.length) return "";
                                return formatDailyTooltipTitle(items[0].label);
                            },
                            filter: (item) => forecastActualTooltipFilter(item),
                            label: (ctx) => forecastActualTooltipLabel(ctx)
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false, drawOnChartArea: false },
                        border: { display: true, color: "rgba(0, 0, 0, 0.12)" },
                        afterBuildTicks: xAfterBuildTicks,
                        ticks: {
                            maxRotation: 0,
                            autoSkip: false,
                            font: { size: 11 },
                            color: "#111111",
                            callback: function (rawValue) {
                                const labs = this.chart?.data?.labels || [];
                                const idx = Number(rawValue);
                                const lab = labs[idx];
                                const p = labelMonthYearParts(lab);
                                return p ? String(p.yyyy) : "";
                            }
                        }
                    },
                    yPrice: {
                        type: "linear",
                        position: "left",
                        beginAtZero: true,
                        suggestedMin: 0,
                        suggestedMax: 11,
                        title: {
                            display: true,
                            text: "AU $ Per GJ",
                            color: "#111111",
                            font: { size: 12, weight: "600" },
                            rotation: -90,
                            padding: { top: 0, bottom: 8, left: 4, right: 4 }
                        },
                        grid: { color: "rgba(0, 0, 0, 0.06)" },
                        border: {
                            display: true,
                            color: "rgba(0, 0, 0, 0.12)"
                        },
                        ticks: {
                            stepSize: 1,
                            font: { size: 11 },
                            color: "#111111",
                            callback: (value) => {
                                if (!Number.isFinite(value)) return "";
                                return "$" + Number(value).toFixed(2);
                            }
                        }
                    },
                    yVol: {
                        type: "linear",
                        position: "right",
                        beginAtZero: true,
                        suggestedMin: 0,
                        suggestedMax: 810,
                        title: {
                            display: true,
                            text: "TJ/Month",
                            color: "#111111",
                            font: { size: 12, weight: "600" },
                            rotation: -90,
                            padding: { top: 0, bottom: 8, left: 4, right: 4 }
                        },
                        grid: { drawOnChartArea: false },
                        border: {
                            display: true,
                            color: "rgba(0, 0, 0, 0.12)"
                        },
                        ticks: {
                            stepSize: 90,
                            font: { size: 11 },
                            color: "#111111",
                            callback: (value) => {
                                if (!Number.isFinite(value)) return "";
                                return Number(value).toFixed(0);
                            }
                        }
                    }
                }
            }
        });

        chartInstances[containerId] = chart;

        buildHtmlChartLegend(container, chart, "Forecast vs actual series");

        bindForecastChartResponsive(chart, scrollInner);

        function applyRange() {
            const sl = currentRangeSlice();
            chart.data.labels = sl.labels;
            chart.data.datasets[0].data = sl.actPrice;
            chart.data.datasets[1].data = sl.fPrice;
            chart.data.datasets[2].data = sl.actQty;
            chart.data.datasets[3].data = sl.fQty;
            syncForecastChartMobileScrollWidth(chart, scrollInner);
            chart.resize();
            chart.update();
        }

        fromInput.addEventListener("change", applyRange);
        toInput.addEventListener("change", applyRange);

        resetBtn.addEventListener("click", () => {
            fromInput.value = periodKeyToMonthValue(dataMinPk);
            toInput.value = periodKeyToMonthValue(dataMaxPk);
            applyRange();
        });

        wireDownloads(dl, {
            filenameBase: "forecast-vs-actual",
            getSlice: currentRangeSlice,
            getPngCanvas: () => canvas,
            getTitle: () => "Forecast vs Actual",
            getLegendItems: () => ([
                { name: "Actual Average Price", color: C.actualAveragePrice },
                { name: "Forecast Average Price", color: C.forecastAveragePrice },
                { name: "Actual Quantity", color: C.actualQuantity },
                { name: "Forecast Quantity", color: C.forecastQuantity }
            ]),
            buildCsv: (slice) => {
                const series = [
                    { name: "Actual Ave Price", data: slice.actPrice },
                    { name: "Forecast Ave Price", data: slice.fPrice },
                    { name: "Actual Quantity", data: slice.actQty },
                    { name: "Forecast Quantity", data: slice.fQty }
                ];
                return buildCsvFromSlice(slice.labels, series, (v, s) => {
                    if (v === null || v === undefined) return "";
                    const n = Number(v);
                    if (!Number.isFinite(n)) return "";
                    if (String(s.name || "").toLowerCase().includes("price")) return n.toFixed(2);
                    return n.toFixed(0);
                });
            },
            getSvgPayload: (slice) => ({
                title: "Forecast vs Actual",
                labels: slice.labels,
                axes: {
                    left: axisFromChartScale(chart.scales && chart.scales.yPrice, { min: 0, max: 11, step: 1, label: "AU $ Per GJ", prefix: "$", decimals: 2 }),
                    right: axisFromChartScale(chart.scales && chart.scales.yVol, { min: 0, max: 810, step: 90, label: "TJ/Month", prefix: "", decimals: 0 })
                },
                series: [
                    { name: "Actual Average Price", color: C.actualAveragePrice, axis: "left", data: slice.actPrice },
                    { name: "Forecast Average Price", color: C.forecastAveragePrice, axis: "left", data: slice.fPrice },
                    { name: "Actual Quantity", color: C.actualQuantity, axis: "right", data: slice.actQty },
                    { name: "Forecast Quantity", color: C.forecastQuantity, axis: "right", data: slice.fQty }
                ]
            })
        });
        wireGasChartResizeGraphButton(container, chart, resizeGraphBtn);
    }

    function syncMonthlyVolumeChartMobileScrollWidth(chart, scrollInner) {
        if (!chart || !scrollInner) return;
        const n = chart.data && chart.data.labels ? chart.data.labels.length : 0;
        if (dailyChartIsMobileViewport() && n > 0) {
            const vw = window.innerWidth || 375;
            const perPoint = 7;
            const minW = Math.max(Math.floor(vw * 0.94), Math.min(2400, n * perPoint + 280));
            scrollInner.style.minWidth = minW + "px";
            scrollInner.style.width = minW + "px";
        } else {
            scrollInner.style.minWidth = "";
            scrollInner.style.width = "100%";
        }
    }

    function applyMonthlyVolumeChartResponsiveOptions(chart) {
        if (!chart || !chart.options) return;
        const mobile = dailyChartIsMobileViewport();
        const tiny = dailyChartIsTinyViewport();
        const opt = chart.options;

        opt.layout.padding = mobile
            ? { top: 4, right: 10, bottom: 6, left: 4 }
            : { top: 8, right: 16, bottom: 8, left: 6 };

        const x = opt.scales && opt.scales.x;
        if (x && x.ticks) {
            x.ticks.maxRotation = mobile ? 52 : 0;
            x.ticks.minRotation = mobile ? 48 : 0;
            x.ticks.font = { size: 11 };
        }

        const y = opt.scales && opt.scales.y;
        if (y && y.ticks) y.ticks.font = { size: 11 };

        if (y && y.title) {
            y.title.font = tiny
                ? { size: 10, weight: "600" }
                : mobile
                    ? { size: 11, weight: "600" }
                    : { size: 12, weight: "600" };
        }

        const tip = opt.plugins && opt.plugins.tooltip;
        if (tip) {
            tip.padding = mobile ? 8 : 12;
            tip.titleFont = mobile ? { size: 12 } : { size: 13 };
            tip.bodyFont = mobile ? { size: 12 } : { size: 12 };
        }
    }

    function bindMonthlyVolumeChartResponsive(chart, scrollInner) {
        const onChange = () => {
            applyMonthlyVolumeChartResponsiveOptions(chart);
            syncMonthlyVolumeChartMobileScrollWidth(chart, scrollInner);
            chart.resize();
            chart.update();
        };
        onChange();

        const mq = window.matchMedia(DAILY_CHART_MOBILE_MQ);
        const mqTiny = window.matchMedia(DAILY_CHART_TINY_MQ);
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", onChange);
            mqTiny.addEventListener("change", onChange);
        } else {
            mq.addListener(onChange);
            mqTiny.addListener(onChange);
        }

        let resizeTimer;
        window.addEventListener("resize", () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(onChange, 120);
        });
    }

    /**
     * Monthly Volume History - single blue line (gasTrading reference), TJ/Month 0–810 / step 90. Isolated from other chart tabs.
     */
    function mountMonthlyVolumeHistoryChart(containerId) {
        const container = document.getElementById(containerId);
        if (!container || chartInstances[containerId]) return;
        if (!gasCsvRowsOk(gasData.monthly_volume)) {
            mountGasCsvEmptyState(containerId, "No monthly volume data is available.");
            return;
        }

        const rows = gasData.monthly_volume;
        const sample = rows[0];

        const monthKey = findKeyAmong(sample, ["Month", "Date", "Period", "Trading Month"]);
        const qtyKey = findKeyAmong(sample, [
            "Total Monthly Quantity",
            "Total Volume",
            "Monthly Quantity",
            "Volume",
            "Quantity"
        ]);

        if (!monthKey || !qtyKey) {
            mountGasCsvEmptyState(containerId, "No data available — the monthly volume CSV is missing expected columns.");
            return;
        }

        let labels = rows.map(r => String(r[monthKey] ?? "").trim());
        let volArr = rows.map(r => parseQuantityValue(r[qtyKey]));

        const trimmed = trimMonthlyVolumeTrailingEmpty(labels, volArr);
        labels = trimmed.labels;
        const pendingMonthly = applyTrailingPendingZeros(
            labels,
            [trimmed.vol],
            ["Total Monthly Quantity"]
        );
        volArr = pendingMonthly.series[0];
        const latestMonthLabel = pendingMonthly.latestMonthLabel;
        const pendingByLabel = pendingMonthly.pendingByLabel;

        const periodKeys = labels.map(labelToPeriodKey);
        const validKeys = periodKeys.filter(k => k !== null);
        if (!validKeys.length) {
            mountGasCsvEmptyState(containerId, "No data available — no valid months in the monthly volume CSV.");
            return;
        }

        const dataMinPk = Math.min(...validKeys);
        const dataMaxPk = Math.max(...validKeys);

        const C = MONTHLY_VOLUME_COLORS;

        container.innerHTML = "";
        container.classList.add("gas-chart-wrap", "gas-chart-wrap--monthly-volume");
        container.style.minHeight = "";

        const tb = buildCompactToolbar(containerId, dataMinPk, dataMaxPk, { from: "monthly-from", to: "monthly-to" });
        const toolbar = tb.toolbar;
        const dl = tb.dl;
        const fromInput = tb.fromInput;
        const toInput = tb.toInput;
        const resetBtn = tb.resetBtn;
        const resizeGraphBtn = tb.resizeBtn;

        const host = document.createElement("div");
        host.className = "gas-chart-canvas-host gas-chart-canvas-host--panel gas-chart-canvas-host--monthly-volume";

        const scrollWrap = document.createElement("div");
        scrollWrap.className = "gas-chart-canvas-scroll";

        const scrollInner = document.createElement("div");
        scrollInner.className = "gas-chart-canvas-scroll__inner";

        const canvas = document.createElement("canvas");
        scrollInner.appendChild(canvas);
        scrollWrap.appendChild(scrollInner);
        host.appendChild(scrollWrap);

        container.appendChild(toolbar);
        container.appendChild(host);

        const scrollHint = document.createElement("p");
        scrollHint.className = "gas-chart-daily-scroll-hint";
        scrollHint.setAttribute("role", "note");
        scrollHint.textContent = "Swipe or scroll sideways to see the full timeline.";
        container.appendChild(scrollHint);

        function sliceByPeriodRange(fromPk, toPk) {
            let a = fromPk;
            let b = toPk;
            if (a > b) {
                const t = a;
                a = b;
                b = t;
            }
            const fi = [];
            for (let i = 0; i < labels.length; i++) {
                const pk = periodKeys[i];
                if (pk === null) continue;
                if (pk >= a && pk <= b) fi.push(i);
            }
            return {
                labels: fi.map(i => labels[i]),
                vol: fi.map(i => volArr[i])
            };
        }

        function currentRangeSlice() {
            const fp = monthInputToPeriodKey(fromInput.value) ?? dataMinPk;
            const tp = monthInputToPeriodKey(toInput.value) ?? dataMaxPk;
            return sliceByPeriodRange(fp, tp);
        }

        const initial = currentRangeSlice();

        const xAfterBuildTicks = (axis) => {
            const labs = axis.chart.data.labels || [];
            const out = [];
            for (let i = 0; i < labs.length; i++) {
                const p = labelMonthYearParts(labs[i]);
                if (!p) continue;
                const prevP = i > 0 ? labelMonthYearParts(labs[i - 1]) : null;
                if (i === 0 || !prevP || prevP.yyyy !== p.yyyy) {
                    out.push({ value: i });
                }
            }
            let ticks = out;
            if (ticks.length > 1) {
                ticks = ticks.slice(1);
            }
            axis.ticks = ticks;
        };

        function formatVolumeTooltip(v) {
            if (v === null || !Number.isFinite(v)) return "n/a";
            return Number(v).toFixed(1);
        }

        const chart = new Chart(canvas, {
            type: "line",
            data: {
                labels: initial.labels,
                datasets: [
                    dailyPriceLineDataset("Total Monthly Quantity", initial.vol, C.line)
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                elements: {
                    line: { borderCapStyle: "round", borderJoinStyle: "round" },
                    point: { hoverBorderWidth: 2 }
                },
                layout: {
                    padding: { top: 8, right: 16, bottom: 8, left: 6 }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: "index",
                        intersect: false,
                        backgroundColor: "rgba(245, 245, 245, 0.96)",
                        titleColor: "#111111",
                        bodyColor: "#111111",
                        borderColor: "rgba(0, 0, 0, 0.12)",
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 10,
                        displayColors: true,
                        boxPadding: 6,
                        callbacks: {
                            title: (items) => {
                                if (!items.length) return "";
                                return formatDailyTooltipTitle(items[0].label);
                            },
                            label: (ctx) =>
                                gasChartPendingTooltipLabel(
                                    ctx,
                                    latestMonthLabel,
                                    pendingByLabel,
                                    (v) => formatVolumeTooltip(v)
                                ),
                            filter: (item) =>
                                gasChartPendingTooltipFilter(item, latestMonthLabel, pendingByLabel)
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false, drawOnChartArea: false },
                        border: { display: true, color: "rgba(0, 0, 0, 0.12)" },
                        afterBuildTicks: xAfterBuildTicks,
                        ticks: {
                            maxRotation: 0,
                            autoSkip: false,
                            font: { size: 11 },
                            color: "#111111",
                            callback: function (rawValue) {
                                const labs = this.chart?.data?.labels || [];
                                const idx = Number(rawValue);
                                const lab = labs[idx];
                                const p = labelMonthYearParts(lab);
                                return p ? String(p.yyyy) : "";
                            }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        suggestedMin: 0,
                        suggestedMax: 810,
                        title: {
                            display: true,
                            text: "TJ/Month",
                            color: "#111111",
                            font: { size: 12, weight: "600" },
                            rotation: -90,
                            padding: { top: 0, bottom: 12, left: 0, right: 0 }
                        },
                        grid: { color: "rgba(0, 0, 0, 0.06)" },
                        border: {
                            display: true,
                            color: "rgba(0, 0, 0, 0.12)"
                        },
                        ticks: {
                            stepSize: 90,
                            font: { size: 11 },
                            color: "#111111",
                            callback: (value) => {
                                if (!Number.isFinite(value)) return "";
                                return Number(value).toFixed(1);
                            }
                        }
                    }
                }
            },
            plugins: [monthlyVolumeCrosshairPlugin]
        });

        chartInstances[containerId] = chart;

        buildHtmlChartLegend(container, chart, "Monthly volume series");

        bindMonthlyVolumeChartResponsive(chart, scrollInner);

        function applyRange() {
            const sl = currentRangeSlice();
            chart.data.labels = sl.labels;
            chart.data.datasets[0].data = sl.vol;
            syncMonthlyVolumeChartMobileScrollWidth(chart, scrollInner);
            chart.resize();
            chart.update();
        }

        fromInput.addEventListener("change", applyRange);
        toInput.addEventListener("change", applyRange);

        resetBtn.addEventListener("click", () => {
            fromInput.value = periodKeyToMonthValue(dataMinPk);
            toInput.value = periodKeyToMonthValue(dataMaxPk);
            applyRange();
        });

        wireDownloads(dl, {
            filenameBase: "monthly-volume-history",
            getSlice: currentRangeSlice,
            getPngCanvas: () => canvas,
            getTitle: () => "Monthly volume history",
            getLegendItems: () => ([{ name: "Total Monthly Quantity", color: C.line }]),
            buildCsv: (slice) => {
                const series = [{ name: "Total Monthly Quantity", data: slice.vol }];
                return buildCsvFromSlice(slice.labels, series, (v) => (v === null || v === undefined ? "" : Number(v).toFixed(1)));
            },
            getSvgPayload: (slice) => ({
                title: "Monthly volume history",
                labels: slice.labels,
                y: axisFromChartScale(chart.scales && chart.scales.y, { min: 0, max: 810, step: 90, label: "TJ/Month" }),
                series: [{ name: "Total Monthly Quantity", color: C.line, data: slice.vol }]
            })
        });
        wireGasChartResizeGraphButton(container, chart, resizeGraphBtn);
    }

    function syncDailyVolumeChartMobileScrollWidth(chart, scrollInner) {
        if (!chart || !scrollInner) return;
        const n = chart.data && chart.data.labels ? chart.data.labels.length : 0;
        if (dailyChartIsMobileViewport() && n > 0) {
            const vw = window.innerWidth || 375;
            const perPoint = 7;
            const minW = Math.max(Math.floor(vw * 0.94), Math.min(2400, n * perPoint + 280));
            scrollInner.style.minWidth = minW + "px";
            scrollInner.style.width = minW + "px";
        } else {
            scrollInner.style.minWidth = "";
            scrollInner.style.width = "100%";
        }
    }

    function applyDailyVolumeChartResponsiveOptions(chart) {
        if (!chart || !chart.options) return;
        const mobile = dailyChartIsMobileViewport();
        const tiny = dailyChartIsTinyViewport();
        const opt = chart.options;

        opt.layout.padding = mobile
            ? { top: 4, right: 10, bottom: 6, left: 4 }
            : { top: 8, right: 16, bottom: 8, left: 6 };

        const x = opt.scales && opt.scales.x;
        if (x && x.ticks) {
            x.ticks.maxRotation = mobile ? 52 : 0;
            x.ticks.minRotation = mobile ? 48 : 0;
            x.ticks.font = { size: 11 };
        }

        const y = opt.scales && opt.scales.y;
        if (y && y.ticks) y.ticks.font = { size: 11 };

        if (y && y.title) {
            y.title.font = tiny
                ? { size: 10, weight: "600" }
                : mobile
                    ? { size: 11, weight: "600" }
                    : { size: 12, weight: "600" };
        }

        const tip = opt.plugins && opt.plugins.tooltip;
        if (tip) {
            tip.padding = mobile ? 8 : 12;
            tip.titleFont = mobile ? { size: 12 } : { size: 13 };
            tip.bodyFont = mobile ? { size: 12 } : { size: 12 };
        }
    }

    function bindDailyVolumeChartResponsive(chart, scrollInner) {
        const onChange = () => {
            applyDailyVolumeChartResponsiveOptions(chart);
            syncDailyVolumeChartMobileScrollWidth(chart, scrollInner);
            chart.resize();
            chart.update();
        };
        onChange();

        const mq = window.matchMedia(DAILY_CHART_MOBILE_MQ);
        const mqTiny = window.matchMedia(DAILY_CHART_TINY_MQ);
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", onChange);
            mqTiny.addEventListener("change", onChange);
        } else {
            mq.addListener(onChange);
            mqTiny.addListener(onChange);
        }

        let resizeTimer;
        window.addEventListener("resize", () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(onChange, 120);
        });
    }

    /**
     * Daily Volume History - three lines (Max / Ave / Min daily quantity per month). Isolated from other chart tabs.
     */
    function mountDailyVolumeHistoryChart(containerId) {
        const container = document.getElementById(containerId);
        if (!container || chartInstances[containerId]) return;
        if (!gasCsvRowsOk(gasData.daily_volume)) {
            mountGasCsvEmptyState(containerId, "No daily volume data is available.");
            return;
        }

        const rows = gasData.daily_volume;
        const sample = rows[0];

        const monthKey = findKeyAmong(sample, ["Month", "Date", "Period", "Trading Month"]);
        const maxKey = findKeyAmong(sample, ["Max Daily Quantity", "Maximum Daily Quantity"]);
        const avgKey = findKeyAmong(sample, [
            "Ave Daily Quantity",
            "Average Daily Quantity",
            "Avg Daily Quantity",
            "Mean Daily Quantity"
        ]);
        const minKey = findKeyAmong(sample, ["Min Daily Quantity", "Minimum Daily Quantity"]);

        if (!monthKey || !maxKey || !avgKey || !minKey) {
            mountGasCsvEmptyState(containerId, "No data available — the daily volume CSV is missing expected columns.");
            return;
        }

        let labels = rows.map(r => String(r[monthKey] ?? "").trim());
        let maxArr = rows.map(r => parseQuantityValue(r[maxKey]));
        let avgArr = rows.map(r => parseQuantityValue(r[avgKey]));
        let minArr = rows.map(r => parseQuantityValue(r[minKey]));

        const trimmed = trimTrailingEmptyRows(labels, maxArr, avgArr, minArr);
        labels = trimmed.labels;
        /** Placeholder / missing (e.g. "-") -> 0 for this tab only */
        let maxArrNorm = trimmed.max.map((v) => (v === null ? 0 : v));
        let avgArrNorm = trimmed.avg.map((v) => (v === null ? 0 : v));
        let minArrNorm = trimmed.min.map((v) => (v === null ? 0 : v));
        const pendingDvol = applyTrailingPendingZeros(
            labels,
            [maxArrNorm, avgArrNorm, minArrNorm],
            ["Max Daily Quantity", "Ave Daily Quantity", "Min Daily Quantity"]
        );
        maxArr = pendingDvol.series[0];
        avgArr = pendingDvol.series[1];
        minArr = pendingDvol.series[2];
        const latestMonthLabel = pendingDvol.latestMonthLabel;
        const pendingByLabel = pendingDvol.pendingByLabel;

        const periodKeys = labels.map(labelToPeriodKey);
        const validKeys = periodKeys.filter(k => k !== null);
        if (!validKeys.length) {
            mountGasCsvEmptyState(containerId, "No data available — no valid months in the daily volume CSV.");
            return;
        }

        const dataMinPk = Math.min(...validKeys);
        const dataMaxPk = Math.max(...validKeys);

        const C = DAILY_VOLUME_COLORS;

        container.innerHTML = "";
        container.classList.add("gas-chart-wrap", "gas-chart-wrap--daily-volume");
        container.style.minHeight = "";

        const tb = buildCompactToolbar(containerId, dataMinPk, dataMaxPk, { from: "dvol-from", to: "dvol-to" });
        const toolbar = tb.toolbar;
        const dl = tb.dl;
        const fromInput = tb.fromInput;
        const toInput = tb.toInput;
        const resetBtn = tb.resetBtn;
        const resizeGraphBtn = tb.resizeBtn;

        const host = document.createElement("div");
        host.className = "gas-chart-canvas-host gas-chart-canvas-host--panel gas-chart-canvas-host--daily-volume";

        const scrollWrap = document.createElement("div");
        scrollWrap.className = "gas-chart-canvas-scroll";

        const scrollInner = document.createElement("div");
        scrollInner.className = "gas-chart-canvas-scroll__inner";

        const canvas = document.createElement("canvas");
        scrollInner.appendChild(canvas);
        scrollWrap.appendChild(scrollInner);
        host.appendChild(scrollWrap);

        container.appendChild(toolbar);
        container.appendChild(host);

        const scrollHint = document.createElement("p");
        scrollHint.className = "gas-chart-daily-scroll-hint";
        scrollHint.setAttribute("role", "note");
        scrollHint.textContent = "Swipe or scroll sideways to see the full timeline.";
        container.appendChild(scrollHint);

        function sliceByPeriodRange(fromPk, toPk) {
            let a = fromPk;
            let b = toPk;
            if (a > b) {
                const t = a;
                a = b;
                b = t;
            }
            const fi = [];
            for (let i = 0; i < labels.length; i++) {
                const pk = periodKeys[i];
                if (pk === null) continue;
                if (pk >= a && pk <= b) fi.push(i);
            }
            return {
                labels: fi.map(i => labels[i]),
                max: fi.map(i => maxArr[i]),
                avg: fi.map(i => avgArr[i]),
                min: fi.map(i => minArr[i])
            };
        }

        function currentRangeSlice() {
            const fp = monthInputToPeriodKey(fromInput.value) ?? dataMinPk;
            const tp = monthInputToPeriodKey(toInput.value) ?? dataMaxPk;
            return sliceByPeriodRange(fp, tp);
        }

        const initial = currentRangeSlice();

        function formatDailyVolTooltipValue(v) {
            if (v === null || !Number.isFinite(v)) return "n/a";
            return Number(v).toFixed(3).replace(/\.?0+$/, "") || "0";
        }

        const chart = new Chart(canvas, {
            type: "line",
            data: {
                labels: initial.labels,
                datasets: [
                    dailyPriceLineDataset("Max Daily Quantity", initial.max, C.max),
                    dailyPriceLineDataset("Ave Daily Quantity", initial.avg, C.ave),
                    dailyPriceLineDataset("Min Daily Quantity", initial.min, C.min)
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                elements: {
                    line: { borderCapStyle: "round", borderJoinStyle: "round" },
                    point: { hoverBorderWidth: 2 }
                },
                layout: {
                    padding: { top: 8, right: 16, bottom: 8, left: 6 }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: "index",
                        intersect: false,
                        backgroundColor: "rgba(245, 245, 245, 0.96)",
                        titleColor: "#111111",
                        bodyColor: "#111111",
                        borderColor: "rgba(0, 0, 0, 0.12)",
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 10,
                        displayColors: true,
                        boxPadding: 6,
                        callbacks: {
                            title: (items) => {
                                if (!items.length) return "";
                                return formatDailyTooltipTitle(items[0].label);
                            },
                            label: (ctx) =>
                                gasChartPendingTooltipLabel(
                                    ctx,
                                    latestMonthLabel,
                                    pendingByLabel,
                                    (v) => formatDailyVolTooltipValue(v)
                                ),
                            filter: (item) =>
                                gasChartPendingTooltipFilter(item, latestMonthLabel, pendingByLabel)
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false,
                            drawOnChartArea: false
                        },
                        border: {
                            display: true,
                            color: "rgba(0, 0, 0, 0.12)"
                        },
                        afterBuildTicks: (axis) => {
                            const labs = axis.chart.data.labels || [];
                            const out = [];
                            for (let i = 0; i < labs.length; i++) {
                                const p = labelMonthYearParts(labs[i]);
                                if (!p) continue;
                                const prevP = i > 0 ? labelMonthYearParts(labs[i - 1]) : null;
                                if (i === 0 || !prevP || prevP.yyyy !== p.yyyy) {
                                    out.push({ value: i });
                                }
                            }
                            let ticks = out;
                            if (ticks.length > 1) {
                                ticks = ticks.slice(1);
                            }
                            axis.ticks = ticks;
                        },
                        ticks: {
                            maxRotation: 0,
                            autoSkip: false,
                            font: { size: 11 },
                            color: "#111111",
                            callback: function (rawValue) {
                                const labs = this.chart?.data?.labels || [];
                                const idx = Number(rawValue);
                                const lab = labs[idx];
                                const p = labelMonthYearParts(lab);
                                return p ? String(p.yyyy) : "";
                            }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        suggestedMin: 0,
                        grid: { color: "rgba(0, 0, 0, 0.06)" },
                        border: {
                            display: true,
                            color: "rgba(0, 0, 0, 0.12)"
                        },
                        title: {
                            display: true,
                            text: "TJ/Day",
                            color: "#111111",
                            font: { size: 12, weight: "600" },
                            rotation: -90,
                            padding: { top: 0, bottom: 12, left: 0, right: 0 }
                        },
                        ticks: {
                            font: { size: 11 },
                            color: "#111111",
                            callback: (value) => {
                                if (!Number.isFinite(value)) return "";
                                return Number(value).toFixed(2);
                            }
                        }
                    }
                }
            },
            plugins: [dailyVolumeCrosshairPlugin]
        });

        chartInstances[containerId] = chart;

        buildHtmlChartLegend(container, chart, "Daily volume series");

        bindDailyVolumeChartResponsive(chart, scrollInner);

        function applyRange() {
            const sl = currentRangeSlice();
            chart.data.labels = sl.labels;
            chart.data.datasets[0].data = sl.max;
            chart.data.datasets[1].data = sl.avg;
            chart.data.datasets[2].data = sl.min;
            syncDailyVolumeChartMobileScrollWidth(chart, scrollInner);
            chart.resize();
            chart.update();
        }

        fromInput.addEventListener("change", applyRange);
        toInput.addEventListener("change", applyRange);

        resetBtn.addEventListener("click", () => {
            fromInput.value = periodKeyToMonthValue(dataMinPk);
            toInput.value = periodKeyToMonthValue(dataMaxPk);
            applyRange();
        });

        wireDownloads(dl, {
            filenameBase: "daily-volume-history",
            getSlice: currentRangeSlice,
            getPngCanvas: () => canvas,
            getTitle: () => "Daily volume history",
            getLegendItems: () => ([
                { name: "Max Daily Quantity", color: C.max },
                { name: "Ave Daily Quantity", color: C.ave },
                { name: "Min Daily Quantity", color: C.min }
            ]),
            buildCsv: (slice) => {
                const series = [
                    { name: "Max Daily Quantity", data: slice.max },
                    { name: "Ave Daily Quantity", data: slice.avg },
                    { name: "Min Daily Quantity", data: slice.min }
                ];
                return buildCsvFromSlice(slice.labels, series, (v) => (v === null || v === undefined ? "" : Number(v).toFixed(3)));
            },
            getSvgPayload: (slice) => ({
                title: "Daily volume history",
                labels: slice.labels,
                y: axisFromChartScale(chart.scales && chart.scales.y, { min: 0, max: 810, step: 90, label: "TJ/Month" }),
                series: [
                    { name: "Max Daily Quantity", color: C.max, data: slice.max },
                    { name: "Ave Daily Quantity", color: C.ave, data: slice.avg },
                    { name: "Min Daily Quantity", color: C.min, data: slice.min }
                ]
            })
        });
        wireGasChartResizeGraphButton(container, chart, resizeGraphBtn);
    }

    /**
     * Price History Table (CPT-backed). Two tables + month nav. Does not use chart canvas.
     */
    function mountPriceHistoryTable(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        if (container.querySelector(".gas-price-history")) return;

        /* Tab loader is appended first; we must remove it before appending the real UI */
        container.querySelectorAll(".gas-tab-loader").forEach((n) => n.remove());

        const months = gasData.price_history_months || [];
        container.classList.add("gas-chart-wrap", "gas-price-history-wrap");
        container.style.minHeight = "";

        if (!months.length) {
            container.innerHTML =
                "<p class=\"gas-price-history-empty\">No data is available for the price history table.</p>";
            return;
        }

        function normalizePriceHistoryPeriod(iso) {
            const m = String(iso).trim().match(/^(\d{4})-(\d{2})/);
            return m ? `${m[1]}-${m[2]}` : String(iso).trim();
        }

        const byPeriod = {};
        months.forEach((row) => {
            if (row && row.period) {
                byPeriod[normalizePriceHistoryPeriod(row.period)] = row;
            }
        });

        const keys = months
            .map((r) => periodIsoToKey(r.period))
            .filter((k) => k !== null)
            .sort((a, b) => a - b);
        if (!keys.length) {
            container.innerHTML =
                "<p class=\"gas-price-history-empty\">No data is available — no valid periods in the price history data.</p>";
            return;
        }

        const minKey = keys[0];
        const maxKey = keys[keys.length - 1];
        let anchorKey = maxKey;

        const horizons = [
            { label: "INCEPTION", span: null },
            { label: "3 YEARS", span: 36 },
            { label: "2 YEARS", span: 24 },
            { label: "1 YEAR", span: 12 },
            { label: "9 MONTHS", span: 9 },
            { label: "6 MONTHS", span: 6 }
        ];

        function rowsInSpan(ak, span) {
            const lower = span == null ? -Infinity : ak - span;
            return months.filter((r) => {
                const k = periodIsoToKey(r.period);
                if (k === null) return false;
                return k <= ak && k > lower;
            });
        }

        function meanOf(list, prop) {
            const vals = list.map((r) => r[prop]).filter((v) => v !== null && Number.isFinite(Number(v)));
            if (!vals.length) return null;
            return vals.reduce((a, b) => a + b, 0) / vals.length;
        }

        const root = document.createElement("div");
        root.className = "gas-price-history";

        const toolbar = document.createElement("div");
        toolbar.className = "gas-price-history__toolbar";

        const titleLbl = document.createElement("span");
        titleLbl.className = "gas-price-history__toolbar-label";
        titleLbl.textContent = "PRICE HISTORY TABLE TO";

        const selectWrap = document.createElement("div");
        selectWrap.className = "gas-price-history__select-wrap";

        const calIcon = document.createElement("span");
        calIcon.className = "gas-price-history__select-icon";
        calIcon.setAttribute("aria-hidden", "true");
        calIcon.innerHTML =
            '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">' +
            "<rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\" ry=\"2\"></rect>" +
            "<line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\"></line>" +
            "<line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\"></line>" +
            "<line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\"></line>" +
            "</svg>";

        const select = document.createElement("select");
        select.className = "gas-price-history__select gas-chart-daily-toolbar__input";
        select.setAttribute("aria-label", "End month for table");

        const periodOptionsIso = keys.slice().sort((a, b) => b - a).map((pk) => periodKeyToIso(pk));
        periodOptionsIso.forEach((iso) => {
            const opt = document.createElement("option");
            opt.value = String(periodIsoToKey(iso));
            opt.textContent = formatPriceHistoryTableHeader(iso);
            select.appendChild(opt);
        });

        selectWrap.appendChild(calIcon);
        selectWrap.appendChild(select);

        const nav = document.createElement("div");
        nav.className = "gas-price-history__nav";

        const btnPrev = document.createElement("button");
        btnPrev.type = "button";
        btnPrev.className = "gas-price-history__btn gas-price-history__btn--primary button";
        btnPrev.textContent = "« PREV";

        const btnNext = document.createElement("button");
        btnNext.type = "button";
        btnNext.className = "gas-price-history__btn gas-price-history__btn--secondary button";
        btnNext.textContent = "NEXT »";

        nav.appendChild(btnPrev);
        nav.appendChild(btnNext);

        toolbar.appendChild(titleLbl);
        toolbar.appendChild(selectWrap);
        toolbar.appendChild(nav);

        let syncingSelectFromAnchor = false;

        const table1Wrap = document.createElement("div");
        table1Wrap.className = "gas-price-history__table-wrap";

        const sec2h = document.createElement("h3");
        sec2h.className = "gas-price-history__section-title";
        sec2h.textContent = "AVERAGES OF PRICES";

        const table2Wrap = document.createElement("div");
        table2Wrap.className = "gas-price-history__table-wrap";

        const scrollHintText = "Swipe or scroll sideways to see the full timeline.";
        function addPriceHistoryTableScrollHint() {
            const p = document.createElement("p");
            p.className = "gas-chart-daily-scroll-hint";
            p.setAttribute("role", "note");
            p.textContent = scrollHintText;
            return p;
        }

        root.appendChild(toolbar);
        root.appendChild(table1Wrap);
        root.appendChild(addPriceHistoryTableScrollHint());
        root.appendChild(sec2h);
        root.appendChild(table2Wrap);
        root.appendChild(addPriceHistoryTableScrollHint());
        container.appendChild(root);

        function updateNavState() {
            btnNext.disabled = anchorKey >= maxKey;
            btnPrev.disabled = anchorKey <= minKey;
            if (btnNext.disabled) {
                btnNext.classList.add("is-disabled");
            } else {
                btnNext.classList.remove("is-disabled");
            }
            if (btnPrev.disabled) {
                btnPrev.classList.add("is-disabled");
            } else {
                btnPrev.classList.remove("is-disabled");
            }
        }

        function syncSelectFromAnchor() {
            syncingSelectFromAnchor = true;
            const next = String(anchorKey);
            if (select.value !== next) {
                select.value = next;
            }
            syncingSelectFromAnchor = false;
        }

        function renderTables() {
            const ak = anchorKey;
            /* Summary averages always end at the latest published month so Prev/Next only move the 6-month window above. */
            const summaryEndKey = maxKey;

            const avgHead = horizons.map((h) => `<th scope="col">${h.label}</th>`).join("");
            const avgRows = ["max", "avg", "min"].map((prop, idx) => {
                const label = ["Maximum Price", "Average Price", "Minimum Price"][idx];
                const cells = horizons.map((h) => {
                    const list = rowsInSpan(summaryEndKey, h.span);
                    const v = meanOf(list, prop);
                    return `<td>${formatPriceHistoryMoney(v)}</td>`;
                }).join("");
                return `<tr><th scope="row">${label}</th>${cells}</tr>`;
            }).join("");

            table2Wrap.innerHTML =
                `<table class="gas-price-history__table" role="grid">` +
                `<thead><tr><th class="gas-price-history__th-corner"></th>${avgHead}</tr></thead>` +
                `<tbody>${avgRows}</tbody></table>`;

            const cols = [];
            for (let i = 0; i < 6; i++) {
                const pk = ak - i;
                const iso = periodKeyToIso(pk);
                cols.push({ iso, row: iso ? byPeriod[iso] : null });
            }

            table1Wrap.innerHTML =
                `<table class="gas-price-history__table" role="grid">` +
                `<thead><tr><th class="gas-price-history__th-corner"></th>${cols.map((c) => `<th scope="col">${formatPriceHistoryTableHeader(c.iso)}</th>`).join("")}</tr></thead>` +
                `<tbody>` +
                `<tr><th scope="row">Maximum Price</th>${cols.map((c) => `<td>${formatPriceHistoryMoney(c.row ? c.row.max : null)}</td>`).join("")}</tr>` +
                `<tr><th scope="row">Average Price</th>${cols.map((c) => `<td>${formatPriceHistoryMoney(c.row ? c.row.avg : null)}</td>`).join("")}</tr>` +
                `<tr><th scope="row">Minimum Price</th>${cols.map((c) => `<td>${formatPriceHistoryMoney(c.row ? c.row.min : null)}</td>`).join("")}</tr>` +
                `</tbody></table>`;

            syncSelectFromAnchor();
            updateNavState();
        }

        function onUserPickReferenceMonth() {
            if (syncingSelectFromAnchor) return;
            const v = parseInt(select.value, 10);
            if (!Number.isFinite(v)) return;
            if (v < minKey || v > maxKey) return;
            if (v === anchorKey) return;
            anchorKey = v;
            renderTables();
        }

        select.addEventListener("change", onUserPickReferenceMonth);
        select.addEventListener("input", onUserPickReferenceMonth);

        btnPrev.addEventListener("click", () => {
            if (anchorKey > minKey) {
                anchorKey -= 1;
                renderTables();
            }
        });

        btnNext.addEventListener("click", () => {
            if (anchorKey < maxKey) {
                anchorKey += 1;
                renderTables();
            }
        });

        renderTables();
    }

    function formatBidTj(val) {
        if (val === null || val === undefined || !Number.isFinite(Number(val))) return "—";
        return `${Number(val).toFixed(2)} TJ`;
    }

    function formatBidGj(val) {
        if (val === null || val === undefined || !Number.isFinite(Number(val))) return "—";
        return `$${Number(val).toFixed(2)} /GJ`;
    }

    /**
     * Bid information and scheduled gas (CPT-backed). Two-column summary + month nav (matches gastrading reference).
     */
    function mountBidScheduledPanel(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        if (container.querySelector(".gas-bid-scheduled")) return;

        container.querySelectorAll(".gas-tab-loader").forEach((n) => n.remove());

        let months = gasData.bid_scheduled_months || [];
        if (!Array.isArray(months)) {
            months = [];
        }

        container.classList.add("gas-chart-wrap", "gas-bid-scheduled-wrap");
        container.style.minHeight = "";

        if (!months.length) {
            container.innerHTML =
                "<p class=\"gas-bid-scheduled-empty\">No data is available for bid and scheduled gas.</p>";
            return;
        }

        function normalizeBidPeriod(iso) {
            const m = String(iso).trim().match(/^(\d{4})-(\d{2})/);
            return m ? `${m[1]}-${m[2]}` : String(iso).trim();
        }

        const byPeriod = {};
        months.forEach((row) => {
            if (row && row.period) byPeriod[normalizeBidPeriod(row.period)] = row;
        });

        const keys = months
            .map((r) => periodIsoToKey(r.period))
            .filter((k) => k !== null)
            .sort((a, b) => a - b);
        if (!keys.length) {
            container.innerHTML =
                "<p class=\"gas-bid-scheduled-empty\">No data is available — no valid periods in bid and scheduled data.</p>";
            return;
        }

        const minKey = keys[0];
        const maxKey = keys[keys.length - 1];
        let anchorKey = maxKey;

        const root = document.createElement("div");
        root.className = "gas-bid-scheduled";

        const toolbar = document.createElement("div");
        toolbar.className = "gas-price-history__toolbar gas-bid-scheduled__toolbar";

        const titleLbl = document.createElement("span");
        titleLbl.className = "gas-price-history__toolbar-label";
        titleLbl.textContent = "BID INFORMATION AND SCHEDULED GAS FOR:";

        const selectWrap = document.createElement("div");
        selectWrap.className = "gas-price-history__select-wrap";

        const calIcon = document.createElement("span");
        calIcon.className = "gas-price-history__select-icon";
        calIcon.setAttribute("aria-hidden", "true");
        calIcon.innerHTML =
            '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">' +
            "<rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\" ry=\"2\"></rect>" +
            "<line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\"></line>" +
            "<line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\"></line>" +
            "<line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\"></line>" +
            "</svg>";

        const select = document.createElement("select");
        select.className = "gas-price-history__select gas-chart-daily-toolbar__input";
        select.setAttribute("aria-label", "Month for bid and scheduled gas");

        keys.slice()
            .sort((a, b) => b - a)
            .forEach((pk) => {
                const iso = periodKeyToIso(pk);
                const opt = document.createElement("option");
                opt.value = String(pk);
                opt.textContent = formatPriceHistoryTableHeader(iso);
                select.appendChild(opt);
            });

        selectWrap.appendChild(calIcon);
        selectWrap.appendChild(select);

        const nav = document.createElement("div");
        nav.className = "gas-price-history__nav";

        const btnPrev = document.createElement("button");
        btnPrev.type = "button";
        btnPrev.className = "gas-price-history__btn gas-price-history__btn--primary button";
        btnPrev.textContent = "« PREV";

        const btnNext = document.createElement("button");
        btnNext.type = "button";
        btnNext.className = "gas-price-history__btn gas-price-history__btn--secondary button";
        btnNext.textContent = "NEXT »";

        nav.appendChild(btnPrev);
        nav.appendChild(btnNext);

        toolbar.appendChild(titleLbl);
        toolbar.appendChild(selectWrap);
        toolbar.appendChild(nav);

        const bodyWrap = document.createElement("div");
        bodyWrap.className = "gas-bid-scheduled__body";

        const hint = document.createElement("p");
        hint.className = "gas-chart-daily-scroll-hint gas-bid-scheduled__hint";
        hint.setAttribute("role", "note");
        hint.textContent = "Swipe or scroll sideways to see the full timeline.";

        root.appendChild(toolbar);
        root.appendChild(bodyWrap);
        root.appendChild(hint);
        container.appendChild(root);

        let syncingSelectFromAnchor = false;

        function updateNavState() {
            btnNext.disabled = anchorKey >= maxKey;
            btnPrev.disabled = anchorKey <= minKey;
            btnNext.classList.toggle("is-disabled", btnNext.disabled);
            btnPrev.classList.toggle("is-disabled", btnPrev.disabled);
        }

        function syncSelectFromAnchor() {
            syncingSelectFromAnchor = true;
            const next = String(anchorKey);
            if (select.value !== next) select.value = next;
            syncingSelectFromAnchor = false;
        }

        function statRow(label, valueHtml) {
            return (
                `<tr class="gas-bid-scheduled__stat-row"><th scope="row" class="gas-bid-scheduled__stat-label">${label}</th>` +
                `<td class="gas-bid-scheduled__stat-value">${valueHtml}</td></tr>`
            );
        }

        function renderBody() {
            const iso = periodKeyToIso(anchorKey);
            const row = iso ? byPeriod[normalizeBidPeriod(iso)] : null;

            const bidOfferHtml =
                `<table class="gas-bid-scheduled__stats" role="grid">` +
                `<thead><tr><th class="gas-bid-scheduled__col-title" scope="colgroup" colspan="2">Offers to Purchase</th></tr></thead><tbody>` +
                statRow("Total Quantity", row ? formatBidTj(row.bid_qty) : "—") +
                statRow("Average Price", row ? formatBidGj(row.bid_avg) : "—") +
                statRow("Highest Price", row ? formatBidGj(row.bid_high) : "—") +
                statRow("Lowest Price", row ? formatBidGj(row.bid_low) : "—") +
                `</tbody></table>`;

            const schdHtml =
                `<table class="gas-bid-scheduled__stats" role="grid">` +
                `<thead><tr><th class="gas-bid-scheduled__col-title" scope="colgroup" colspan="2">Scheduled for Sale</th></tr></thead><tbody>` +
                statRow("Total Quantity", row ? formatBidTj(row.schd_qty) : "—") +
                statRow("Average Price", row ? formatBidGj(row.schd_avg) : "—") +
                statRow("Highest Price", row ? formatBidGj(row.schd_high) : "—") +
                statRow("Lowest Price", row ? formatBidGj(row.schd_low) : "—") +
                `</tbody></table>`;

            const backupVal = row && row.backup != null ? formatBidGj(row.backup) : "—";

            bodyWrap.innerHTML =
                `<div class="gas-bid-scheduled__scroll">` +
                `<div class="gas-bid-scheduled__grid">` +
                `<div class="gas-bid-scheduled__col">${bidOfferHtml}</div>` +
                `<div class="gas-bid-scheduled__col">${schdHtml}</div>` +
                `</div>` +
                `<div class="gas-bid-scheduled__backup" role="region" aria-label="Back up gas price">` +
                `<span class="gas-bid-scheduled__backup-label">Back Up Gas Price</span>` +
                `<span class="gas-bid-scheduled__backup-value">${backupVal}</span></div>` +
                `</div>`;

            syncSelectFromAnchor();
            updateNavState();
        }

        function onUserPickMonth() {
            if (syncingSelectFromAnchor) return;
            const v = parseInt(select.value, 10);
            if (!Number.isFinite(v)) return;
            if (v < minKey || v > maxKey) return;
            if (v === anchorKey) return;
            anchorKey = v;
            renderBody();
        }

        select.addEventListener("change", onUserPickMonth);
        select.addEventListener("input", onUserPickMonth);

        btnPrev.addEventListener("click", () => {
            if (anchorKey > minKey) {
                anchorKey -= 1;
                renderBody();
            }
        });

        btnNext.addEventListener("click", () => {
            if (anchorKey < maxKey) {
                anchorKey += 1;
                renderBody();
            }
        });

        renderBody();
    }

    function createChart(containerId, type, labels, datasets) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (chartInstances[containerId]) return;

        container.innerHTML = "";
        container.style.minHeight = "600px";

        const canvas = document.createElement("canvas");
        canvas.style.height = "600px";
        canvas.style.width = "100%";

        container.appendChild(canvas);

        const chart = new Chart(canvas, {
            type,
            data: { labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                plugins: {
                    legend: { position: "top" }
                },
                scales: {
                    x: { ticks: { maxRotation: 0 } },
                    y: { beginAtZero: false }
                }
            }
        });

        chartInstances[containerId] = chart;
    }

    // --- Render per tab ------------------------------------------------------

    function renderTab(containerId) {

        switch (containerId) {

            case "chart-dailypricehistory":
                mountDailyPriceHistoryChart(containerId);
                break;

            case "chart-forecastvsactualprice":
                mountForecastVsActualChart(containerId);
                break;

            case "chart-monthlyvolumehistory":
                mountMonthlyVolumeHistoryChart(containerId);
                break;

            case "chart-dailyvolumehistory":
                mountDailyVolumeHistoryChart(containerId);
                break;

            case "chart-pricehistory":
                mountPriceHistoryTable(containerId);
                break;

            case "chart-bidinformationandscheduledgas":
                mountBidScheduledPanel(containerId);
                break;
        }
    }

    // --- Initial load (first active tab) ------------------------------------
    /* Kadence puts kt-tab-title-active on <li>; href lives on inner <a.kt-tab-title> */

    function getActiveKadenceTabHref() {
        const link =
            document.querySelector(".kt-tab-title-active a.kt-tab-title[href^='#']") ||
            document.querySelector(".kt-tabs-title-list .kt-tab-title-active a[href^='#']") ||
            document.querySelector("a.kt-tab-title.kt-tab-title-active[href^='#']");
        return link ? link.getAttribute("href") : null;
    }

    function resizeAllCharts() {
        Object.values(chartInstances).forEach((ch) => {
            ch.resize();
            ch.update();
        });
    }

    function autoFitActiveChartIfAny(opts) {
        const o = opts || {};
        const href = getActiveKadenceTabHref();
        if (!href) return;
        const tabId = href.replace("#", "");
        const containerId = tabToChartMap[tabId];
        if (!containerId) return;
        const ch = chartInstances[containerId];
        const el = document.getElementById(containerId);
        if (ch && el && el.classList.contains("gas-chart-wrap")) {
            const rect = el.getBoundingClientRect();
            const vh = gasChartViewportHeight();
            const hb = gasChartStickyHeaderBottom();
            // Only auto-fit when the chart is actually on screen (or near it),
            // otherwise it shrinks the chart block while it's far below the fold.
            const visibleEnough = rect.bottom > hb + 80 && rect.top < vh - 120;
            if (o.force || visibleEnough) {
                applyGasChartViewportFit(el, ch, { minHeight: 550 });
            }
        }
    }

    function showGasTabLoader(containerId) {
        const el = document.getElementById(containerId);
        if (!el) return;
        el.classList.remove("gas-chart-wrap", "gas-price-history-wrap", "gas-bid-scheduled-wrap");
        el.innerHTML = "";
        const wrap = document.createElement("div");
        wrap.className = "gas-tab-loader";
        wrap.setAttribute("role", "status");
        wrap.setAttribute("aria-live", "polite");
        wrap.innerHTML =
            "<span class=\"gas-tab-loader__spinner\" aria-hidden=\"true\"></span><span class=\"gas-tab-loader__text\">Loading…</span>";
        el.appendChild(wrap);
    }

    function gasTabIsInitialized(containerId) {
        const el = document.getElementById(containerId);
        if (!el) return true;
        if (el.querySelector(".gas-chart-empty")) return true;
        if (chartInstances[containerId]) return true;
        if (containerId === "chart-pricehistory") {
            if (el.querySelector(".gas-price-history") || el.querySelector(".gas-price-history-empty")) {
                return true;
            }
        }
        if (containerId === "chart-bidinformationandscheduledgas") {
            if (el.querySelector(".gas-bid-scheduled") || el.querySelector(".gas-bid-scheduled-empty")) {
                return true;
            }
        }
        return false;
    }

    const hrefOnLoad = getActiveKadenceTabHref();
    if (hrefOnLoad) {
        const tabId = hrefOnLoad.replace("#", "");
        const containerId = tabToChartMap[tabId];
        if (containerId) {
            const runInitial = () => {
                renderTab(containerId);
                resizeAllCharts();
                setTimeout(resizeAllCharts, 120);
                setTimeout(resizeAllCharts, 450);
                // Initial load - only auto-fit if the chart is actually visible.
                setTimeout(autoFitActiveChartIfAny, 520);
            };
            if (!gasTabIsInitialized(containerId)) {
                showGasTabLoader(containerId);
                requestAnimationFrame(runInitial);
            } else {
                runInitial();
            }
        }
    }

    // --- Tab click (lazy render + resize fix) --------------------------------

    document.addEventListener("click", function (e) {

        const tabLink = e.target.closest("a[href^='#']");
        if (!tabLink) return;

        const href = tabLink.getAttribute("href");
        if (!href || href.length < 2) return;

        const tabId = href.slice(1);
        const containerId = tabToChartMap[tabId];
        if (!containerId) return;

        if (!gasTabIsInitialized(containerId)) {
            showGasTabLoader(containerId);
        }

        setTimeout(() => {

            if (gasTabIsInitialized(containerId)) {
                resizeAllCharts();
                // Returning to an already-initialized tab should still re-fit.
                setTimeout(() => autoFitActiveChartIfAny({ force: true }), 120);
                setTimeout(() => autoFitActiveChartIfAny({ force: true }), 450);
                return;
            }

            requestAnimationFrame(() => {
                renderTab(containerId);
                resizeAllCharts();
                // Force-fit after tab click, with retries for Chart.js/Kadence timing.
                setTimeout(() => autoFitActiveChartIfAny({ force: true }), 220);
                setTimeout(() => autoFitActiveChartIfAny({ force: true }), 650);
            });

        }, 450);
    });

});
