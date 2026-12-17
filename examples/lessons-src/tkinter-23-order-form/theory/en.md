# Mini-project: a pizza order

This is the summary of the series about forms: the window has a **field** for the name, **radiobuttons** for the size and a **checkbox** for extra cheese. The “Order” button collects everything into one message. We do not learn a new widget; we assemble a whole program from parts we already know.

## What we will build

A window “Pizza order”: a field “Your name”, a size “Small” / “Large”, a checkbox “Extra cheese” and an “Order” button. After a click a window with the summary appears, for example: “Олена: large pizza with cheese”.

![The pizza order form](assets/shot1.png)

**The task:**

- read the name from the field, the size from the radiobuttons and the cheese from the checkbox;
- the default size is “small”, the default cheese is off;
- show the summary in **one** message with three values.

## The idea: assembling a form from ready parts

The project combines everything we have learned. Each source of data has its own tool:

- `Entry` gives a **string** (`entry1.get()`);
- `StringVar` with `Radiobutton` gives a **choice of one of several** (`size_var.get()` returns `"small"` or `"large"`);
- `IntVar` with `Checkbutton` gives a **“yes or no”**: `1` if the checkbox is on and `0` if not;
- an `if / else` condition turns the number 0/1 into words;
- we build the final text with one `format` with three values.

A good habit is to **collect the data** from all elements into separate variables (`name`, `size`, `extra`) first, and only then build the message from them. Then it is clear where everything comes from, and the phrase is easy to change.

```python
if (extra_var.get() == 1):
    extra = "with cheese"
else:
    extra = "without cheese"
```

## Program

```python
import tkinter as tk
from tkinter import messagebox

root = tk.Tk()
root.title("Pizza order")
root.geometry("320x380")

label1 = tk.Label(root, text="Your name:")
label1.pack(pady=5)
entry1 = tk.Entry(root)
entry1.pack(pady=5)

label2 = tk.Label(root, text="Size:")
label2.pack(pady=5)
size_var = tk.StringVar(value="small")
radio_1 = tk.Radiobutton(root, text="Small", variable=size_var, value="small")
radio_1.pack(pady=2)
radio_2 = tk.Radiobutton(root, text="Large", variable=size_var, value="large")
radio_2.pack(pady=2)

extra_var = tk.IntVar()
check_btn = tk.Checkbutton(root, text="Extra cheese", variable=extra_var)
check_btn.pack(pady=10)

def make_order():
    name = entry1.get()
    size = size_var.get()
    if (extra_var.get() == 1):
        extra = "with cheese"
    else:
        extra = "without cheese"
    messagebox.showinfo("Order", "{}: {} pizza {}".format(name, size, extra))

btn = tk.Button(root, text="Order", command=make_order)
btn.pack(pady=10)

root.mainloop()
```

The order summary:

![The order summary](assets/shot2.png)

## Code walkthrough

- `entry1` — the field for the name; `name = entry1.get()` takes the typed text.
- `size_var = tk.StringVar(value="small")` — the shared variable of the two radiobuttons; “small” is chosen at the start. `size = size_var.get()` reads the choice.
- `extra_var = tk.IntVar()` — the variable for the checkbox, `0` at first. `Checkbutton` switches it between `0` and `1`.
- `if (extra_var.get() == 1):` — chooses the text “with cheese” or “without cheese”.
- `"{}: {} pizza {}".format(name, size, extra)` — three values in one sentence.
- The function `make_order` is written after all elements and before the “Order” button, because it uses them.

## Why this way

- **We collect data into variables.** Three separate lines `name`, `size`, `extra` are easier to check and change than one long expression.
- **All `Var` variables are global.** The button handler reaches them with no extra parameters, since they are created at the top level.
- **One `showinfo` at the end.** There is one summary, so one window; no intermediate dialogs are needed.

## Common mistakes

- **Forgot `.get()`.** The message holds something like `PY_VAR0` instead of “small”: that is the variable object, not its value.
- **Different variables on the radiobuttons.** Then both “Small” and “Large” can be chosen at once, and `size_var.get()` returns only the value of its own variable.
- **`extra_var.get() == "1"`.** `IntVar` returns a number, not a string, so comparing with `"1"` is always false.
- **An empty name.** The message looks like “: small pizza …”. Such a case should be checked.

## Experiments

- Do not type a name and press “Order”. What does the message show?
- Choose “Large” and switch the cheese on. What is the message?
- Change the initial value of `StringVar` to `"large"`. What is chosen at the start?
- Add one more value to `showinfo`: one more `{}` in `format` and one more variable.

## Tasks

- **Task 1. In Ukrainian.** Translate the window, the captions and the messages into Ukrainian: “Піца”, “Ваше ім'я”, “Мала”, “Велика”, “Додатковий сир”.
- **Task 2. A third size.** Add a “Medium” radiobutton and check that the message shows the choice.
- **Task 3. A second checkbox.** Add “Extra sauce” (a variable `sauce_var`) and extend the message.
- **Task 4. Name check.** If the field is empty (`name == ""`), show the warning `messagebox.showwarning("Помилка", "Введіть ім'я")` and do not show the order. Hint: put the normal branch under `else`.
- **Task 5 (harder). The price.** Compute the order total: a small pizza costs 100 UAH, a large one 150 UAH, cheese +20 UAH, sauce +10 UAH. The final message must include the total. Hint: the variable `price` first depends on the size (`if`/`else`), then grows by the extras.

## Summary

A form is made of familiar parts: `Entry` for text, `StringVar` for a choice from a group, `IntVar` for “yes/no”, and the button gathers everything and shows a summary. It is handy to collect the data into variables first and then build the message from them.
