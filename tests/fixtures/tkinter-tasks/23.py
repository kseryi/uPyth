import tkinter as tk

def make_order():
    chosen = []
    if var_cheese.get():
        chosen.append("Сир")
    if var_mush.get():
        chosen.append("Гриби")
    if var_bacon.get():
        chosen.append("Бекон")
    
    if chosen:
        lbl.config(text="Ваша піца: " + ", ".join(chosen))
    else:
        lbl.config(text="Ви нічого не обрали")

root = tk.Tk()
root.title("Конструктор піци")
root.geometry("350x230")

var_cheese = tk.BooleanVar()
var_mush = tk.BooleanVar()
var_bacon = tk.BooleanVar()

tk.Checkbutton(root, text="Сир", variable=var_cheese).pack(anchor="w", padx=40)
tk.Checkbutton(root, text="Гриби", variable=var_mush).pack(anchor="w", padx=40)
tk.Checkbutton(root, text="Бекон", variable=var_bacon).pack(anchor="w", padx=40)

tk.Button(root, text="Замовити", command=make_order).pack(pady=10)

lbl = tk.Label(root, text="", font=("Arial", 11, "bold"))
lbl.pack(pady=10)

root.mainloop()
