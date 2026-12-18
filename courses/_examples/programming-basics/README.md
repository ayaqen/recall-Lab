# Programming basics

Python fundamentals, written as cards.

## Lists

A list holds items in order. Most operations either read from it or build a new list from it.

Q: What does `len(xs)` return for a list `xs`?
A: The number of items in the list.

Q: How do you print each item of a list `xs` in Python?
A: Loop over it:
```python
for x in xs:
    print(x)
```

Q: What does the list comprehension `[x * 2 for x in xs]` produce?
A: A new list with every item of `xs` doubled. `xs` itself is unchanged.

## Comparison

Q: In Python, what is the difference between `==` and `is`?
A: `==` asks whether two values are equal; `is` asks whether two names refer to the very same object.

## Errors

Q: Which statement lets Python code recover from an exception raised in a block?
A: `try` … `except`:
```python
try:
    value = int(text)
except ValueError:
    value = 0
```
