(() => {
  "use strict";
  const model = RimModel,
    draw = RimGraphics;
  const $ = (id) => document.getElementById(id);
  const tank = $("tank"),
    chart = $("chart"),
    timeline = $("timeline"),
    distance = $("distance");
  const help = $("help");
  const image = new Image();
  const state = {
    scenario: "heat",
    step: model.scenarios.heat.start,
    point: model.scenarios.heat.point,
    view: "iso",
    chart: "profile",
    playing: false,
  };
  let source = model.series(state.scenario);
  let tankLayout,
    chartLayout,
    timer,
    pendingPaint = false,
    eventKey = "";

  function paint() {
    pendingPaint = false;
    const frame = source.frames[state.step];
    tankLayout = draw.tank(tank, state.view, frame, state.point, image);
    chartLayout = draw.chart(chart, state.chart, source, frame, state.point);
  }
  function requestPaint() {
    if (pendingPaint) return;
    pendingPaint = true;
    requestAnimationFrame(paint);
  }
  function icons(root = document) {
    root.querySelectorAll("canvas[data-icon]").forEach(draw.icon);
  }
  function renderEvents() {
    const events = source.events.filter((event) => event.step <= state.step).reverse();
    const key = state.scenario + "-" + events.length;
    if (key === eventKey) return;
    eventKey = key;
    $("event-count").textContent = events.length + " 条";
    const items = events.map((event) => {
      const li = document.createElement("li"),
        button = document.createElement("button");
      button.type = "button";
      const dot = document.createElement("i");
      dot.className = "event-dot s" + event.level;
      dot.setAttribute("aria-hidden", "true");
      const title = document.createElement("span");
      title.className = "event-title";
      title.textContent = event.title;
      const detail = document.createElement("span");
      detail.className = "event-detail";
      detail.textContent = event.detail;
      const time = document.createElement("time");
      time.textContent = model.timeLabel(event.step);
      time.dateTime = "PT" + event.step * model.interval + "S";
      button.setAttribute("aria-label", "回看 " + time.textContent + " " + event.title + "，" + event.detail);
      button.append(dot, title, detail, time);
      button.addEventListener("click", () => {
        pause();
        state.step = event.step;
        if (event.point !== null) state.point = event.point;
        render();
      });
      li.appendChild(button);
      return li;
    });
    $("events").replaceChildren(...items);
  }
  function render() {
    const frame = source.frames[state.step],
      value = frame.values[state.point];
    const pointText = Number.isFinite(value) ? value.toFixed(1) + " °C" : "缺测";
    const time = model.timeLabel(state.step);
    $("peak").textContent = frame.peak.toFixed(1);
    $("average").textContent = frame.average.toFixed(1);
    $("valid").textContent = frame.valid;
    $("frame-tag").textContent = "第 " + (state.step + 1) + " 帧";
    $("frame-status").className = "status level" + frame.level;
    $("frame-status").textContent = model.status[frame.level];
    const target = frame.level === 3 ? frame.states.indexOf(3) : frame.peakPoint;
    $("locate-label").textContent = frame.level === 3 ? "缺测起点" : "峰值位置";
    $("peak-location").textContent = model.zone(target) + " · " + target + " m · " + model.bearing(target);
    $("locate").setAttribute("aria-label", "定位" + $("locate-label").textContent + "，" + target + " 米");
    timeline.value = state.step;
    timeline.style.setProperty("--progress", (state.step / model.lastStep) * 100 + "%");
    timeline.setAttribute("aria-valuetext", time + "，共 15 分钟");
    $("time").textContent = time;
    const playIcon = state.playing ? "pause" : "play";
    if ($("play-icon").dataset.icon !== playIcon) {
      $("play-icon").dataset.icon = playIcon;
      draw.icon($("play-icon"));
    }
    $("play-label").textContent = state.playing
      ? "暂停回放"
      : state.step === model.lastStep
        ? "重新播放"
        : "播放回放";
    $("play-state").textContent = state.playing
      ? "播放中"
      : state.step === model.lastStep
        ? "回放结束"
        : "已暂停";
    if (Number(distance.value) !== state.point || !distance.value) distance.value = state.point;
    $("probe-read").textContent = pointText;
    $("legend-title").textContent = state.chart === "profile" ? "光纤温度" : state.point + " m 测点温度";
    const pointAria = state.point + " 米，" + model.zone(state.point) + "，" + pointText;
    tank.setAttribute("aria-valuenow", state.point);
    tank.setAttribute("aria-valuetext", pointAria);
    const isProfile = state.chart === "profile";
    chart.setAttribute("aria-label", isProfile ? "沿线温度剖面，选择测点" : "测点温度趋势，选择回放时间");
    chart.setAttribute("aria-valuemax", isProfile ? model.length - 1 : model.lastStep);
    chart.setAttribute("aria-valuenow", isProfile ? state.point : state.step);
    chart.setAttribute("aria-valuetext", isProfile ? pointAria : time + "，" + pointText);
    renderEvents();
    requestPaint();
  }
  function pause() {
    clearInterval(timer);
    state.playing = false;
  }
  function play() {
    pause();
    if (state.step >= model.lastStep) state.step = 0;
    state.playing = true;
    timer = setInterval(
      () => {
        state.step = Math.min(model.lastStep, state.step + 1);
        if (state.step === model.lastStep) pause();
        render();
      },
      (model.interval * 1000) / Number($("speed").value),
    );
  }
  function seek(step) {
    pause();
    state.step = Math.min(model.lastStep, Math.max(0, Math.round(step)));
    render();
  }
  function selectPoint(point) {
    if (!Number.isFinite(point)) return;
    state.point = Math.min(model.length - 1, Math.max(0, Math.round(point)));
    render();
  }
  function keySlider(event, current, max, change) {
    const keys = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };
    let value;
    if (event.key === "Home") value = 0;
    else if (event.key === "End") value = max;
    else if (Object.hasOwn(keys, event.key)) value = current + keys[event.key];
    else return;
    event.preventDefault();
    change(value);
  }
  function toggle(selector, property, key) {
    document.querySelectorAll(selector).forEach((button) =>
      button.addEventListener("click", () => {
        state[property] = button.dataset[key];
        document
          .querySelectorAll(selector)
          .forEach((other) => other.setAttribute("aria-pressed", other === button));
        render();
      }),
    );
  }
  function exportFrame() {
    const frame = source.frames[state.step],
      time = model.timeLabel(state.step);
    const rows = [
      [
        "数据来源",
        "模拟工况",
        "储罐",
        "帧序号",
        "回放时间(mm:ss)",
        "里程(m)",
        "分区",
        "温度(°C)",
        "温升速率(°C/min)",
        "状态",
      ],
    ];
    frame.values.forEach((value, i) => {
      rows.push([
        "模拟",
        model.scenarios[state.scenario].label,
        "T-101",
        state.step + 1,
        time,
        i,
        model.zone(i),
        Number.isFinite(value) ? value.toFixed(1) : "",
        Number.isFinite(frame.rates[i]) ? frame.rates[i].toFixed(1) : "",
        model.status[frame.states[i]],
      ]);
    });
    const blob = new Blob(["\uFEFF", rows.map((row) => row.join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = "T-101-" + model.scenarios[state.scenario].label + "-" + time.replace(":", "m") + "s.csv";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $("scenario").addEventListener("change", (event) => {
    pause();
    state.scenario = event.target.value;
    source = model.series(state.scenario);
    state.step = model.scenarios[state.scenario].start;
    state.point = model.scenarios[state.scenario].point;
    render();
  });
  $("play").addEventListener("click", () => {
    if (state.playing) pause();
    else play();
    render();
  });
  $("speed").addEventListener("change", () => {
    if (state.playing) play();
    render();
  });
  $("reset").addEventListener("click", () => seek(0));
  timeline.addEventListener("input", () => seek(Number(timeline.value)));
  $("locate").addEventListener("click", () => {
    const frame = source.frames[state.step];
    selectPoint(frame.level === 3 ? frame.states.indexOf(3) : frame.peakPoint);
    tank.focus({ preventScroll: true });
  });
  distance.addEventListener("input", () => {
    if (distance.value && distance.validity.valid) selectPoint(distance.valueAsNumber);
  });
  const commitDistance = () => {
    selectPoint(Number.isFinite(distance.valueAsNumber) ? distance.valueAsNumber : state.point);
    distance.value = state.point;
  };
  distance.addEventListener("change", commitDistance);
  distance.addEventListener("blur", commitDistance);
  distance.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      commitDistance();
      distance.blur();
    }
  });
  toggle("[data-view]", "view", "view");
  toggle("[data-chart]", "chart", "chart");
  tank.addEventListener("click", (event) => {
    const rect = tank.getBoundingClientRect();
    const point = draw.nearestPoint(tankLayout, event.clientX - rect.left, event.clientY - rect.top);
    if (point !== null) selectPoint(point);
  });
  chart.addEventListener("click", (event) => {
    if (!chartLayout) return;
    const x = event.clientX - chart.getBoundingClientRect().left;
    const index = ((x - chartLayout.left) / (chartLayout.right - chartLayout.left)) * chartLayout.end;
    if (state.chart === "profile") selectPoint(index);
    else seek(index);
  });
  tank.addEventListener("keydown", (event) => keySlider(event, state.point, model.length - 1, selectPoint));
  chart.addEventListener("keydown", (event) => {
    if (state.chart === "profile") keySlider(event, state.point, model.length - 1, selectPoint);
    else keySlider(event, state.step, model.lastStep, seek);
  });
  $("about").addEventListener("click", () => {
    help.showModal();
    requestAnimationFrame(() => icons(help));
  });
  $("close-help").addEventListener("click", () => help.close());
  $("help-ok").addEventListener("click", () => help.close());
  help.addEventListener("click", (event) => {
    const rect = help.getBoundingClientRect();
    if (
      event.target === help &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    )
      help.close();
  });
  $("export").addEventListener("click", exportFrame);
  const observer = new ResizeObserver(requestPaint);
  observer.observe(tank);
  observer.observe(chart);
  window.addEventListener("resize", () => {
    icons();
    requestPaint();
  });
  image.addEventListener("load", requestPaint);
  image.src = "assets/tank.webp";
  icons();
  render();
})();
