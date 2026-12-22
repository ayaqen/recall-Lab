import { useEffect, useRef, useState } from "react";
import {
  GRADE_NAMES,
  MAX_REVIEWS,
  START_EASE,
  addDays,
  addReview,
  axisEnd,
  niceStep,
  offset,
  partialCubic,
  plural,
  rulerNote,
  runOf,
  today,
} from "../lib/demos.js";
import { gradeKeyHandler, useMotionAllowed, useUpdateEffect } from "../lib/hooks.js";
import GradeButtons from "./GradeButtons.jsx";
import Section from "./Section.jsx";

// Start with the run the README describes: Good four times, so gaps of 1, 6, 15 and 38 days.
const FIRST_RUN = runOf(["good", "good", "good", "good"]);
// The size the ruler is drawn at before the browser measures it (and in the prerendered page).
const DRAWN_SIZE = { width: 960, height: 240 };

function formatDay(day, withYear) {
  const [year, month, date] = day.split("-").map(Number);
  const options = { weekday: "short", day: "numeric", month: "short", timeZone: "UTC", ...(withYear ? { year: "numeric" } : {}) };
  return new Intl.DateTimeFormat(undefined, options).format(new Date(Date.UTC(year, month - 1, date)));
}

export default function SpacingRuler() {
  const [history, setHistory] = useState(FIRST_RUN);
  const [view, setView] = useState({ end: axisEnd(FIRST_RUN), grow: 1 });
  const [size, setSize] = useState(DRAWN_SIZE);
  const [startDay, setStartDay] = useState(null);
  const svgRef = useRef(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const motion = useMotionAllowed();

  // In the browser: measure the ruler so its text stays crisp, and date the run from today.
  useEffect(() => {
    setStartDay(today());
    const svg = svgRef.current;
    const measure = () => setSize({ width: svg.clientWidth || DRAWN_SIZE.width, height: svg.clientHeight || DRAWN_SIZE.height });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  // After each answer, stretch the axis to fit and draw the newest arc out to its due day.
  useUpdateEffect(() => {
    const from = viewRef.current.end;
    const to = axisEnd(history);
    if (!motion) {
      setView({ end: to, grow: 1 });
      return undefined;
    }
    let frame = 0;
    const began = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - began) / 650);
      const eased = 1 - (1 - t) ** 3;
      setView({ end: from + (to - from) * eased, grow: eased });
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [history]);

  const grade = (name) => setHistory((run) => addReview(run, name));
  const full = history.length >= MAX_REVIEWS;
  const last = history.at(-1)?.state;

  const { width, height } = size;
  const left = 12;
  const right = 22;
  const axis = height - 44;
  const ceiling = 26;
  const x = (day) => left + (day / view.end) * (width - left - right);
  const step = niceStep(view.end / (width < 480 ? 4 : 7));
  const ticks = [];
  for (let day = 0; day <= view.end + 1e-6; day += step) ticks.push(day);

  let next = { value: "Today", note: "the card is new" };
  if (last) {
    const due = offset(last.due);
    const dated = startDay && addDays(startDay, due);
    next = {
      value: dated ? formatDay(dated, dated.slice(0, 4) !== startDay.slice(0, 4)) : `Day ${due.toLocaleString("en-US")}`,
      note: `${plural(last.interval, "day")} after review ${history.length}`,
    };
  }

  return (
    <Section
      id="spacing"
      title="Every right answer earns a longer gap"
      intro="Grade one card through a run of reviews. Each review happens on the day the card is due, and each arc is the wait before the next one. Answer Good every time and the gaps run 1, 6, 15, then 38 days. Again sends the card back to tomorrow and lowers its ease, so later gaps grow more slowly. The numbers come from the SM-2 scheduler the review page uses."
    >
      <div className="instrument needs-js" onKeyDown={gradeKeyHandler(!full, grade)}>
        <div className="ruler-controls">
          <GradeButtons compact onGrade={grade} disabled={full} label="Grade the card’s next review" />
          <button type="button" className="button" onClick={() => setHistory([])}>
            Start over
          </button>
        </div>

        <div className="ruler-frame">
          <svg className="ruler" ref={svgRef} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
            <line className="axis" x1={left} x2={width - right} y1={axis} y2={axis} />
            {ticks.map((day) => (
              <g key={day}>
                <line className="tick" x1={x(day)} x2={x(day)} y1={axis} y2={axis + 6} />
                <text className="tick-label" x={x(day)} y={axis + 21}>
                  {Math.round(day).toLocaleString("en-US")}
                </text>
              </g>
            ))}
            <text className="caption" x={left} y={height - 3}>
              Days since the first review
            </text>

            {history.map(({ day, grade: answer, state }, index) => {
              const x1 = x(offset(day));
              const x2 = x(offset(state.due));
              const span = x2 - x1;
              const rise = Math.min(axis - ceiling, 8 + span * 0.42);
              const lift = axis - (rise * 4) / 3;
              const t = index === history.length - 1 ? view.grow : 1;
              return (
                <g key={index}>
                  <path className="arc" data-grade={answer} d={partialCubic([x1, axis, x1, lift, x2, lift, x2, axis], t)} />
                  {t === 1 && span >= 20 && (
                    <text className="arc-label" x={(x1 + x2) / 2} y={axis - rise - 8}>
                      {span >= 58 ? plural(state.interval, "day") : state.interval}
                    </text>
                  )}
                  <circle className="dot" cx={x1} cy={axis} r={4} />
                </g>
              );
            })}

            {(!last || view.grow === 1) && <circle className="next" cx={x(last ? offset(last.due) : 0)} cy={axis} r={5.5} />}
          </svg>
        </div>

        <dl className="readout">
          <div>
            <dt>Next review</dt>
            <dd>
              {next.value}
              <small>{next.note}</small>
            </dd>
          </div>
          <div>
            <dt>Reviews so far</dt>
            <dd>{history.length}</dd>
          </div>
          <div>
            <dt>Ease</dt>
            <dd>{(last?.ease ?? START_EASE).toFixed(2)}</dd>
          </div>
          <div>
            <dt>Times forgotten</dt>
            <dd>{last?.lapses ?? 0}</dd>
          </div>
        </dl>
        <p className="ruler-note" role="status">
          {rulerNote(history)}
        </p>

        <h3 className="visually-hidden" id="hops-title">
          Reviews of this card
        </h3>
        <ol className="hops" aria-labelledby="hops-title">
          {history.map(({ day, grade: answer, state }, index) => (
            <li key={index} data-grade={answer}>
              <b>Day {offset(day).toLocaleString("en-US")}</b> {GRADE_NAMES[answer]}, back in {plural(state.interval, "day")}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
