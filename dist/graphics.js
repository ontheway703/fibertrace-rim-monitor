(() => {
  "use strict";
  const model = RimModel;
  const fullTurn = Math.PI * 2;
  const mono = '"SFMono-Regular",Consolas,"Liberation Mono",monospace';
  const sans = '"Inter","PingFang SC","Microsoft YaHei",sans-serif';
  const colors = ["#75eaba", "#ffcc6d", "#ff895a", "#a6b6b0"];
  const iconPaths = {
    dashboard: "M3 3.5h7v7H3z M14 3.5h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    book: "M3 5q5-2.1 9 1.1Q16 2.9 21 5v14q-5-1.8-9 1.1Q8 17.2 3 19z M12 6.1v14",
    info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0z M12 10.5v6 M12 7.2v.4",
    sliders:
      "M3 7h7m4 0h7M3 17h3m4 0h11 M14 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0z M10 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0z",
    down: "M5 9l7 7 7-7",
    play: "M6.5 4.5l12 7.5-12 7.5z",
    pause: "M7 4.5v15 M16 4.5v15",
    cube: "M12 2.2l9 5.1v9.4L12 22l-9-5.3V7.3z M3 7.3l9 5.2 9-5.2 M12 12.5V22",
    pulse: "M2 13h5l3.5-8 4 14 3-8H22",
    pin: "M19.4 9.4c0 5.2-7.4 12-7.4 12S4.6 14.6 4.6 9.4a7.4 7.4 0 1 1 14.8 0z M14.3 9.3a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0z",
    focus: "M3 8V4h4 M17 4h4v4 M21 16v4h-4 M7 20H3v-4 M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0z",
    chart: "M3 3v17h18 M6 15l4.5-5 3.5 2.5L20 6",
    clock: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0z M12 6v6l4 2.5",
    reset: "M3.5 11a8.5 8.5 0 1 1 2 6 M3.5 4.5V11H10",
    download: "M12 3v11 M7.5 10.5l4.5 4.5 4.5-4.5 M4 16v4h16v-4",
    close: "M5 5l14 14 M19 5L5 19",
  };
  function surface(canvas) {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const pw = Math.max(1, Math.round(w * dpr)),
      ph = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }
  function icon(canvas) {
    canvas.setAttribute("aria-hidden", "true");
    const { ctx, w, h } = surface(canvas);
    if (!w || !h) return;
    ctx.scale(w / 24, h / 24);
    const name = canvas.dataset.icon;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = getComputedStyle(canvas).color;
    ctx.lineWidth = name === "pause" ? 3.5 : 1.7;
    if (name === "fiber") {
      ctx.lineWidth = 1.9;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = ["#d0f4ac", "#a5e8b3", "#73ce9f"][i];
        const y = 8 + i * 4;
        ctx.beginPath();
        ctx.moveTo(2, y + 3);
        ctx.bezierCurveTo(6, y + 4, 7.3, y - 5.5, 11, y - 2.4);
        ctx.bezierCurveTo(14.2, y + 1, 15.1, y + 1.4, 18, y - 2.3);
        ctx.lineTo(21.4, y - 5.4);
        ctx.stroke();
      }
    } else if (name === "play") {
      ctx.fillStyle = "#c5f09e";
      ctx.fill(new Path2D(iconPaths.play));
    } else if (iconPaths[name]) {
      ctx.stroke(new Path2D(iconPaths[name]));
    }
  }
  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function circle(ctx, x, y, r, fill, stroke, width = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, fullTurn);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function box(ctx, x, y, w, h, radius, fill, border) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (border) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = border;
      ctx.stroke();
    }
  }
  function label(ctx, value, x, y, font, color, align = "left") {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(value, x, y);
  }
  function ringPosition(layout, point) {
    const angle = (fullTurn * point) / model.length;
    return { x: layout.x + layout.rx * Math.sin(angle), y: layout.y - layout.ry * Math.cos(angle) };
  }
  function floor(ctx, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, h * 0.29, w, h * 0.71);
    ctx.clip();
    const fade = ctx.createLinearGradient(0, h * 0.3, 0, h);
    fade.addColorStop(0, "#64827000");
    fade.addColorStop(0.5, "#86b09926");
    fade.addColorStop(1, "#86b09910");
    ctx.strokeStyle = fade;
    ctx.lineWidth = 0.75;
    for (let i = -w; i < 2.2 * w; i += 42) {
      line(ctx, i, h, i + h * 1.8, 0);
      line(ctx, i, h, i - h * 1.8, 0);
    }
    ctx.restore();
  }
  function compass(ctx, w) {
    const x = w - 33,
      y = 23;
    label(ctx, "N", x, y - 10, "bold 10px " + mono, "#d6e5da", "center");
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x + 5, y + 8);
    ctx.lineTo(x, y + 5);
    ctx.closePath();
    ctx.fillStyle = "#dbebe0";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x - 5, y + 8);
    ctx.lineTo(x, y + 5);
    ctx.closePath();
    ctx.fillStyle = "#678a76";
    ctx.fill();
  }
  function plan(ctx, w, h) {
    const r = Math.min(h * 0.39, w * 0.27);
    const layout = { x: w * 0.49, y: h * 0.51, rx: r, ry: r };
    const { x, y } = layout;
    const metal = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, 5, x, y, r);
    metal.addColorStop(0, "#3c5348");
    metal.addColorStop(1, "#263b31");
    circle(ctx, x, y, r + 7, "#14271e", "#849b8b");
    circle(ctx, x, y, r - 1, metal, "#637c6b");
    circle(ctx, x, y, r * 0.51, null, "#78937c60");
    for (let i = 0; i < 8; i++) {
      const a = (i * fullTurn) / 8;
      ctx.strokeStyle = "#809c887a";
      ctx.lineWidth = 0.8;
      line(
        ctx,
        x + Math.sin(a) * r * 0.21,
        y - Math.cos(a) * r * 0.21,
        x + Math.sin(a) * r,
        y - Math.cos(a) * r,
      );
      const middle = a + Math.PI / 8;
      label(
        ctx,
        model.zone(i * 30),
        x + Math.sin(middle) * r * 0.74,
        y - Math.cos(middle) * r * 0.74 + 3.5,
        "10px " + mono,
        "#c1d3c4",
        "center",
      );
    }
    circle(ctx, x, y, r * 0.21, "#2b4236", "#6f8c78");
    label(ctx, "N", x, y - r - 12, "600 11px " + mono, "#d9e9dd", "center");
    return layout;
  }
  function tankLayout(ctx, w, h, image) {
    const width = Math.min(w * (w < 500 ? 0.78 : 0.705), h * 1.97);
    const height = width * 0.58;
    const left = w * 0.485 - width / 2,
      top = (h - height) / 2;
    ctx.drawImage(image, left, top, width, height);
    return { x: left + width * 0.5, y: top + height * 0.314, rx: width * 0.465, ry: height * 0.162 };
  }
  function tank(canvas, mode, frame, point, image) {
    const { ctx, w, h } = surface(canvas);
    if (!w || !h) return null;
    floor(ctx, w, h);
    const iso = mode === "iso" && image.complete && image.naturalWidth > 0;
    const layout = iso ? tankLayout(ctx, w, h, image) : plan(ctx, w, h);
    ctx.lineCap = "round";
    for (let i = 0; i < model.length; i++) {
      if (frame.states[i] === 3 && i % 4 < 2) continue;
      const a = ringPosition(layout, i),
        b = ringPosition(layout, i + 1);
      ctx.strokeStyle = colors[frame.states[i]];
      ctx.lineWidth = iso ? 2.8 : 3.5;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = iso ? 4 : 2;
      line(ctx, a.x, a.y, b.x, b.y);
    }
    ctx.shadowBlur = 0;
    const mark = ringPosition(layout, point);
    const color = colors[frame.states[point]];
    const value = frame.values[point];
    const title = point + " m  ·  " + (Number.isFinite(value) ? value.toFixed(1) + " °C" : "缺测");
    ctx.font = "600 12px " + mono + "," + sans;
    const width = ctx.measureText(title).width + 17,
      height = 26;
    const right = mark.x >= layout.x;
    const x = Math.max(7, Math.min(w - width - 7, right ? mark.x + 24 : mark.x - width - 24));
    const y = Math.max(5, Math.min(h - height - 3, mark.y + (mark.y < layout.y ? -40 : 15)));
    const cap = Math.min(x + width - 8, Math.max(x + 8, mark.x));
    ctx.lineWidth = 1;
    ctx.strokeStyle = color;
    line(ctx, mark.x, mark.y, cap, y + height / 2);
    circle(ctx, mark.x, mark.y, 8, "#152b2280", color, 1.2);
    circle(ctx, mark.x, mark.y, 3.5, color, "#f1fff5", 1.3);
    box(ctx, x, y, width, height, 5, "#15251ff2", "#789582");
    label(ctx, title, x + width / 2, y + 17.5, "600 12px " + mono + "," + sans, "#ecf7ed", "center");
    compass(ctx, w);
    return layout;
  }
  function nearestPoint(layout, x, y) {
    if (!layout) return null;
    let closest = null,
      best = 27 ** 2;
    for (let i = 0; i < model.length; i++) {
      const p = ringPosition(layout, i);
      const square = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (square < best) {
        best = square;
        closest = i;
      }
    }
    return closest;
  }
  function chart(canvas, kind, series, frame, point) {
    const { ctx, w, h } = surface(canvas);
    if (!w || !h) return null;
    const history = kind === "history";
    const end = history ? model.lastStep : model.length;
    const values = history
      ? series.frames.slice(0, frame.step + 1).map((item) => item.values[point])
      : frame.values;
    const current = history ? frame.step : point;
    const left = 32,
      right = w - 14,
      top = 15,
      bottom = h - 37;
    const x = (i) => left + ((right - left) * i) / end;
    const y = (v) => bottom - ((bottom - top) * (v - 20)) / 60;
    ctx.lineWidth = 1;
    for (let v = 20; v <= 80; v += 10) {
      ctx.strokeStyle = "#e2e9e2";
      line(ctx, left, y(v), right, y(v));
      label(ctx, v, left - 7, y(v) + 3, "11px " + mono, "#617569", "right");
    }
    label(ctx, "°C", 3, 10, "11px " + mono, "#5b6e61");
    const ticks = history ? [0, 36, 72, 108, 144, 180] : [0, 40, 80, 120, 160, 200, 240];
    for (const t of ticks) {
      ctx.strokeStyle = "#e9eee8";
      line(ctx, x(t), top, x(t), bottom);
      label(ctx, history ? String(t / 12) : String(t), x(t), bottom + 15, "11px " + mono, "#617569", "center");
    }
    label(
      ctx,
      history ? "回放时间 (min)" : "沿线里程 (m)",
      right + 6,
      h - 3,
      "11px " + sans,
      "#586e60",
      "right",
    );
    if (history && frame.step < model.lastStep) {
      ctx.fillStyle = "#edf2ed99";
      ctx.fillRect(x(frame.step), top, right - x(frame.step), bottom - top);
      if (right - x(frame.step) > 62)
        label(ctx, "待回放", (right + x(frame.step)) / 2, top + 16, "12px " + sans, "#6e8273", "center");
    }
    const fill = ctx.createLinearGradient(0, top, 0, bottom);
    fill.addColorStop(0, "#42a87883");
    fill.addColorStop(1, "#91cdb02b");
    let start = 0;
    while (start < values.length) {
      const valid = Number.isFinite(values[start]);
      let stop = start + 1;
      while (stop < values.length && Number.isFinite(values[stop]) === valid) stop++;
      if (valid) {
        const path = new Path2D();
        path.moveTo(x(start), y(values[start]));
        for (let i = start + 1; i < stop; i++) path.lineTo(x(i), y(values[i]));
        const area = new Path2D(path);
        area.lineTo(x(stop - 1), bottom);
        area.lineTo(x(start), bottom);
        area.closePath();
        ctx.fillStyle = fill;
        ctx.fill(area);
        ctx.strokeStyle = "#23855a";
        ctx.lineWidth = 2.15;
        ctx.lineJoin = "round";
        ctx.stroke(path);
      } else {
        const l = x(start),
          r = x(Math.min(end, stop));
        ctx.save();
        ctx.beginPath();
        ctx.rect(l, top, r - l, bottom - top);
        ctx.clip();
        ctx.fillStyle = "#edf0f1af";
        ctx.fillRect(l, top, r - l, bottom - top);
        ctx.strokeStyle = "#a5afb840";
        ctx.lineWidth = 0.8;
        for (let dx = l - (bottom - top); dx < r; dx += 9) line(ctx, dx, bottom, dx + bottom - top, top);
        if (r - l > 54) label(ctx, "信号缺失", (l + r) / 2, bottom - 9, "12px " + sans, "#687779", "center");
        ctx.restore();
      }
      start = stop;
    }
    ctx.strokeStyle = "#c88663";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    line(ctx, left, y(model.threshold), right, y(model.threshold));
    ctx.strokeStyle = "#508269";
    ctx.setLineDash([3, 4]);
    line(ctx, x(current), top, x(current), bottom);
    ctx.setLineDash([]);
    const value = values[current],
      valid = Number.isFinite(value);
    const dotY = valid ? y(value) : (top + bottom) / 2;
    if (valid) circle(ctx, x(current), dotY, 4.2, "#287b51", "#fff", 1.5);
    const title = valid ? value.toFixed(1) + " °C" : "缺测";
    ctx.font = "600 11px " + mono + "," + sans;
    const bw = ctx.measureText(title).width + 12;
    const bx = Math.max(left, Math.min(right - bw, x(current) - bw / 2));
    const by = Math.max(0, dotY - 27);
    box(ctx, bx, by, bw, 19, 4, valid ? "#285b40" : "#626f74");
    label(ctx, title, bx + bw / 2, by + 13, "600 11px " + mono + "," + sans, "#fff", "center");
    return { left, right, end };
  }
  globalThis.RimGraphics = Object.freeze({ icon, tank, chart, nearestPoint });
})();
