# A greeting by name: an empty-field check

The user can press the button without typing anything, or type only spaces. A good program **checks** this and tells what to do. Along the way we learn to build text from pieces with f-strings.

## What we will build

A window with a field for a name and a “Привітатися” (Greet) button. If a name is typed, a green label “Привіт, Олена!” appears under the button. If the field is empty, the label is red: “Введіть ім'я!” (Enter a name!).

![A greeting with the name](assets/shot1.png)

**The task:**

- read the name from the field and remove extra spaces at the edges;
- if there is a name, greet by name in green;
- if the field is empty (or has only spaces), show a red reminder.

## The idea: a decision in the program and f-strings

A program can **choose**: do one thing or another depending on a condition. For this there are `if` and `else`. A condition is a question with the answer “yes” or “no”. Three new tools help us to build this question.

**1. `strip()`.** A string method that removes spaces at the start and at the end: `"  Оля "` becomes `"Оля"`, and `"   "` becomes an empty string `""`. Without `strip()` the user could “fool” the check by typing one space.

**2. A string as a condition.** In Python an empty string `""` counts as “false” (`False`) and any non-empty one as “true” (`True`). So it is enough to write `if name:` — it reads as “if the name is not empty”. No comparing with `""` is needed.

**3. An f-string.** To insert a variable into text, put the letter `f` before the quote and take the variable in curly braces: `f"Hello, {name}!"`. Python puts the value of the variable in place of `{name}`. If `name = "Оля"`, we get “Hello, Оля!”. This is more convenient than gluing pieces with pluses.

```python
name = entry.get().strip()
if name:
    lbl.config(text=f"Hello, {name}!", fg="green")
```

Note that `config` here changes two properties at once, the text and the colour. The colour of the message tells a person what it is: success (green) or an error (red).

## Program

```python
import tkinter as tk
def greet():
    name = entry.get().strip()
    if name:
        lbl.config(text=f"Привіт, {name}!", fg="green")
    else:
        lbl.config(text="Введіть ім'я!", fg="red")
root = tk.Tk()
root.title("Вітання")
root.geometry("350x200")
entry = tk.Entry(root, font=("Arial", 12))
entry.pack(pady=15)
tk.Button(root, text="Привітатися", command=greet).pack(pady=5)
lbl = tk.Label(root, text="", font=("Arial", 14))
lbl.pack(pady=15)
root.mainloop()
```

If the field is empty, the program asks for a name:

![An empty field — a red hint](assets/shot2.png)

## Code walkthrough

- `name = entry.get().strip()` — read the field and at once remove extra spaces. The two methods in the chain run from left to right.
- `if name:` — the branch for a non-empty name; `else:` — for an empty one.
- `f"Привіт, {name}!"` — text with the name inserted.
- `fg="green"` / `fg="red"` — the message colour shows success or an error. We set the colour on every update, so that after a red error the greeting is green again.
- `lbl = tk.Label(root, text="", ...)` — the label is empty at first; the function fills it.
- `entry = tk.Entry(root, font=("Arial", 12))` — the font is changed in the same way as in `Label`.

## Why this way

- **We check the input.** The user is a human, and mistakes are natural. A program that behaves predictably does not confuse people.
- **`strip()` before the check.** Then a field of only spaces also counts as empty.
- **The colour together with the text.** If we did not reset the colour, the greeting would stay red after an error.
- **One function, two branches.** All decisions meet in one place, and the code is easy to read.

## Common mistakes

- **Forgot the colon after `if name` or `else`.** Python reports `SyntaxError: expected ':'`.
- **No indent under `if`.** You get `IndentationError: expected an indented block`: lines inside a condition are shifted to the right.
- **Forgot `f` before the quote.** The label literally shows “Привіт, {name}!” instead of the name.
- **`if name == "":` with spaces.** A field of three spaces is not considered empty if you forgot `strip()`: you see “Привіт,    !”.
- **`if name = "":` with one `=`.** You get a `SyntaxError`: one `=` is assignment, and comparison is written with `==`.

## Experiments

- Remove `.strip()` and type several spaces. What does the label show?
- Change the success colour to `"blue"` and the error colour to `"orange"`.
- Add a second phrase to the f-string: `f"Привіт, {name}! Гарного дня!"`.
- Replace `if name:` with `if not name:` and swap the `if` and `else` branches. Did the program's behaviour change?

## Tasks

- **Task 1. Clearing.** Add a “Очистити” (Clear) button that removes all text from the field and makes the label empty. Hint: `entry.delete(0, tk.END)` — from the first character to the end.
- **Task 2. A stranger.** If the field is empty, let the program greet “Привіт, незнайомцю!” in orange (`"orange"`) instead of showing an error.
- **Task 3. A name that is too short.** Add one more check: if the name has only one character, show “Ім’я надто коротке” in orange. Hint: `elif len(name) < 2:` — “else, if” — goes between `if` and `else`.
- **Task 4. The Enter key.** Make the greeting appear on the Enter key in the field too. Hint: `entry.bind("<Return>", lambda event: greet())`.
- **Task 5 (harder). First name and surname.** Add a second field for the surname. If the first field is empty, show “Введіть ім'я!”; if the second is empty, show “Введіть прізвище!” (both red); if both are filled, show “Привіт, Ім’я Прізвище!” in green. Add a “Очистити” button that clears both fields. Hint: a chain of `if` / `elif` / `else`.

## Summary

Before using typed text it is useful to check it: `strip()` removes extra spaces, `if name:` checks that the string is not empty, and an f-string inserts a variable into text. The colour of the message tells whether all is well.
