import tkinter as tk
from tkinter import messagebox

def confirm_exit():
    if messagebox.askyesno("Підтвердження", "Ви точно хочете вийти?"):
        root.destroy()

root = tk.Tk()
root.title("Діалогове вікно")
root.geometry("300x180")

tk.Button(root, text="Вихід", width=12, bg="tomato", fg="white", command=confirm_exit).pack(pady=65)

root.mainloop()
