# Troubleshooting and questions

## The page says "The cards could not be loaded"

The review page needs the local server or GitHub Pages to read your notes. Opening `site/index.html` straight from your file manager does not work. In the repository folder, run `npm start` and open [127.0.0.1:4173](http://127.0.0.1:4173).

## `npm start` says the port is busy

Another program, or another copy of Recall Lab, is using port 4173. Stop the other copy, or pick another port:

```sh
npm start -- 4174
```

## `npm run check` reports a problem

Every message names a file and line. What each one means:

| Message | What to do |
| --- | --- |
| This question has no answer | Add a line beginning with `A:` directly under the question, with no blank line between them |
| This answer has no question above it | The `A:` line is separated from its `Q:` line by a blank line or heading; join them |
| This card already has an answer | Two `A:` lines follow one question; leave a blank line and add a `Q:` for the second |
| This question has an empty answer | Write something after `A:` |
| This question repeats one at … | Two cards in the same course ask the same thing; reword or delete one |
| A code block in this card is never closed | Add the closing ```` ``` ```` line |
| Course folder names use lowercase letters, digits and hyphens | Rename the folder, for example `Intro_Psych` to `intro-psych` |

While problems remain, the local page still works and leaves out the cards it could not read. The GitHub Pages build stops until they are fixed, so a broken card never reaches your phone.

## My progress disappeared

Progress lives in the browser that recorded it. It is missing when you:

- open the page in a different browser, device or private window;
- open it at a different address: `127.0.0.1:4173`, `localhost:4173` and your GitHub Pages address each keep their own progress;
- cleared the browser's site data.

If you downloaded a backup, use **Settings and backup → Load progress from a file**. Download a fresh copy now and then.

## I edited a question and its progress reset

A card's progress is tied to the words of its question. Changing capitals or spacing keeps it; rewording makes a new card. Answers can be edited freely.

## My GitHub Pages address shows 404

- Check that Pages is on: **Settings → Pages → Source: GitHub Actions**.
- In a fork, open the **Actions** tab and enable workflows.
- Open the **Actions** tab and make sure the latest **Publish review page** run passed. If `npm run check` fails, the publish stops.
- The address is case-sensitive: `github.io/recall-Lab/` and `github.io/recall-lab/` are different.
- The review page is in the `review/` folder of the site, at `github.io/recall-Lab/review/`. The address without `review/` opens the page that introduces Recall Lab.

## A card shows up on the wrong day

Due dates follow the calendar of the device you review on. Reviews done just after midnight count for the new day.

## Questions

**Does Recall Lab send my notes or progress anywhere?**
No. The local server only listens on your own computer, the page makes no network requests except to load its own files and your deck, and progress stays in the browser.

**Can I use it offline?**
On your computer, yes: `npm start` needs no internet connection. The GitHub Pages version needs a connection to load.

**How many new cards should I add a day?**
Start with the default of ten. Each new card brings reviews over the following weeks, so if your daily reviews take too long, lower **New cards per day** in **Settings and backup** for a while.

**Can I import my Anki decks?**
Not at the moment. Cards are written in Markdown notes; see [Writing good cards](writing-good-cards.md).

**Why SM-2 and not a newer scheduler?**
SM-2 is short, published, and easy to check by reading [src/schedule.js](../src/schedule.js) and its tests. The README explains exactly how it schedules each answer.
