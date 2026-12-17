import tkinter as tk

def add_digit(digit):
    entry.insert(tk.END, str(digit))

root = tk.Tk()
root.title("Цифрова клавіатура")

entry = tk.Entry(root, font=("Arial", 18), justify="right")
entry.grid(row=0, column=0, columnspan=3, sticky="we", padx=5, pady=10)

num = 1
for r in range(1, 4):
    for c in range(3):
        btn = tk.Button(
            root, text=str(num), width=5, height=2, font=("Arial", 14),
            command=lambda d=num: add_digit(d)
        )
        btn.grid(row=r, column=c, padx=3, pady=3)
        num += 1

root.mainloop()
