import tkinter as tk

def show_input():
    text = entry.get()
    lbl.config(text=text)

root = tk.Tk()
root.title("Поле введення")
root.geometry("350x200")

entry = tk.Entry(root, font=("Arial", 12), width=25)
entry.pack(pady=15)

tk.Button(root, text="Показати", command=show_input).pack(pady=5)

lbl = tk.Label(root, text="", font=("Arial", 14), fg="blue")
lbl.pack(pady=15)

root.mainloop()
