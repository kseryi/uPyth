import tkinter as tk
def add_symbol(sym):
    if entry.get().startswith("Помилка"):
        entry.delete(0, tk.END)
    entry.insert(tk.END, str(sym))
def clear():
    entry.delete(0, tk.END)
def calculate():
    try:
        try:
            result = eval(entry.get())
            entry.delete(0, tk.END)
            entry.insert(0, str(result))
        except ZeroDivisionError:
            entry.delete(0, tk.END)
            entry.insert(0, "Помилка: ділення на 0")
    except Exception:
        entry.delete(0, tk.END)
        entry.insert(0, "Помилка")
def make_key(text, r, c):
    if (text == "="):
        cmd = calculate
    elif (text == "C"):
        cmd = clear
    else:
        cmd = lambda: add_symbol(text)
    tk.Button(root, text=text, width=5, height=2, font=("Arial", 14), command=cmd).grid(row=r, column=c, padx=3, pady=3)
root = tk.Tk()
root.title("Безпечний калькулятор")
entry = tk.Entry(root, font=("Arial", 18), justify="right")
entry.grid(row=0, column=0, columnspan=4, sticky="we", padx=5, pady=10)
keys = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "C", "0", "=", "+"]
for i in range(len(keys)):
    make_key(keys[i], i // 4 + 1, i % 4)
root.mainloop()
