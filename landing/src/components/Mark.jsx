/** The Recall Lab mark: a card with two lines of text and a dot. */
export default function Mark() {
  return (
    <svg className="mark" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <rect x="2.5" y="4.5" width="19" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6.5 10h7M6.5 14h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="17.5" cy="9.8" r="1.6" fill="var(--primary)" />
    </svg>
  );
}
