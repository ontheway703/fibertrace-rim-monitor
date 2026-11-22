/* The source of every reading, chart and event in the simulated scan. */
(() => {
  "use strict";
  const length = 240;
  const interval = 5;
  const lastStep = 180;
  const threshold = 55;
  const riseLimit = 4;
  const confirmation = 3;
  const lookback = 60 / interval;
  const scenarios = {
    heat: { label: "局部升温", start: 100, point: 96 },
    stable: { label: "平稳运行", start: 100, point: 96 },
    fault: { label: "模拟断纤", start: 100, point: 150 },
  };
  const status = ["正常", "升温预警", "定温报警", "信号缺失"];
  const cache = new Map();

  function timeLabel(step) {
    const seconds = step * interval;
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  }
  function zone(point) {
    return "Z" + String(Math.floor(point / 30) + 1).padStart(2, "0");
  }
  function bearing(point) {
    return ["正北", "东北", "正东", "东南", "正南", "西南", "正西", "西北"][Math.round(point / 30) % 8];
  }
  function smooth(value) {
    const x = Math.max(0, Math.min(1, value));
    return x * x * (3 - 2 * x);
  }
  function temperature(scenario, step, point) {
    if (scenario === "fault" && step >= 60 && step < 140 && point >= 150) return NaN;
    const angle = (2 * Math.PI * point) / length;
    let value =
      32.8 +
      1.9 * Math.sin(2 * angle + 0.45) +
      1.1 * Math.sin(5 * angle - 1.1) +
      0.75 * Math.sin(9 * angle + 0.5) +
      0.48 * Math.sin(17 * angle) +
      0.25 * Math.sin(31 * angle + step / 19) +
      0.6 * Math.sin(step / 34);
    if (scenario === "heat") {
      const amplitude = 36.8 * smooth((step - 36) / 77) * (1 - smooth((step - 123) / 49));
      const distance = Math.min(Math.abs(point - 96), length - Math.abs(point - 96));
      value += amplitude * Math.exp(-0.5 * (distance / 7.2) ** 2);
    }
    return Math.round(value * 10) / 10;
  }
  function eventFor(frame, previous) {
    if (!previous) return { step: 0, title: "开始采样", detail: "全线已取得初始温度", point: null, level: 0 };
    const firstMissing = frame.states.indexOf(3);
    const event = { step: frame.step, level: frame.level, point: frame.peakPoint };
    if (frame.level === 3)
      return { ...event, title: "光纤信号中断", detail: firstMissing + "–239 m 缺测", point: firstMissing };
    if (frame.level === 2)
      return {
        ...event,
        title: "定温报警触发",
        detail: zone(frame.peakPoint) + " · " + frame.peakPoint + " m",
      };
    if (frame.level === 1) {
      let fastest = 0;
      for (let point = 1; point < length; point++) {
        if (
          frame.states[point] === 1 &&
          (frame.states[fastest] !== 1 || frame.rates[point] > frame.rates[fastest])
        )
          fastest = point;
      }
      return {
        ...event,
        title: "温升速率预警",
        detail: zone(fastest) + " · " + fastest + " m",
        point: fastest,
      };
    }
    if (previous.level === 3)
      return { ...event, title: "测温信号恢复", detail: "全线测点重新有效", point: previous.states.indexOf(3) };
    return { ...event, title: "温度告警解除", detail: "当前扫描已恢复正常" };
  }
  function series(scenario) {
    if (cache.has(scenario)) return cache.get(scenario);
    const frames = [];
    const events = [];
    const highStreak = new Uint8Array(length);
    const riseStreak = new Uint8Array(length);
    const validStreak = new Uint16Array(length);
    for (let step = 0; step <= lastStep; step++) {
      const values = new Float64Array(length);
      const rates = new Float64Array(length).fill(NaN);
      const states = new Uint8Array(length);
      let peak = -Infinity,
        peakPoint = 0,
        sum = 0,
        valid = 0,
        level = 0;
      for (let point = 0; point < length; point++) {
        const value = temperature(scenario, step, point);
        values[point] = value;
        if (Number.isFinite(value)) {
          validStreak[point]++;
          if (validStreak[point] > lookback)
            rates[point] = Math.round((value - frames[step - lookback].values[point]) * 10) / 10;
          highStreak[point] = value >= threshold ? Math.min(confirmation, highStreak[point] + 1) : 0;
          riseStreak[point] = rates[point] >= riseLimit ? Math.min(confirmation, riseStreak[point] + 1) : 0;
          states[point] = highStreak[point] >= confirmation ? 2 : riseStreak[point] >= confirmation ? 1 : 0;
          valid++;
          sum += value;
          if (value > peak) {
            peak = value;
            peakPoint = point;
          }
        } else {
          validStreak[point] = highStreak[point] = riseStreak[point] = 0;
          states[point] = 3;
        }
        level = Math.max(level, states[point]);
      }
      const frame = { step, values, rates, states, valid, peak, peakPoint, average: sum / valid, level };
      const previous = frames[step - 1];
      if (!previous || frame.level !== previous.level) events.push(eventFor(frame, previous));
      frames.push(frame);
    }
    const result = { frames, events };
    cache.set(scenario, result);
    return result;
  }
  globalThis.RimModel = Object.freeze({
    length,
    interval,
    lastStep,
    threshold,
    riseLimit,
    confirmation,
    scenarios,
    status,
    timeLabel,
    zone,
    bearing,
    series,
  });
})();
