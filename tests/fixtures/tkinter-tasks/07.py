import tkinter as tk

def change_bg(color):
    root.config(bg=color)

root = tk.Tk()
root.title("Світлофор")
root.geometry("300x250")

tk.Button(root, text="Червоний", width=12, command=lambda: change_bg("red")).pack(pady=10)
tk.Button(root, text="Жовтий", width=12, command=lambda: change_bg("yellow")).pack(pady=10)
tk.Button(root, text="Зелений", width=12, command=lambda: change_bg("green")).pack(pady=10)

root.mainloop()
