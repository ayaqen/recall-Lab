import { useRef, useState } from "react";
import { heroOutcome, today } from "../lib/demos.js";
import { gradeKeyHandler, useUpdateEffect } from "../lib/hooks.js";
import GradeButtons from "./GradeButtons.jsx";

// The page opens with a card: it asks before it tells, the way Recall Lab does.
export default function Hero() {
  const [phase, setPhase] = useState("question"); // question → answer → graded
  const [result, setResult] = useState(null);
  const revealRef = useRef(null);
  const answerRef = useRef(null);
  const resultRef = useRef(null);

  // Move focus to what just appeared, so keyboard and screen reader users follow along.
  useUpdateEffect(() => {
    const target = { question: revealRef, answer: answerRef, graded: resultRef }[phase].current;
    target?.focus({ preventScroll: true });
  }, [phase]);

  const grade = (name) => {
    setResult({ grade: name, ...heroOutcome(name, today()) });
    setPhase("graded");
  };

  return (
    <section className="hero frame" aria-labelledby="hero-question">
      <div className="hero-card" onKeyDown={gradeKeyHandler(phase === "answer", grade)}>
        <p className="hero-place">
          <span>How learning works › Retrieval practice</span>
          <span className="pill">New card</span>
        </p>

        <div className="qa">
          <span className="qa-mark" aria-hidden="true">
            Q:
          </span>
          <h1 id="hero-question">
            Which helps you remember your notes a week from now: reading them again, or quizzing yourself on them?
          </h1>
        </div>

        <div className="hero-actions" hidden={phase !== "question"}>
          <button type="button" className="button primary large" ref={revealRef} onClick={() => setPhase("answer")}>
            Show answer
          </button>
        </div>

        <div className="qa hero-answer" ref={answerRef} tabIndex={-1} hidden={phase === "question"}>
          <span className="qa-mark" aria-hidden="true">
            A:
          </span>
          <p>
            <span className="visually-hidden">Answer: </span>Quizzing yourself. In a 2006 study by Roediger and
            Karpicke, students who took a practice test on a passage remembered more of it a week later than students
            who spent the time rereading it. Rereading only came out ahead when the test was five minutes away.
          </p>
        </div>

        {phase === "answer" && (
          <div className="hero-grade">
            <p className="hero-prompt" id="hero-prompt">
              How well did you recall it?
            </p>
            <GradeButtons onGrade={grade} labelledBy="hero-prompt" />
          </div>
        )}

        {phase === "graded" && result && (
          <div className="hero-result" data-grade={result.grade} ref={resultRef} tabIndex={-1}>
            <p>{result.text}</p>
            <p className="hero-result-links">
              <button type="button" className="button" onClick={() => setPhase("question")}>
                Ask me again
              </button>
              <a href="#spacing">See how the gaps grow</a>
            </p>
          </div>
        )}
      </div>

      <div className="intro">
        <p>
          Recall Lab turns the questions in your course notes into cards like that one. It asks before it shows, and
          your answers decide when each card comes back: tomorrow, next week, next month. It is free and open source,
          needs no account, and keeps your progress in your browser.
        </p>
        <p className="intro-links">
          <a className="button primary" href="review/">
            Open the review page
          </a>
          <a className="button" href="https://github.com/ayaqen/recall-Lab">
            View the code on GitHub
          </a>
        </p>
      </div>
    </section>
  );
}
