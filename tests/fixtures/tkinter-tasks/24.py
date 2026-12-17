import tkinter as tk

def update_color():
    lbl.config(fg=color_var.get())

root = tk.Tk()
root.title("Вибір кольору")
root.geometry("300x220")

color_var = tk.StringVar(value="black")

lbl = tk.Label(root, text="Кольоровий напис", font=("Arial", 16, "bold"))
lbl.pack(pady=15)

tk.Radiobutton(root, text="Червоний", variable=color_var, value="red", command=update_color).pack()
tk.Radiobutton(root, text="Синій", variable=color_var, value="blue", command=update_color).pack()
tk.Radiobutton(root, text="Зелений", variable=color_var, value="green", command=update_color).pack()

root.mainloop()
