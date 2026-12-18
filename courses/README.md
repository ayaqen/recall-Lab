# Courses

Each folder here is one course. Its `README.md` names the course with a level-one heading, and every Markdown file in the folder can hold notes and cards.

To start a course, copy `_template` to a new folder named in lowercase with hyphens, such as `intro-to-psychology`. Folders whose names start with `_` are left out of the deck.

## Writing cards

Write notes the way you normally would. A card is a line beginning with `Q:` followed by a line beginning with `A:`. Leave a blank line after the answer.

```markdown
## Cell respiration

Glycolysis happens in the cytoplasm and does not need oxygen.

Q: Where in the cell does glycolysis happen?
A: In the cytoplasm.

Q: What does glycolysis produce from one glucose molecule?
A: Two pyruvate, a net gain of two ATP and two NADH.
```

- The nearest heading above a card is shown with it during review, so cards keep their context.
- Questions and answers can run over several lines. A blank line or a new heading ends the card.
- An answer can include a fenced code block; blank lines inside the block stay part of the answer.
- `Q:` and `A:` lines inside code blocks that are not part of a card are ignored, so you can quote the format in your notes.

Run `npm run check` after editing. It lists any question without an answer, any stray `A:` line and any question that appears twice, with the file and line number.

## Keeping progress when you edit

A card's progress is tied to the words of its question. Fixing capital letters or spacing keeps the progress; changing the words makes it a new card that starts over. Edit answers as much as you like.

## What to keep out

This folder is public when the repository is public. Leave out classmates' names, exam questions, graded solutions and anything your course policy says not to share.
