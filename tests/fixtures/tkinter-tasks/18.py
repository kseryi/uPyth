import tkinter as tk

def calc_square():
    try:
        num = float(entry.get())
        lbl.config(text=f"Квадрат: {num ** 2}", fg="black")
    except ValueError:
        lbl.config(text="Помилка: введіть число!", fg="red")

root = tk.Tk()
root.title("Квадрат числа")
root.geometry("320x200")

entry = tk.Entry(root, font=("Arial", 12))
entry.pack(pady=15)

tk.Button(root, text="Обчислити", command=calc_square).pack(pady=5)

lbl = tk.Label(root, text="", font=("Arial", 14))
lbl.pack(pady=15)

root.mainloop()
