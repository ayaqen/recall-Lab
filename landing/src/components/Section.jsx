/** A page section: a heading and a short introduction, then whatever the section shows. */
export default function Section({ id, title, intro, children, className = "" }) {
  return (
    <section className={`block frame ${className}`.trim()} id={id} aria-labelledby={`${id}-title`}>
      <div className="lede">
        <h2 id={`${id}-title`}>{title}</h2>
        <p>{intro}</p>
      </div>
      {children}
    </section>
  );
}
