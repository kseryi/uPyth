# A form with several elements

Now we build a real **form**: several labels and fields and one button. In this lesson we learn to work with several fields at once and to collect their values into one message.

## What we will build

A window “Form” with two pairs “label + field”: “Name:” and “City:”, and a button “Send” below them. After pressing the button a message appears like “Іра lives in Київ”.

![A form with two fields and a Send button](assets/shot1.png)

**The task:**

- every field has its own label with a hint;
- we read the values of both fields **at the moment of the click**;
- we put both values into one sentence.

## The idea: many elements, each with its own name

The window grows from top to bottom, so the order of the `pack` calls is the order on the screen: what we create and place first is at the top. A form is simply a “blank”: hint, field, hint, field, button.

When there are many elements, each needs **its own name** (variable): `label1`, `entry1`, `label2`, `entry2`. If both fields were called `entry`, the second would overwrite the first, and the program could no longer read the first field. An analogy: in a class every pupil has a different surname, otherwise the teacher cannot tell whom she is calling.

The button's handler takes values from several fields and collects them into one message. For this `format` gets as many pairs of curly brackets `{}` as there are values, and the values are listed **in order**:

```python
name = entry1.get()
city = entry2.get()
"{} lives in {}".format(name, city)   # the first {} is name, the second {} is city
```

If we swap the values, the sentence changes too: `.format(city, name)` gives “Київ lives in Іра”.

## Program

```python
import tkinter as tk
from tkinter import messagebox
root = tk.Tk()
root.title("Form")
root.geometry("300x300")
label1 = tk.Label(root, text="Name:")
label1.pack(pady=5)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
label2 = tk.Label(root, text="City:")
label2.pack(pady=5)
entry2 = tk.Entry(root)
entry2.pack(pady=5)
def send_form():
    name = entry1.get()
    city = entry2.get()
    messagebox.showinfo("Form", "{} lives in {}".format(name, city))
btn = tk.Button(root, text="Send", command=send_form)
btn.pack(pady=15)
root.mainloop()
```

Notice: the function `send_form` is written **after** the fields but **before** the button. This way uPyth correctly finds the fields `entry1` and `entry2` when it turns the code into blocks.

The result after pressing “Send”:

![The result of the form](assets/shot2.png)

## Code walkthrough

- `label1 = tk.Label(root, text="Name:")` and `label1.pack(pady=5)` — a hint for the first field; `pady=5` adds space above and below.
- `entry1 = tk.Entry(root)` — the first field (for the name); we keep it in a variable so we can read it later.
- `label2`, `entry2` — the same pair for the city.
- `def send_form():` — the button's function; it stands after the fields but before the button.
- `name = entry1.get()` and `city = entry2.get()` — we read two different fields into two different variables.
- `"{} lives in {}".format(name, city)` — values go into `{}` in order: first `name`, then `city`.
- `messagebox.showinfo("Form", ...)` — we show the result in a pop-up window.
- `btn = tk.Button(..., command=send_form)` and `pady=15` — the button calls the function, and the padding moves it away from the fields.

## Why this way

- **A separate variable for every field.** This way every field can be read independently of the others.
- **We read values at the moment of the click.** The user types slowly, so we call `get()` inside the button's function, not when the field is created (it would then be empty).
- **The function stands after the fields.** When uPyth turns the code into blocks, it must “see” `entry1` and `entry2` before the function that uses them.

## Common mistakes

- **The same name for two fields** (`entry = ...` twice). Both values in the message will be the same, because only the last field works.
- **`entry1 = tk.Entry(root).pack()`.** The variable gets `None`, so `entry1.get()` raises `AttributeError: 'NoneType' object has no attribute 'get'`. Creating and `pack` go on separate lines.
- **Fewer values than `{}`.** `"{} lives in {}".format(name)` gives an `IndexError`: there is no value for the second blank.
- **Read the field right after creating it** (`name = entry1.get()` outside the function). The user has not typed anything yet, so the value is empty and the message has blanks.
- **Mixed up the order in `format`.** The sentence comes out differently from what was planned: “Київ lives in Іра”.

## Experiments

- Change the sentence to “{} з міста {}”.
- Change `pady` in every `pack` to 0, then to 20. How does the look of the form change?
- Swap `name` and `city` in `.format(...)`. What changed in the message?
- Leave one of the fields empty and press “Send”.
- Increase the window height in `geometry` so the form looks roomier.

## Tasks

- **Task 1. A different order.** Change the sentence to “{} з міста {}” and the message title to “Анкета” (Questionnaire).
- **Task 2. Padding.** Choose `pady` in each `pack` so the form looks tidy and everything fits into the 300×300 window.
- **Task 3. A third field.** Add a field “Age:” and include the age in the message: “Іра, 15 років, місто Київ”.
- **Task 4. Checking and clearing.** If at least one field is empty, show the message “Заповніть усі поля” (Fill in all fields). Add a button “Clear” that empties both fields. Hint: a field is cleared by `entry1.delete(0, "end")`, and “or” in a condition is the word `or`: `if a == "" or b == "":`.
- **Task 5 (harder). Adult or not.** Convert the age from the third field to a number with `int()` and catch the error with `try/except`: if it is not a number, show “Вік має бути числом” (The age must be a number). Otherwise the message is “Іра: повнолітній(я)” (adult) for age 18 and over, and “Іра: неповнолітній(я)” (minor) for a smaller age. Hint: the check `if age >= 18:` goes inside the `try` block.

## Summary

A form is a sequence of labels and fields in which every element has its own variable. The button's handler reads all the fields with `get()` and collects their values into one message with `format`, putting the values into `{}` in order.
