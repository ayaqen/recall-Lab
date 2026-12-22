# Getting started

This guide takes you from nothing to your first review session, then to your own course and a review page on your phone. It takes about fifteen minutes.

![A laptop showing Recall Lab on a study table in a library commons at dusk](images/hero-library.webp)

Here is the whole process in thirty seconds:

![An animated walkthrough of the six steps: write, check, recall, grade, space out and mix](images/explainer.gif)

## 1. Install Node.js

Recall Lab needs [Node.js](https://nodejs.org/en/download) 22.12 or newer and nothing else. Check what you have:

```sh
node --version
```

If the number is lower than `v22.12.0`, or the command is not found, install the current LTS version from the Node.js site and open a new terminal.

## 2. Get your own copy

Fork [ayaqen/recall-Lab](https://github.com/ayaqen/recall-Lab) on GitHub so your notes live in a repository you own, then clone your fork:

```sh
git clone https://github.com/<your-username>/recall-Lab.git
cd recall-Lab
```

## 3. Review the starter course

```sh
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). You will see the first card of *How learning works*, a twelve-card course about the research behind the lab.

![The review page showing the session strip, a question with its answer, and four grade buttons below](images/screenshot-review.png)

1. Read the question and answer it in your head. Saying it out loud or jotting it down is even better.
2. Press <kbd>Space</kbd> or **Show answer**.
3. Grade yourself honestly with <kbd>1</kbd> to <kbd>4</kbd>:

| Key | Button | Choose it when |
| --- | --- | --- |
| <kbd>1</kbd> | Again | You could not recall it, or recalled it wrongly |
| <kbd>2</kbd> | Hard | You got there, but slowly or partly |
| <kbd>3</kbd> | Good | You recalled it correctly |
| <kbd>4</kbd> | Easy | You knew it instantly |

The line above the card tells you when that card comes back, and the strip at the top fills in with one segment per card, coloured by the grade you gave it: red for Again, amber for Hard, blue for Good and green for Easy. Cards you mark Again return a few cards later in the same session.

![The review loop: show the answer, grade it, and move to the next card](images/demo-review.gif)

When nothing is left for today, the page tells you when your next review is, and the **Courses** table shows how far you have got in each course.

![The finished state with the courses table and settings opened](images/screenshot-done.png)

## 4. Start your own course

Copy the template and give the folder a short lowercase name with hyphens. In a terminal on macOS or Linux:

```sh
cp -r courses/_template courses/intro-to-psychology
```

On Windows, or if you prefer, copy and rename the folder in your file manager.

Open `courses/intro-to-psychology/README.md`, change the `# Course title` heading to your course's name, and start writing notes. Add a card wherever you want to be tested:

```markdown
## Classical conditioning

Q: What is a conditioned stimulus?
A: A once-neutral stimulus that comes to trigger a response after being paired with an unconditioned stimulus.
```

![Markdown notes on the left and the review card Recall Lab makes from them on the right](images/notes-to-card.png)

Save the file and reload the page: the new card is there. Any Markdown file inside the course folder counts, so you can keep one file per week or per chapter. When you are done editing, run:

```sh
npm run check
```

It lists anything it could not turn into a card, with the file and line number, and tells you how to fix it. For worked examples in other subjects, copy a folder from `courses/_examples`, such as `courses/_examples/programming-basics`, up into `courses/`. See [Writing good cards](writing-good-cards.md) for how to word cards so they stick.

When you have your own courses, you can delete `courses/learning-science`, or keep it.

## 5. Study on your phone

Push your changes to GitHub. GitHub keeps workflows switched off in a new fork, so open your fork's **Actions** tab and enable them first. Then turn on GitHub Pages once: **Settings → Pages → Build and deployment → Source: GitHub Actions**. The **Publish review page** workflow then builds the site on every push to `main`. Your review page lives at `https://<your-username>.github.io/recall-Lab/review/`, with a page introducing Recall Lab at `https://<your-username>.github.io/recall-Lab/`. The path is case-sensitive. If you build the site yourself without running `npm run landing:install` first, the introduction page is left out and the front address opens the review page instead.

<p align="center"><img src="images/demo-phone.gif" alt="Reviewing two cards on a phone in dark mode" width="300"></p>

Add the page to your home screen so it is one tap away. It follows your phone's light or dark setting.

## 6. Keep your progress safe

Progress is saved in the browser you review in, not in the repository. Each browser and device keeps its own. To move it or back it up:

1. Open **Settings and backup** at the bottom of the page.
2. Choose **Download progress** to save a `.json` file.
3. On the other device, choose **Load progress from a file**.

Clearing your browser's site data, or reviewing in a private window, starts from zero, so download a copy now and then.

## A daily routine that works

- Review every day, even briefly. Spacing only works if the reviews happen.
- Clear your due cards before adding new ones. Ten new cards a day is the default; lower it in **Settings and backup** if reviews pile up.
- Write cards the same day as the lecture, while you still understand the material.
- Review **All courses** together. Mixing subjects is a form of interleaving, which the research in the README supports.

Something not working? See [Troubleshooting](troubleshooting.md).
