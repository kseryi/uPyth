import tkinter as tk

font_size = 14

def change_font(delta):
    global font_size
    if 8 <= font_size + delta <= 36:
        font_size += delta
        lbl.config(font=("Arial", font_size))

root = tk.Tk()
root.title("Розмір шрифту")
root.geometry("350x200")

lbl = tk.Label(root, text="Масштабований текст", font=("Arial", font_size))
lbl.pack(pady=30)

tk.Button(root, text="А-", width=6, command=lambda: change_font(-2)).pack(side="left", padx=50)
tk.Button(root, text="А+", width=6, command=lambda: change_font(2)).pack(side="right", padx=50)

root.mainloop()
