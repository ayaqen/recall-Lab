import { GRADE_NAMES } from "../lib/demos.js";

const HINTS = { again: "Forgot it", hard: "Slow recall", good: "Recalled it", easy: "Instant" };
const KEYS = { again: 1, hard: 2, good: 3, easy: 4 };

/** The four grades, as on the review page. Each button carries the colour of its grade. */
export default function GradeButtons({ onGrade, compact = false, disabled = false, label, labelledBy }) {
  return (
    <div
      className={compact ? "grades compact" : "grades"}
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
    >
      {Object.keys(GRADE_NAMES).map((grade) => (
        <button key={grade} type="button" data-grade={grade} disabled={disabled} onClick={() => onGrade(grade)}>
          <b>{GRADE_NAMES[grade]}</b>
          {!compact && <span>{HINTS[grade]}</span>}
          <kbd aria-hidden="true">{KEYS[grade]}</kbd>
        </button>
      ))}
    </div>
  );
}
