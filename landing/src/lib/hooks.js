import { useEffect, useRef, useState } from "react";
import { GRADE_KEYS } from "./demos.js";

/** True when the visitor has not asked for reduced motion. False on the server. */
export function useMotionAllowed() {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const update = () => setAllowed(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return allowed;
}

/** A keydown handler that grades with keys 1–4, as on the review page, while `active` is true. */
export function gradeKeyHandler(active, onGrade) {
  return (event) => {
    if (!active || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLTextAreaElement) return;
    const grade = GRADE_KEYS[event.key];
    if (grade) {
      event.preventDefault();
      onGrade(grade);
    }
  };
}

/**
 * Runs `effect` when `deps` change, but not on the first render. It compares with the previous
 * deps rather than counting renders, so StrictMode's extra mount in development does not fire it.
 */
export function useUpdateEffect(effect, deps) {
  const previous = useRef(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = deps;
    if (!before || before.every((value, index) => Object.is(value, deps[index]))) return undefined;
    return effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
