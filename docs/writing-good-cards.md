# Writing good cards

A card is only as useful as its question. Good cards are quick to answer, hard to misremember and worth remembering. These guidelines come from the research behind Recall Lab and from Piotr Woźniak's [Twenty rules of formulating knowledge](https://www.supermemo.com/en/blog/twenty-rules-of-formulating-knowledge), written by the author of the SM-2 scheduler this lab uses.

## Understand first, then make cards

Woźniak's first two rules are *do not learn if you do not understand* and *learn before you memorize*. Read the chapter, follow the lecture, work the problem. Make cards from what you already understand, so that review keeps it rather than replaces understanding.

## One idea per card

Woźniak calls this the *minimum information principle*. A card that asks for one fact is answered the same way every time, so the scheduler learns how well you know that fact.

Too much on one card:

```markdown
Q: Describe glycolysis.
A: It happens in the cytoplasm, needs no oxygen, splits one glucose into two pyruvate, and makes a net two ATP and two NADH.
```

Split into cards you can grade honestly:

```markdown
Q: Where in the cell does glycolysis happen?
A: In the cytoplasm.

Q: Does glycolysis need oxygen?
A: No. It runs the same with or without oxygen.

Q: What does glycolysis turn one glucose molecule into?
A: Two pyruvate molecules.

Q: What is the net energy yield of glycolysis per glucose?
A: Two ATP and two NADH.
```

## Avoid lists you must recite

Questions like "Name all seven…" are hard to grade: did you get it if you named six? Woźniak's rule is *avoid sets*. Turn a list into several cards that each ask about one member, or one property that tells members apart. If the order matters, ask about neighbours: "What comes after the S phase?"

## Ask for the answer, not for recognition

Recall Lab never shows options, so write questions you have to produce an answer to. Avoid yes-or-no questions unless the "why" is in the answer, as in the oxygen card above.

## Use your own words and examples

Copying a textbook sentence makes a card you can recognise but may not be able to say. Rewrite it the way you would explain it to a classmate, and where it helps, add an example from your own life; Woźniak lists *personalize and provide examples* among his rules.

## Keep context in headings

The nearest heading above a card is shown with it during review, so a card under `## Cell respiration` doesn't need to repeat "in cell respiration" in every question. Short questions are easier to read on a phone.

## Code, formulas and definitions

Answers can hold fenced code blocks, which keep their formatting, so programming courses work well:

````markdown
Q: How do you print each item of a list `xs` in Python?
A: Loop over it:
```python
for x in xs:
    print(x)
```
````

![A laptop in a computer lab showing a card whose answer is a Python loop](images/lab-laptop.webp)

More examples are in [courses/_examples](../courses/_examples/README.md).

For definitions, put the term in the question and the meaning in the answer, then add a second card the other way round if you need to recall the term from its meaning.

## When a card keeps failing

If you press Again on the same card day after day, the card is usually the problem. Reword the question, split it, or add a clue to the heading. Changing a question's words makes it a new card with fresh progress, which is fine: that's what you want after a rewrite.

## Keep your notes shareable

Your `courses/` folder is public when the repository is public. Leave out exam questions, graded work, solutions you were asked not to share and classmates' names, and check your course's policy before publishing notes.
