import tkinter as tk
import random

def roll_dice():
    num = random.randint(1, 6)
    lbl.config(text=str(num))

root = tk.Tk()
root.title("Кубик")
root.geometry("250x200")

lbl = tk.Label(root, text="?", font=("Arial", 40, "bold"), fg="darkred")
lbl.pack(pady=20)

tk.Button(root, text="Кинути кубик", font=("Arial", 12), command=roll_dice).pack(pady=10)

root.mainloop()
