import { useEffect, useRef, useState } from "react";

const COMMANDS = "git clone https://github.com/ayaqen/recall-Lab.git\ncd recall-Lab\nnpm start";
const REPO = "https://github.com/ayaqen/recall-Lab/blob/main";

function CopyButton({ text, target }) {
  const [state, setState] = useState("idle");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(target.current);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      setState("selected");
    }
    timer.current = setTimeout(() => setState("idle"), 2500);
  };

  const label = { idle: "Copy commands", copied: "Copied", selected: "Selected: copy with your keyboard" }[state];
  const said = { idle: "", copied: "Commands copied", selected: "The commands are selected. Copy them with your keyboard." }[state];
  return (
    <>
      <button type="button" className="copy needs-js" onClick={copy}>
        {label}
      </button>
      <span className="visually-hidden" role="status">
        {said}
      </span>
    </>
  );
}

export default function GetStarted() {
  const commandsRef = useRef(null);
  return (
    <section className="start" id="start" aria-labelledby="start-title">
      <div className="frame">
        <div className="lede">
          <h2 id="start-title">Run it on your own notes</h2>
          <p>Everything runs on your computer with Node.js. There is nothing else to install and no account to make.</p>
        </div>

        <ol className="steps">
          <li>
            <h3>Install Node.js 22.12 or newer</h3>
            <p>
              Get it from <a href="https://nodejs.org/en/download">nodejs.org</a> if you don’t have it yet.
            </p>
          </li>
          <li>
            <h3>Copy the repository and start the lab</h3>
            <div className="terminal">
              <pre ref={commandsRef}>
                <code>{COMMANDS}</code>
              </pre>
              <CopyButton text={COMMANDS} target={commandsRef} />
            </div>
          </li>
          <li>
            <h3>Open 127.0.0.1:4173</h3>
            <p>A starter course, How learning works, explains the research behind the lab in twelve cards.</p>
          </li>
          <li>
            <h3>Write your first course</h3>
            <p>
              Copy <code>courses/_template</code> to a folder such as <code>courses/intro-to-psychology</code>, add{" "}
              <code>Q:</code> and <code>A:</code> lines to your notes, and run <code>npm run check</code>.
            </p>
          </li>
        </ol>

        <nav className="guides" aria-label="Guides">
          <a href={`${REPO}/docs/getting-started.md`}>Getting started guide</a>
          <a href={`${REPO}/docs/writing-good-cards.md`}>Writing good cards</a>
          <a href={`${REPO}/docs/troubleshooting.md`}>Troubleshooting</a>
          <a href="explainer/">The six-step walkthrough</a>
        </nav>
      </div>
    </section>
  );
}
