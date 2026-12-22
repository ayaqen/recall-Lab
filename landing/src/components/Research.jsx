import Section from "./Section.jsx";

const FINDINGS = [
  {
    practice: "Retrieval practice",
    found:
      "Students who took practice tests on a passage remembered more of it after two days and after a week than students who restudied it, though restudying won at five minutes. Once word pairs were learned, dropping them from further testing cut one-week recall sharply; dropping them from further study made no difference.",
    sources: [
      ["Roediger & Karpicke, 2006", "https://doi.org/10.1111/j.1467-9280.2006.01693.x"],
      ["Karpicke & Roediger, 2008", "https://doi.org/10.1126/science.1152408"],
    ],
    lab: "Every card asks before it shows. You answer in your head, then grade yourself honestly.",
  },
  {
    practice: "Spacing",
    found:
      "Across 317 experiments, spaced study beat massed study, and the best gap between sessions grew with how long the material had to be remembered.",
    sources: [["Cepeda et al., 2006", "https://doi.org/10.1037/0033-2909.132.3.354"]],
    lab: "Each successful recall pushes a card further out: one day, six days, then longer.",
  },
  {
    practice: "Choosing techniques",
    found:
      "A review of ten common study techniques rated practice testing and distributed practice as high utility, interleaving as moderate, and rereading and highlighting as low.",
    sources: [["Dunlosky et al., 2013", "https://doi.org/10.1177/1529100612453266"]],
    lab: "The lab is built around the two high-utility techniques.",
  },
  {
    practice: "Interleaving",
    found:
      "Students who practised mixed problem types did worse during practice but much better on the later test than students who practised in blocks.",
    sources: [["Rohrer & Taylor, 2007", "https://doi.org/10.1007/s11251-007-9015-8"]],
    lab: "When you review all courses, their cards alternate instead of running one course at a time.",
  },
];

export default function Research() {
  return (
    <Section
      id="research"
      title="Four findings behind the design"
      intro="Recall Lab is built on two of the best-supported results in learning research, retrieval practice and spacing, and on two that shape how a session is put together."
    >
      <div className="table-panel">
        <table className="findings">
          <thead>
            <tr>
              <th scope="col">Practice</th>
              <th scope="col">What the research found</th>
              <th scope="col">What Recall Lab does</th>
            </tr>
          </thead>
          <tbody>
            {FINDINGS.map(({ practice, found, sources, lab }) => (
              <tr key={practice}>
                <th scope="row">{practice}</th>
                <td>
                  {found}{" "}
                  <cite>
                    {sources.map(([label, href], index) => (
                      <span key={href}>
                        {index > 0 && "; "}
                        <a href={href}>{label}</a>
                      </span>
                    ))}
                  </cite>
                </td>
                <td>{lab}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="aside">
        Cards are scheduled with SuperMemo’s SM-2 algorithm (
        <a href="https://super-memory.org/english/ol/sm2.htm">Woźniak, 1990</a>). Again, Hard, Good and Easy map onto
        its 0–5 answer scale, and at most ten new cards are introduced a day unless you change it.
      </p>
    </Section>
  );
}
