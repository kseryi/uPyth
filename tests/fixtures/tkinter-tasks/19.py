import tkinter as tk

def add_numbers():
    try:
        a = float(entry1.get())
        b = float(entry2.get())
        lbl.config(text=f"Сума: {a + b}", fg="darkgreen")
    except ValueError:
        lbl.config(text="Введіть коректні числа!", fg="red")

root = tk.Tk()
root.title("Додавання")
root.geometry("300x230")

entry1 = tk.Entry(root, font=("Arial", 12))
entry1.pack(pady=10)

entry2 = tk.Entry(root, font=("Arial", 12))
entry2.pack(pady=10)

tk.Button(root, text="Додати", command=add_numbers).pack(pady=10)

lbl = tk.Label(root, text="Сума: 0", font=("Arial", 14))
lbl.pack(pady=10)

root.mainloop()
