# Recall Lab

**Write question-and-answer cards inside your course notes, review them in the browser, and let spaced repetition decide when each card comes back.**

Recall Lab is built on two of the best-supported findings in learning research: pulling an answer out of memory teaches more than rereading it, and spreading that practice over days beats cramming. Your notes stay plain Markdown in `courses/`. Your review history stays in your browser. Nothing needs an account, an API key or a package install.

## Start

Use Node.js 22.12 or newer.

```sh
git clone https://github.com/ayaqen/recall-Lab.git
cd recall-Lab
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). A starter course, *How learning works*, explains the research behind the lab in twelve cards. Press <kbd>Space</kbd> to see the answer, then <kbd>1</kbd> to <kbd>4</kbd> for how well you recalled it.

## Add a course

Copy `courses/_template` to a new folder such as `courses/intro-to-psychology`, rename the heading in its `README.md`, and write notes as usual. Wherever you want to be tested, add a card:

```markdown
## Classical conditioning

Q: What is a conditioned stimulus?
A: A once-neutral stimulus that comes to trigger a response after being paired with an unconditioned stimulus.
```

The nearest heading travels with the card, answers can include code blocks, and any Markdown file in the course folder counts. [courses/README.md](courses/README.md) has the full format. Run `npm run check` after editing; it points to any question without an answer, stray `A:` line or repeated question by file and line.

## Review on your phone

This copy is published at [ayaqen.github.io/recall-Lab](https://ayaqen.github.io/recall-Lab/) and updates whenever new notes are pushed to `main`.

In your own copy, turn on GitHub Pages once: **Settings → Pages → Build and deployment → Source: GitHub Actions**. The page then lives at `https://<your-username>.github.io/<repository-name>/`. The path is case-sensitive, so match the repository name exactly.

Each browser keeps its own progress. To move between your laptop and phone, use **Settings and backup → Download progress** on one and **Load progress from a file** on the other.

## Why it works this way

| Practice | What the research found | How the lab uses it |
| --- | --- | --- |
| Retrieval practice | Students who took practice tests on a passage remembered more of it after two days and a week than students who restudied it, although restudying won at five minutes ([Roediger & Karpicke, 2006](https://doi.org/10.1111/j.1467-9280.2006.01693.x)). Once word pairs were learned, dropping them from further testing cut one-week recall sharply; dropping them from further study made no difference ([Karpicke & Roediger, 2008](https://doi.org/10.1126/science.1152408)). | Every card asks before it shows. You answer in your head, then grade yourself honestly. |
| Spacing | Across 317 experiments, spaced study beat massed study, and the best gap between sessions grew with how long the material had to be remembered ([Cepeda et al., 2006](https://doi.org/10.1037/0033-2909.132.3.354)). | Each successful recall pushes a card further out: one day, six days, then longer. |
| Choosing techniques | A review of ten common study techniques rated practice testing and distributed practice as high utility, interleaving as moderate, and rereading and highlighting as low ([Dunlosky et al., 2013](https://doi.org/10.1177/1529100612453266)). | The lab is built around the two high-utility techniques. |
| Interleaving | Students who practised mixed problem types did worse during practice but much better on the later test than students who practised in blocks ([Rohrer & Taylor, 2007](https://doi.org/10.1007/s11251-007-9015-8)). | When you review all courses, cards alternate between courses instead of running one course at a time. |

### Scheduling

Cards are scheduled with SuperMemo's SM-2 algorithm ([Woźniak, 1990](https://super-memory.org/english/ol/sm2.htm)). The four buttons map onto SM-2's 0–5 answer scale:

| Button | SM-2 grade | Effect |
| --- | --- | --- |
| Again | 1 | Repetitions reset to zero, the card is due tomorrow, and it also returns a few cards later in the current session |
| Hard | 3 | Counts as recalled; ease drops by 0.14 |
| Good | 4 | Counts as recalled; ease stays the same |
| Easy | 5 | Counts as recalled; ease rises by 0.10 |

After a recall, the interval is 1 day the first time, 6 days the second, and the previous interval times the card's ease after that. Ease starts at 2.5 and never falls below 1.3. Two choices go beyond plain SM-2: only Again brings a card back in the same session, and at most ten new cards are introduced per day (change it in Settings). The scheduler lives in [src/schedule.js](src/schedule.js) and its tests in [test/schedule.test.js](test/schedule.test.js).

A card's progress is tied to the words of its question. Fixing capitals or spacing keeps it; rewording the question starts a fresh card.

## Before you publish notes

Your `courses/` folder is public when this repository is public. Check your course's policy before posting notes or solutions, and leave out exam questions, graded work and classmates' names. Your review history is never committed; it stays in the browser that made it.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Serve the review page at 127.0.0.1:4173, reading `courses/` fresh on every reload |
| `npm run check` | List problems in your notes with file and line numbers |
| `npm run courses` | Show each course and its card count |
| `npm test` | Run the unit tests for the parser, scheduler, session builder and local server |
| `npm run build` | Write the page and deck to `_site/`, as the Pages workflow does |

## Layout

| Path | Contents |
| --- | --- |
| `courses/` | Your notes, one folder per course |
| `src/` | Parser, scheduler, progress and session logic, shared by Node and the browser |
| `lib/` | Course loading and the local server (Node only) |
| `site/` | The review page |
| `bin/recall.js` | The command line behind the npm scripts |
| `test/` | Tests and fixture courses |

## License

[MIT](LICENSE)
