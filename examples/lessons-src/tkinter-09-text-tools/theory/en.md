# Working with text: the length of a string

Strings in Python have many useful “abilities”. In this lesson we learn to count the characters in the text typed by the user and meet string methods that we will need in later projects.

## What we will build

A window “Лічильник символів” (Character counter): an input field, a “Порахувати” (Count) button and a label “Кількість символів: 0”. After a click the label shows how many characters are in the field.

![The character counter](assets/shot1.png)

**The task:**

- read the text from the input field;
- count the characters (spaces are characters too);
- show the result in the label without creating new elements.

## The idea: a string is a sequence of characters

A string consists of characters standing one after another. The function `len(text)` (“length”) returns how many of them there are. Spaces and punctuation are counted too:

```python
len("Привіт")       # 6
len("до побачення") # 12 (a space is a character too)
```

Strings also have **methods** — “abilities” called through a dot. A method does **not change** the string; it returns a **new** one:

```python
"abc".upper()      # "ABC"
"ABC".lower()      # "abc"
"a b c".split()    # ["a", "b", "c"] — a list of words
```

An `Entry` always gives its text through `get()`, so all of this can be applied right to `entry.get()`. For a password field `Entry` has the parameter `show="*"`: the screen shows stars, but `get()` still returns the real text.

## Program

```python
import tkinter as tk

def count_chars():
    length = len(entry.get())
    lbl.config(text=f"Кількість символів: {length}")

root = tk.Tk()
root.title("Лічильник символів")
root.geometry("350x200")

entry = tk.Entry(root, font=("Arial", 12), width=30)
entry.pack(pady=15)
tk.Button(root, text="Порахувати", command=count_chars).pack(pady=5)
lbl = tk.Label(root, text="Кількість символів: 0", font=("Arial", 12))
lbl.pack(pady=15)

root.mainloop()
```

## Code walkthrough

- `def count_chars():` — the button handler; it runs on every click.
- `entry.get()` — takes the current text from the field.
- `len(...)` — counts the characters of this text; we put the result in the variable `length`.
- `f"Кількість символів: {length}"` — an **f-string**: everything in curly braces is replaced with the value of the variable.
- `lbl.config(text=...)` — updates the label (as in lesson 4).
- `width=30` in `Entry` — the width of the field in characters; `font=(...)` — the font, like in `Label`.
- `entry` and `lbl` are in variables so that the function can “reach” them.

## Why this way

- **The result goes into the same label.** We change an existing `Label` instead of creating a new one on every click, or the window would fill with labels.
- **We count at the moment of the click.** The text in the field keeps changing, so we read it exactly when we need it.
- **An f-string instead of gluing.** `f"…{length}"` is simpler than `"…" + str(length)` and easy to extend.

## Common mistakes

- **`len(entry)` instead of `len(entry.get())`.** You get a `TypeError`: the field is not a string. Take the text with `get()` first.
- **Forgot the parentheses: `entry.get`.** The function is not called, and the program gets a “reference to a method” instead of text.
- **Gluing text and a number: `"Кількість: " + length`.** You get a `TypeError`: the number must first become a string (`str(length)`) or you use an f-string.
- **The label does not change.** Most often `lbl` was created without `pack`, or `config` has some other parameter instead of `text=`.

## Experiments

- Type “Привіт, світе!” and count by hand. Does it match the result?
- Type several spaces in a row. Are they counted?
- Replace `len(entry.get())` with `len(entry.get().strip())`. The `strip()` method removes spaces at the edges — what changed?
- Change the `Entry` parameter `width=30` to `10` and to `50`.

## Tasks

- **Task 1. Words.** Add a second label “Слів: N” and count the words: `len(entry.get().split())`.
- **Task 2. Capital letters.** Add a button “ВЕЛИКІ” that replaces the text in the field with the same text in capitals. Hint: `text = entry.get()`, then `entry.delete(0, tk.END)` and `entry.insert(0, text.upper())`.
- **Task 3. Password.** Make a password field with `show="*"` and a button “Увійти”. If `1234` is typed, the label becomes green with the text “Доступ дозволено”, otherwise red with the text “Помилка”. Hint: the condition `if entry.get() == "1234":` and `lbl.config(text=..., fg=...)`.
- **Task 4. Two buttons — one function.** Add buttons “ВЕЛИКІ” and “малі” that convert the text to the matching case with **one** function `change_case(mode)` and `lambda` (see lesson 5).
- **Task 5 (harder). Length limit.** Make a label “Залишилося символів: N” for a limit of 20 characters. If more than 20 are typed, the label turns red and shows “Забагато на N”. Hint: `left = 20 - len(entry.get())`; the condition `if left < 0:`; set the colour with `fg`.

## Summary

`len()` counts characters, the methods `upper()`, `lower()`, `split()` return new values, and `Entry.get()` gives a string to which all of this can be applied. We show the result in a label with `config`.
