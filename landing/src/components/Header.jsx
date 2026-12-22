import Mark from "./Mark.jsx";

const SECTIONS = [
  ["#notes", "Notes to cards"],
  ["#spacing", "Spacing"],
  ["#mixing", "Mixing"],
  ["#research", "Research"],
  ["#start", "Get started"],
];

export default function Header() {
  return (
    <header className="bar">
      <a className="wordmark" href="./">
        <Mark />
        Recall Lab
      </a>
      <nav className="bar-nav" aria-label="Sections">
        {SECTIONS.map(([href, label]) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
      </nav>
      <a className="button primary small" href="review/">
        Open the review page
      </a>
    </header>
  );
}
