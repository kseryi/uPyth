import tkinter as tk
def update_entry(new_text):
    entry.config(state="normal")
    entry.delete(0, tk.END)
    entry.insert(0, new_text)
    entry.config(state="readonly")
def add_symbol(sym):
    current = entry.get()
    if current.startswith("Помилка"):
        current = ""
    update_entry(current + str(sym))
def backspace():
    current = entry.get()
    if current.startswith("Помилка"):
        update_entry("")
    else:
        update_entry(current[:-1])
def calculate():
    expr = entry.get()
    if (expr != ""):
        try:
            update_entry(str(eval(expr)))
        except Exception:
            update_entry("Помилка")
def make_key(text, r, c):
    color = "#4a4a4a"
    cmd = lambda: add_symbol(text)
    if (text == "C"):
        color = "#d9534f"
        cmd = lambda: update_entry("")
    elif (text == "="):
        color = "#5cb85c"
        cmd = calculate
    elif (text == "←"):
        color = "#f0ad4e"
        cmd = backspace
    elif (text in "()"):
        color = "#3a3a3a"
    elif (text in "+-*/"):
        color = "#ff9500"
    tk.Button(root, text=text, width=5, height=2, font=("Arial", 14, "bold"), bg=color, fg="white", activebackground="#666666", bd=0, command=cmd).grid(row=r, column=c, padx=4, pady=4)
root = tk.Tk()
root.title("Калькулятор Pro")
root.config(bg="#1e1e1e")
root.resizable(False, False)
entry = tk.Entry(root, font=("Arial", 22, "bold"), justify="right", state="readonly", readonlybackground="#2d2d2d", fg="white", bd=0)
entry.grid(row=0, column=0, columnspan=4, sticky="we", padx=10, pady=15, ipady=10)
keys = ["C", "(", ")", "←", "7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+"]
for i in range(len(keys)):
    make_key(keys[i], i // 4 + 1, i % 4)
root.mainloop()
