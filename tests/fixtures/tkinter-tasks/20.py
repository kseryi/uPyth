import tkinter as tk

def convert():
    try:
        uah = float(entry.get())
        usd = uah / 41.5
        eur = uah / 45.0
        lbl.config(text=f"USD: {usd:.2f} $ | EUR: {eur:.2f} €", fg="blue")
    except ValueError:
        lbl.config(text="Введіть суму числом!", fg="red")

root = tk.Tk()
root.title("Конвертер валют")
root.geometry("350x200")

tk.Label(root, text="Сума в гривнях (UAH):").pack(pady=5)
entry = tk.Entry(root, font=("Arial", 12))
entry.pack(pady=5)

tk.Button(root, text="Конвертувати", command=convert).pack(pady=10)

lbl = tk.Label(root, text="", font=("Arial", 12, "bold"))
lbl.pack(pady=10)

root.mainloop()
