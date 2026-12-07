(function () {
  function reveal(timeline, target, { at, duration = .42, axis = "y", distance = 85, ease = "power3.out" }) {
    const horizontal = axis === "x";
    timeline.fromTo(target, {
      clipPath: horizontal ? "inset(0 100% 0 0)" : "inset(100% 0 0 0)",
      [axis]: distance
    }, { clipPath: "inset(0 0 0 0)", [axis]: 0, duration, ease }, at);
  }

  function propagate(timeline, steps, { accent = "#b74c29", duration = .4, ease = "power3.out" } = {}) {
    for (const step of steps) {
      reveal(timeline, step.track, { at: step.at, axis: "x", distance: 0, duration, ease });
      timeline.to(step.card, { borderColor: accent, duration: .15, ease }, step.at);
      timeline.fromTo(step.result, { opacity: 0 }, { opacity: 1, duration: .16, ease }, step.at + duration);
    }
  }

  function correction(timeline, { strike, replacement, at, direction = "x", duration = .36, ease = "power3.out" }) {
    reveal(timeline, strike, { at, duration, axis: direction, distance: 0, ease });
    reveal(timeline, replacement, { at: at + duration * .35, duration, distance: 16, ease });
  }
  window.MotionSystem = { reveal, propagate, correction };
}());

