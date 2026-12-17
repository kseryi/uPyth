import tkinter as tk

def greet():
    name = entry.get().strip()
    if name:
        lbl.config(text=f"Привіт, {name}!", fg="green")
    else:
        lbl.config(text="Введіть ім'я!", fg="red")

root = tk.Tk()
root.title("Вітання")
root.geometry("350x200")

entry = tk.Entry(root, font=("Arial", 12))
entry.pack(pady=15)

tk.Button(root, text="Привітатися", command=greet).pack(pady=5)

lbl = tk.Label(root, text="", font=("Arial", 14))
lbl.pack(pady=15)

root.mainloop()
