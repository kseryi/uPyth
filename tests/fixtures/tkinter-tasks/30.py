import tkinter as tk

def add_digit(digit):
    entry.insert(tk.END, str(digit))

def backspace():
    current = entry.get()
    entry.delete(0, tk.END)
    entry.insert(0, current[:-1])

root = tk.Tk()
root.title("Backspace")

entry = tk.Entry(root, font=("Arial", 18), justify="right")
entry.grid(row=0, column=0, columnspan=3, sticky="we", padx=5, pady=10)

num = 1
for r in range(1, 4):
    for c in range(3):
        tk.Button(
            root, text=str(num), width=5, height=2, font=("Arial", 14),
            command=lambda d=num: add_digit(d)
        ).grid(row=r, column=c, padx=3, pady=3)
        num += 1

tk.Button(root, text="0", width=5, height=2, font=("Arial", 14), command=lambda: add_digit(0)).grid(row=4, column=0, padx=3, pady=3)
tk.Button(root, text="←", width=11, height=2, font=("Arial", 14), bg="orange", command=backspace).grid(row=4, column=1, columnspan=2, padx=3, pady=3)

root.mainloop()
