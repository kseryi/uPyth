import tkinter as tk

def count_chars():
    length = len(entry.get())
    lbl.config(text=f"Кількість символів: {length}")

root = tk.Tk()
root.title("Лічильник символів")
root.geometry("350x200")

entry = tk.Entry(root, font=("Arial", 12), width=30)
entry.pack(pady=15)

tk.Button(root, text="Порахувати", command=count_chars).pack(pady=5)

lbl = tk.Label(root, text="Кількість символів: 0", font=("Arial", 12))
lbl.pack(pady=15)

root.mainloop()
