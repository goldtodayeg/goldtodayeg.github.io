/* أسعار الذهب والدولار في مصر — تحميل وتحديث الأرقام */
(function () {
  "use strict";

  var OZ_GRAMS = 31.1034768;
  var GOLD_API = "https://api.gold-api.com/price/XAU";
  var FX_API = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json";
  var REFRESH_MS = 5 * 60 * 1000;

  function $(id) { return document.getElementById(id); }

  function setText(id, txt) {
    var el = $(id);
    if (el) el.textContent = txt;
  }

  function num(v, d) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    return Number(v).toLocaleString("en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function stamp(iso) {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
        timeZone: "Africa/Cairo",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(iso));
    } catch (e) {
      return "";
    }
  }

  function dateAr(isoDate) {
    if (!isoDate) return "";
    try {
      var parts = String(isoDate).split("-");
      var dt = new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2]));
      return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
        timeZone: "UTC", day: "numeric", month: "long", year: "numeric"
      }).format(dt);
    } catch (e) {
      return String(isoDate);
    }
  }

  function setStatus(text, cls) {
    var chip = $("status-chip");
    if (!chip) return;
    chip.textContent = text;
    chip.className = "status-chip" + (cls ? " " + cls : "");
  }

  function render(d, live) {
    var egp = Number(d.egp);
    var spot = Number(d.spot);
    var ozEgp = spot * egp;
    var g24 = ozEgp / OZ_GRAMS;
    var g21 = g24 * 21 / 24;
    var g18 = g24 * 18 / 24;
    var g14 = g24 * 14 / 24;
    var pound = g21 * 8;

    setText("g24", num(g24, 0));
    setText("g21", num(g21, 0));
    setText("g18", num(g18, 0));
    setText("g14", num(g14, 0));
    setText("pound", num(pound, 0));
    setText("oz-usd", num(spot, 2));
    setText("oz-egp", num(ozEgp, 0));

    setText("usd", num(egp, 2));
    setText("eur", d.eur ? num(egp / Number(d.eur), 2) : "—");
    setText("sar", d.sar ? num(egp / Number(d.sar), 2) : "—");

    var goldWhen = d.goldTime ? stamp(d.goldTime) : "";
    var goldLine = goldWhen
      ? "سعر الذهب: آخر تحديث من المصدر " + goldWhen + " (بتوقيت القاهرة)"
      : "سعر الذهب: المصدر مش باعت وقت تحديث، فالوقت غير معروف";

    var fxWhen = d.fxDate ? dateAr(d.fxDate) : "";
    var fxLine = fxWhen
      ? "سعر الصرف: بيانات يوم " + fxWhen + " (بيتحدّث يوميًا)"
      : "سعر الصرف: تاريخ البيانات غير معروف";

    setText("updated-at", goldLine);
    setText("fx-updated", fxLine);
    setText("footer-updated", goldLine);
    setText("footer-fx-updated", fxLine);

    if (live) {
      setStatus("أسعار حيّة من المصادر", "live");
    } else {
      setStatus("أسعار محفوظة — التحديث المباشر متعطّل حاليًا", "saved");
    }
  }

  function fromSaved() {
    return fetch("prices.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) { render(d, false); })
      .catch(function () {
        setStatus("مش قادرين نجيب الأسعار دلوقتي — جرّب تحديث الصفحة", "");
      });
  }

  function load() {
    setStatus("جارٍ تحديث الأسعار…", "");
    Promise.all([
      fetch(GOLD_API, { cache: "no-store" }).then(function (r) { return r.json(); }),
      fetch(FX_API, { cache: "no-store" }).then(function (r) { return r.json(); })
    ]).then(function (res) {
      var gold = res[0] || {};
      var fx = (res[1] && res[1].usd) || {};
      if (!gold.price || !fx.egp) throw new Error("payload");
      render({
        spot: gold.price,
        egp: fx.egp,
        eur: fx.eur,
        sar: fx.sar,
        goldTime: gold.updatedAt,
        fxDate: res[1].date
      }, true);
    }).catch(function () {
      fromSaved();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    load();
    var btn = $("refresh-btn");
    if (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        load();
      });
    }
    window.setInterval(load, REFRESH_MS);
  });
})();
