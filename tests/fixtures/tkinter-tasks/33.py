import tkinter as tk

def add_symbol(sym):
    if entry.get() == "Помилка":
        entry.delete(0, tk.END)
    entry.insert(tk.END, str(sym))

def clear():
    entry.delete(0, tk.END)

def calculate():
    try:
        result = eval(entry.get())
        entry.delete(0, tk.END)
        entry.insert(0, str(result))
    except (ZeroDivisionError, SyntaxError, NameError):
        entry.delete(0, tk.END)
        entry.insert(0, "Помилка")

root = tk.Tk()
root.title("Безпечний калькулятор")

entry = tk.Entry(root, font=("Arial", 18), justify="right")
entry.grid(row=0, column=0, columnspan=4, sticky="we", padx=5, pady=10)

buttons = [
    ('7', 1, 0), ('8', 1, 1), ('9', 1, 2), ('/', 1, 3),
    ('4', 2, 0), ('5', 2, 1), ('6', 2, 2), ('*', 2, 3),
    ('1', 3, 0), ('2', 3, 1), ('3', 3, 2), ('-', 3, 3),
    ('C', 4, 0), ('0', 4, 1), ('=', 4, 2), ('+', 4, 3)
]

for (text, r, c) in buttons:
    cmd = calculate if text == '=' else (clear if text == 'C' else lambda t=text: add_symbol(t))
    tk.Button(root, text=text, width=5, height=2, font=("Arial", 14), command=cmd).grid(row=r, column=c, padx=3, pady=3)

root.mainloop()
