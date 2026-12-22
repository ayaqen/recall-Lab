import { useLayoutEffect, useRef, useState } from "react";
import { COURSES, mixingNote, mixingOrders } from "../lib/demos.js";
import { useMotionAllowed } from "../lib/hooks.js";
import Section from "./Section.jsx";

const ORDERS = mixingOrders();
const LABELS = { blocked: "One course at a time", mixed: "Mixed, as Recall Lab does it" };

function Chip({ card }) {
  const course = COURSES.find((c) => c.id === card.course);
  return (
    <li className="chip" data-course={card.course} data-id={card.id}>
      <span aria-hidden="true">{card.id}</span>
      <span className="visually-hidden">
        {course.name} card {card.id.slice(1)}
      </span>
    </li>
  );
}

export default function MixingDemo() {
  const [order, setOrder] = useState("mixed");
  const queueRef = useRef(null);
  const before = useRef(null);
  const motion = useMotionAllowed();

  const choose = (name) => {
    // Remember where each card sat, so it can slide from there to its new place.
    before.current = new Map([...queueRef.current.children].map((node) => [node.dataset.id, node.getBoundingClientRect()]));
    setOrder(name);
  };

  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old || !motion) return;
    for (const node of queueRef.current.children) {
      const was = old.get(node.dataset.id);
      const now = node.getBoundingClientRect();
      const dx = was.left - now.left;
      const dy = was.top - now.top;
      if (dx || dy) {
        node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
          duration: 450,
          easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
        });
      }
    }
  }, [order, motion]);

  return (
    <Section
      id="mixing"
      title="Your courses take turns"
      intro="Review all your courses at once and Recall Lab alternates between them instead of finishing one before starting the next. Mixed practice feels harder, because each card makes you work out what kind of question it is before you answer. In Rohrer and Taylor’s 2007 study, students who practised mixed maths problems did worse during practice and much better on the later test."
    >
      <div className="instrument mix needs-js">
        <div className="lanes">
          {COURSES.map((course) => (
            <div className="lane" key={course.id}>
              <p className="lane-name">{course.name}</p>
              <ul className="chips" aria-label={`${course.name} cards`}>
                {ORDERS.cards
                  .filter((card) => card.course === course.id)
                  .map((card) => (
                    <Chip key={card.id} card={card} />
                  ))}
              </ul>
            </div>
          ))}
        </div>

        <fieldset className="switch">
          <legend>Order of today’s session</legend>
          {Object.entries(LABELS).map(([name, label]) => (
            <label key={name}>
              <input type="radio" name="order" value={name} checked={order === name} onChange={() => choose(name)} />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>

        <ol className="queue" ref={queueRef} aria-label="Today’s session in order">
          {ORDERS[order].map((card) => (
            <Chip key={card.id} card={card} />
          ))}
        </ol>
        <p className="queue-note" role="status">
          {mixingNote(order, ORDERS[order])}
        </p>
      </div>
    </Section>
  );
}
