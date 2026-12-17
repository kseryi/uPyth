import tkinter as tk

def set_day():
    root.config(bg="white")
    lbl.config(bg="white", fg="black")

def set_night():
    root.config(bg="#2b2b2b")
    lbl.config(bg="#2b2b2b", fg="white")

root = tk.Tk()
root.title("Тема оформлення")
root.geometry("350x200")

lbl = tk.Label(root, text="Приклад тексту у вікні", font=("Arial", 14))
lbl.pack(pady=20)

tk.Button(root, text="День", width=10, command=set_day).pack(side="left", padx=40)
tk.Button(root, text="Ніч", width=10, command=set_night).pack(side="right", padx=40)

root.mainloop()
