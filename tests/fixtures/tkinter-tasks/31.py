import tkinter as tk

def add_symbol(sym):
    entry.insert(tk.END, str(sym))

root = tk.Tk()
root.title("Кнопки операцій")

entry = tk.Entry(root, font=("Arial", 18), justify="right")
entry.grid(row=0, column=0, columnspan=4, sticky="we", padx=5, pady=10)

buttons = [
    ('7', 1, 0), ('8', 1, 1), ('9', 1, 2), ('/', 1, 3),
    ('4', 2, 0), ('5', 2, 1), ('6', 2, 2), ('*', 2, 3),
    ('1', 3, 0), ('2', 3, 1), ('3', 3, 2), ('-', 3, 3),
    ('0', 4, 0), ('+', 4, 3)
]

for (text, r, c) in buttons:
    tk.Button(
        root, text=text, width=5, height=2, font=("Arial", 14),
        command=lambda t=text: add_symbol(t)
    ).grid(row=r, column=c, padx=3, pady=3)

root.mainloop()
