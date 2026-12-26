<p align="center">
  <img src="docs/images/hero-library.gif" alt="A laptop showing Recall Lab on a long study table in a library commons at dusk, with people working in the background" width="100%">
</p>

# Recall Lab

[![Check](https://github.com/ayaqen/recall-Lab/actions/workflows/ci.yml/badge.svg)](https://github.com/ayaqen/recall-Lab/actions/workflows/ci.yml)
[![Publish review page](https://github.com/ayaqen/recall-Lab/actions/workflows/pages.yml/badge.svg)](https://github.com/ayaqen/recall-Lab/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f5d9e)](LICENSE)
[![Dependencies: none](https://img.shields.io/badge/dependencies-none-2f5d9e)](package.json)

**Write question-and-answer cards inside your course notes, review them in the browser, and let spaced repetition decide when each card comes back.**

[See it in action](https://ayaqen.github.io/recall-Lab/) · [Open the review page](https://ayaqen.github.io/recall-Lab/review/) · [Getting started](docs/getting-started.md) · [Writing good cards](docs/writing-good-cards.md) · [Troubleshooting](docs/troubleshooting.md)

Recall Lab is built on two of the best-supported findings in learning research: pulling an answer out of memory teaches more than rereading it, and spreading that practice over days beats cramming. Your notes stay plain Markdown in `courses/`. Your review history stays in your browser. Nothing needs an account, an API key or a package install.

## How it works

![An animated walkthrough in six steps: write cards in your notes, check them, answer from memory, grade yourself, cards come back after growing gaps, and courses take turns](docs/images/explainer.gif)

1. **Write.** In any Markdown file under `courses/`, a line starting with `Q:` and one starting with `A:` make a card.
2. **Check.** `npm run check` finds a missing answer or a repeated question and names the file and line.
3. **Recall.** The review page shows the question first. Answer it from memory, then reveal the answer.
4. **Grade.** Again, Hard, Good or Easy tells the scheduler how well you knew it.
5. **Space out.** Each success pushes the card further out: answer Good every time and it returns after 1, 6, 15, then 38 days. Again brings it back tomorrow and later in the same session.
6. **Mix.** Reviewing all courses together alternates their cards.

Watch it at full quality on [the walkthrough page](https://ayaqen.github.io/recall-Lab/explainer/), or try each step on [the Recall Lab page](https://ayaqen.github.io/recall-Lab/): answer a card, edit notes and watch the cards and the check update, and grade a card through a run of reviews to see its gaps grow.

## Start in two minutes

Use [Node.js](https://nodejs.org/en/download) 22.12 or newer.

```sh
git clone https://github.com/ayaqen/recall-Lab.git
cd recall-Lab
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). A starter course, *How learning works*, explains the research behind the lab in twelve cards. The [getting started guide](docs/getting-started.md) walks through your first session, your first course and studying on your phone.

![Reviewing cards in the real app: show the answer, grade how well you recalled it, and move to the next card](docs/images/demo-review.gif)

## From notes to cards

Copy `courses/_template` to a new folder such as `courses/intro-to-psychology`, rename the heading in its `README.md`, and write notes as usual. Wherever you want to be tested, add a line beginning with `Q:` and one beginning with `A:`.

![Markdown notes on the left and the review card Recall Lab makes from them on the right](docs/images/notes-to-card.png)

The nearest heading travels with the card, answers can include code blocks, and any Markdown file in the course folder counts. Run `npm run check` after editing: it points to any question without an answer, stray `A:` line or repeated question by file and line. [courses/README.md](courses/README.md) has the full format, and [Writing good cards](docs/writing-good-cards.md) shows how to word cards so they stick.

Worked examples for programming and statistics are in [courses/_examples](courses/_examples/README.md). Code in an answer keeps its formatting:

![A laptop in a computer lab showing a Recall Lab card whose answer is a Python loop](docs/images/lab-laptop.webp)

## Study on your phone

<img src="docs/images/phone-library.webp" alt="A hand holding a phone showing Recall Lab in dark mode, in a library aisle" width="300" align="right">

This copy's review page is published at [ayaqen.github.io/recall-Lab/review](https://ayaqen.github.io/recall-Lab/review/) and updates whenever new notes are pushed to `main`. The address without `review/` is a page that introduces Recall Lab and lets visitors try it.

In your own copy, turn on GitHub Pages once: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Your review page then lives at `https://<your-username>.github.io/<repository-name>/review/`. The path is case-sensitive, so match the repository name exactly.

The page follows your device's light or dark setting and fits a phone screen.

Each browser keeps its own progress. To move between your laptop and phone, use **Settings and backup → Download progress** on one and **Load progress from a file** on the other.

Review tabs in the same browser share progress. If two tabs grade the same displayed card, the first saved answer counts and the other tab refreshes its queue. Reload any tabs left open from an earlier version. On browsers without Web Locks, review in one tab at a time.

<br clear="right">

## See where you stand

When the day's cards are done, the page says when your next review is, and the **Courses** table shows each course's cards, how many you have studied, what is due and your recall rate over the last 30 days.

![A desktop monitor in a glass-walled lab showing Recall Lab's finished day with the courses table](docs/images/lab-monitor.webp)

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> or <kbd>Enter</kbd> | Show the answer |
| <kbd>1</kbd> | Again: you could not recall it |
| <kbd>2</kbd> | Hard: recalled slowly or partly |
| <kbd>3</kbd> | Good: recalled correctly |
| <kbd>4</kbd> | Easy: knew it instantly |

The strip along the top of the page has one segment per card in today's session and fills in with the colour of each grade, so you can see how the session is going at a glance.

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

## Your data

- Your notes are Markdown files in `courses/`, readable without Recall Lab.
- Your review history stays in the browser that recorded it. It is never committed or sent anywhere; download a copy from **Settings and backup**.
- Your `courses/` folder is public when this repository is public. Check your course's policy before posting notes or solutions, and leave out exam questions, graded work and classmates' names.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Serve the review page at 127.0.0.1:4173, reading `courses/` fresh on every reload |
| `npm run check` | List problems in your notes with file and line numbers |
| `npm run courses` | Show each course and its card count |
| `npm test` | Run the tests for the parser, scheduler, session builder, local server and documentation links |
| `npm run build` | Write the site to `_site/`, as the Pages workflow does: the introduction page at its root, the review page and deck in `_site/review/`. Builds the introduction page first when its packages are installed |
| `npm run preview` | Build `_site/` and serve it at 127.0.0.1:4175, to check the published site before you push |
| `npm run landing:install` | Install the introduction page's packages (React and Vite) once, so `npm run build` includes it |
| `npm run landing:dev` | Work on the introduction page with live reload at 127.0.0.1:5173 |

## Layout

| Path | Contents |
| --- | --- |
| `courses/` | Your notes, one folder per course, plus `_template` and `_examples` to copy from |
| `docs/` | Guides, the images in this README, and the walkthrough animation in `docs/explainer` |
| `src/` | Parser, scheduler, progress and session logic, shared by Node and the browser |
| `lib/` | Course loading and the local server (Node only) |
| `site/` | The review page |
| `landing/` | The page that introduces Recall Lab, published at the root of the site: a React app built with Vite and prerendered to HTML with Node. Its demos run the modules in `src/`. It is the only part with packages to install, and studying never needs them |
| `bin/recall.js` | The command line behind the npm scripts |
| `test/` | Tests and fixture courses |

## About the images

The scenes around the devices (the library, the lab, the hand holding the phone) were generated with [Higgsfield](https://higgsfield.ai). What appears on every screen is a real screenshot of Recall Lab placed onto the generated display, and the review demos are real recordings of the page. The six-step walkthrough is an HTML animation in [docs/explainer](docs/explainer/index.html), recorded frame by frame. The introduction page uses the colours of the [Azure Flow theme](https://21st.dev/@serafimcloud/themes/azure-flow) by Serafim, and is set in Atkinson Hyperlegible Next and Mono, served from the site itself under the [SIL Open Font License](landing/public/fonts/OFL.txt).

## License

[MIT](LICENSE)
