import tkinter as tk

def update_entry(new_text):
    entry.config(state="normal")
    entry.delete(0, tk.END)
    entry.insert(0, new_text)
    entry.config(state="readonly")

def add_symbol(sym):
    current = entry.get()
    if current == "Помилка":
        current = ""
    update_entry(current + str(sym))

def backspace():
    current = entry.get()
    if current == "Помилка":
        update_entry("")
    else:
        update_entry(current[:-1])

def calculate():
    try:
        expr = entry.get()
        if not expr:
            return
        result = eval(expr)
        update_entry(str(result))
    except Exception:
        update_entry("Помилка")

root = tk.Tk()
root.title("Калькулятор Pro")
root.config(bg="#1e1e1e")
root.resizable(False, False)

entry = tk.Entry(
    root, font=("Arial", 22, "bold"), justify="right",
    state="readonly", readonlybackground="#2d2d2d", fg="white", bd=0
)
entry.grid(row=0, column=0, columnspan=4, sticky="we", padx=10, pady=15, ipady=10)

layout = [
    ('C', 1, 0, "#d9534f"), ('(', 1, 1, "#3a3a3a"), (')', 1, 2, "#3a3a3a"), ('←', 1, 3, "#f0ad4e"),
    ('7', 2, 0, "#4a4a4a"), ('8', 2, 1, "#4a4a4a"), ('9', 2, 2, "#4a4a4a"), ('/', 2, 3, "#ff9500"),
    ('4', 3, 0, "#4a4a4a"), ('5', 3, 1, "#4a4a4a"), ('6', 3, 2, "#4a4a4a"), ('*', 3, 3, "#ff9500"),
    ('1', 4, 0, "#4a4a4a"), ('2', 4, 1, "#4a4a4a"), ('3', 4, 2, "#4a4a4a"), ('-', 4, 3, "#ff9500"),
    ('0', 5, 0, "#4a4a4a"), ('.', 5, 1, "#4a4a4a"), ('=', 5, 2, "#5cb85c"), ('+', 5, 3, "#ff9500"),
]

for (text, r, c, color) in layout:
    if text == '=':
        cmd = calculate
    elif text == 'C':
        cmd = lambda: update_entry("")
    elif text == '←':
        cmd = backspace
    else:
        cmd = lambda t=text: add_symbol(t)

    tk.Button(
        root, text=text, width=5, height=2, font=("Arial", 14, "bold"),
        bg=color, fg="white", activebackground="#666666", bd=0, command=cmd
    ).grid(row=r, column=c, padx=4, pady=4)

root.mainloop()
