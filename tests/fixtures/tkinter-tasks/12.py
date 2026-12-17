import tkinter as tk

def greet():
    lbl.config(text=f"Привіт, {entry.get()}!")

def clear_all():
    entry.delete(0, tk.END)
    lbl.config(text="")

root = tk.Tk()
root.title("Очищення поля")
root.geometry("350x200")

entry = tk.Entry(root, font=("Arial", 12))
entry.pack(pady=15)

tk.Button(root, text="Привітатися", command=greet).pack(pady=5)
tk.Button(root, text="Очистити", command=clear_all).pack(pady=5)

lbl = tk.Label(root, text="", font=("Arial", 14))
lbl.pack(pady=10)

root.mainloop()
