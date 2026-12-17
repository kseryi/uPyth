# The Entry field

Until now the user could only press buttons. An **Entry** is a line where they type text. Now the program can “listen” to a person: read what was typed with `get()` and do something with it.

## What we will build

A window with a label “Type something”, an input field and a “Print” button. The user types a word, presses the button, and the program prints this word to the console.

![A window with an entry and a Print button](assets/shot1.png)

**The task:**

- create an input field and keep it in a variable;
- read the field content **at the moment the button is pressed**;
- print the text that was read to the console.

## The idea: an input field and the get() method

An **Entry** is a one-line field where text can be typed and edited. It is created like other widgets: `tk.Entry(root)`. For the program to find out later what is written there, we keep the field **in a variable**: it is like the number of a locker, by which we later take our things.

The `get()` method returns what is written in the field **right now**:

```python
entry1 = tk.Entry(root)
text = entry1.get()
```

The result of `get()` is always a **string** (`str`), even if the user typed digits: “25” is a text of two characters, not a number. For now this does not bother us, and in the lesson about conditions we will learn to turn it into a number.

When should we read the field? The user types gradually, so at the moment the window is created the field is empty. We must read it **inside the button handler**: then `get()` runs after the person has typed something and pressed the button.

## Program

```python
import tkinter as tk
def show_text():
    text = entry1.get()
    print("You typed:", text)
root = tk.Tk()
root.title("Entry")
root.geometry("300x200")
label1 = tk.Label(root, text="Type something")
label1.pack(pady=10)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
btn = tk.Button(root, text="Print", command=show_text)
btn.pack(pady=10)
root.mainloop()
```

If you type the word Python and press the button, the console shows the answer:

![Console showing the typed text](assets/console1_en.svg)

## Code walkthrough

- `def show_text():` — the button handler: here we read the field and print the result.
- `entry1 = tk.Entry(root)` — creates the input field; `entry1.pack(pady=5)` places it (on a separate line, so the variable keeps the field itself).
- `entry1.get()` — returns what is currently written in the field.
- `text = …` — we store the string in a variable to use it further.
- `print("You typed:", text)` — prints the explanation and the typed text to the console, separated by a space.
- `command=show_text` — without parentheses: the function will be called later, on the press.
- We read the field **inside the handler**, at the moment of the press, not when the window is built.

## Why this way

- **The field in a variable.** Without a variable the handler would not know which field to read.
- **Reading in the handler.** If we wrote `text = entry1.get()` right after creating the field, we would get an empty string, and the user could no longer affect it.
- **A separate label above the field.** The user must understand what is expected: a field without a hint explains nothing.

## Common mistakes

- **`entry1 = tk.Entry(root).pack()`.** The variable gets `None`, and `entry1.get()` gives `AttributeError: 'NoneType' object has no attribute 'get'`. Creating and `pack` are written on separate lines.
- **`text = entry1.get` without parentheses.** The variable holds not the text but the method itself; `print` shows something like “<bound method …>”.
- **Reading the field outside the handler.** If `text = entry1.get()` is at the top level, the program always prints an empty string: nothing has been typed at that moment.
- **The field is created after `root.mainloop()`.** The window will not show it: everything after `mainloop` runs only after the window is closed.

## Experiments

- Type several words with spaces and press the button. What is printed?
- Type nothing and press the button. What is printed?
- Add the parameter `width=40` to `Entry`, then `width=10`. How does the field change?
- Type a number, for example 25, and print `print(text + text)`. What do you get: 50 or 2525? Why?

## Tasks

- **Task 1. Echo.** Print the typed text to the console twice: on two lines or on one.
- **Task 2. A hint.** Change the label above the field to “Ваше ім'я” (Your name) and print “Hello, ...!” with the typed name to the console.
- **Task 3. Length.** Print the number of characters of the typed text to the console. Hint: `len(text)`.
- **Task 4. An answer in the window.** Add a “Показати” (Show) button and a label under it. On a press the text from the field must appear in the label, not in the console. Hint: create the label in a variable and change its text with `config`, as in lesson 4.
- **Task 5 (harder). A mirror.** Make a “Обернути” (Reverse) button that writes the typed text back into the same field, but backwards: “cat” becomes “tac”. Hint: the reversed string is `text[::-1]`; the field is cleared by `entry1.delete(0, tk.END)` (“from the first character to the end”), and the new text is inserted by `entry1.insert(0, new_text)`.

## Summary

`Entry` is an input field; we keep it in a variable and read its content with `get()` inside a handler. The result of `get()` is always a string.
