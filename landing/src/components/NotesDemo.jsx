import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { NOTES_FILE, SAMPLE_NOTES, checkNotes, plural } from "../lib/demos.js";
import { useUpdateEffect } from "../lib/hooks.js";
import CardText from "./CardText.jsx";
import Section from "./Section.jsx";

export default function NotesDemo() {
  const [text, setText] = useState(SAMPLE_NOTES);
  const [announcement, setAnnouncement] = useState("");
  const areaRef = useRef(null);
  const gutterRef = useRef(null);
  const check = useMemo(() => checkNotes(text), [text]);

  // Keep the line numbers level with the text after every edit, as well as on scroll.
  useLayoutEffect(() => {
    if (gutterRef.current && areaRef.current) gutterRef.current.scrollTop = areaRef.current.scrollTop;
  }, [text]);

  // Announce the check's result when it changes, but not when the page loads.
  useUpdateEffect(() => setAnnouncement(check.announcement), [check.announcement]);

  const reset = () => {
    setText(SAMPLE_NOTES);
    areaRef.current.scrollTop = 0;
    areaRef.current.focus();
  };

  return (
    <Section
      id="notes"
      title="Write cards in the notes you already keep"
      intro={
        <>
          A line that starts with <code>Q:</code> and one that starts with <code>A:</code> make a card. The nearest
          heading becomes its topic, and an answer can run over several lines or hold a code block. Edit the notes
          below: the cards and the check beside them come from the same parser as <code>npm run check</code>.
        </>
      }
    >
      <div className="bench">
        <div className="editor">
          <div className="file-tab">
            <span className="file-name" id="notes-file">
              {NOTES_FILE}
            </span>
            <button type="button" className="button small needs-js" onClick={reset}>
              Reset notes
            </button>
          </div>
          <div className="editor-body">
            <pre className="gutter" ref={gutterRef} aria-hidden="true">
              {Array.from({ length: check.lineCount }, (_, index) => (
                <span key={index} className={check.badLines.has(index + 1) ? "bad" : undefined}>
                  {index + 1}
                </span>
              ))}
            </pre>
            <textarea
              ref={areaRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onScroll={(event) => {
                gutterRef.current.scrollTop = event.currentTarget.scrollTop;
              }}
              aria-labelledby="notes-file"
              aria-describedby="notes-hint"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              wrap="off"
            />
          </div>
          <p className="hint" id="notes-hint">
            Try deleting the <code>A:</code> on line 9, or pasting a question in twice.
          </p>
        </div>

        <div className="output needs-js">
          <h3 className="output-title" id="cards-title">
            {plural(check.cards.length, "card")}
          </h3>
          <ol className="minicards" aria-labelledby="cards-title">
            {check.cards.map((card) => (
              <li className="minicard" key={card.id}>
                <p className="minicard-place">
                  <span>{card.topic ? `${check.title} › ${card.topic}` : check.title}</span>
                  <span className="minicard-source">{card.source.split("/").pop()}</span>
                </p>
                <div className="minicard-q">
                  <CardText text={card.question} />
                </div>
                <div className="minicard-a">
                  <CardText text={card.answer} />
                </div>
              </li>
            ))}
            {!check.cards.length && (
              <li className="empty">No cards yet. Add a line beginning with Q: and, under it, one beginning with A:.</li>
            )}
          </ol>
          <div className="console">
            <p className="console-command">
              <span aria-hidden="true">$ </span>npm run check
            </p>
            <pre>
              {check.output.map((line, index) => (
                <span key={index} className={line.problem ? "problem" : undefined}>
                  {line.text}
                </span>
              ))}
            </pre>
          </div>
          <p className="visually-hidden" role="status">
            {announcement}
          </p>
        </div>
      </div>
    </Section>
  );
}
