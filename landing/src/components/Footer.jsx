export default function Footer() {
  return (
    <footer className="foot">
      <div className="frame foot-inner">
        <p>
          Recall Lab is MIT licensed. Your notes stay plain Markdown, and your review history stays in the browser that
          recorded it. Colours from the{" "}
          <a href="https://21st.dev/@serafimcloud/themes/azure-flow">Azure Flow theme by Serafim</a>.
        </p>
        <p className="foot-links">
          <a href="review/">Review page</a>
          <a href="https://github.com/ayaqen/recall-Lab">GitHub</a>
          <a href="https://github.com/ayaqen/recall-Lab/blob/main/LICENSE">License</a>
          <a href="fonts/OFL.txt">Font license</a>
        </p>
      </div>
    </footer>
  );
}
