// Emberwatch flight recorder: samples the aircraft state a few times a
// second while you fly, keeps the sortie's extremes, and lets the pilot
// download the trace as CSV with the L key. It only reads state the game
// already publishes on window.E, so it never steers the simulation.
(function () {
  "use strict";
  var SAMPLE_MS = 250;
  var MAX_SAMPLES = 7200; // thirty minutes at four samples a second
  var trace = [];
  var startedAt = 0;
  var lastSampleAt = 0;
  var extremes = null;

  function freshExtremes() {
    return {
      highestAlt: -Infinity,
      lowestAlt: Infinity,
      fastestSpeed: 0,
      steepestBank: 0,
      hardestSink: 0,
      longestClimb: 0
    };
  }
  extremes = freshExtremes();

  function plane() {
    if (!window.E) return null;
    return E.plane || E.aircraft || E.F || null;
  }

  function readNumber(obj, names) {
    for (var i = 0; i < names.length; i++) {
      var value = obj ? obj[names[i]] : undefined;
      if (typeof value === "number" && isFinite(value)) return value;
    }
    return null;
  }

  function snapshot(now) {
    var p = plane();
    if (!p) return null;
    var inner = p.p && typeof p.p === "object" ? p.p : p;
    var alt = readNumber(inner, ["alt", "altitude", "y"]);
    var speed = readNumber(inner, ["speed", "spd", "velocity"]);
    var heading = readNumber(inner, ["heading", "hdg", "yaw"]);
    var bank = readNumber(inner, ["bank", "roll"]);
    var sink = readNumber(inner, ["vs", "verticalSpeed", "vy"]);
    if (alt === null && speed === null) return null;
    return {
      t: Math.round((now - startedAt) / 100) / 10,
      alt: alt,
      speed: speed,
      heading: heading,
      bank: bank,
      sink: sink
    };
  }

  function updateExtremes(row) {
    if (row.alt !== null) {
      if (row.alt > extremes.highestAlt) extremes.highestAlt = row.alt;
      if (row.alt < extremes.lowestAlt) extremes.lowestAlt = row.alt;
    }
    if (row.speed !== null && row.speed > extremes.fastestSpeed) {
      extremes.fastestSpeed = row.speed;
    }
    if (row.bank !== null && Math.abs(row.bank) > extremes.steepestBank) {
      extremes.steepestBank = Math.abs(row.bank);
    }
    if (row.sink !== null) {
      if (row.sink < extremes.hardestSink) extremes.hardestSink = row.sink;
      if (row.sink > extremes.longestClimb) extremes.longestClimb = row.sink;
    }
  }

  function tick(now) {
    if (!startedAt) startedAt = now;
    if (now - lastSampleAt >= SAMPLE_MS) {
      lastSampleAt = now;
      var row = snapshot(now);
      if (row) {
        trace.push(row);
        if (trace.length > MAX_SAMPLES) trace.shift();
        updateExtremes(row);
      }
    }
    requestAnimationFrame(tick);
  }

  function cell(value) {
    return value === null || value === undefined ? "" : String(Math.round(value * 100) / 100);
  }

  function toCsv() {
    var lines = ["seconds,altitude,speed,heading_deg,bank_rad,vertical_speed"];
    for (var i = 0; i < trace.length; i++) {
      var r = trace[i];
      lines.push([cell(r.t), cell(r.alt), cell(r.speed), cell(r.heading), cell(r.bank), cell(r.sink)].join(","));
    }
    lines.push("# highest_altitude," + cell(extremes.highestAlt));
    lines.push("# fastest_speed," + cell(extremes.fastestSpeed));
    lines.push("# steepest_bank_rad," + cell(extremes.steepestBank));
    lines.push("# hardest_sink," + cell(extremes.hardestSink));
    return lines.join("\n") + "\n";
  }

  function download() {
    if (!trace.length) return;
    var blob = new Blob([toCsv()], { type: "text/csv" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "emberwatch-flight-log.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "l" || event.key === "L") download();
  });

  window.EmberwatchRecorder = {
    samples: function () { return trace.length; },
    extremes: function () { return extremes; },
    csv: toCsv,
    download: download,
    reset: function () {
      trace = [];
      extremes = freshExtremes();
      startedAt = 0;
      lastSampleAt = 0;
    }
  };

  requestAnimationFrame(tick);
})();
