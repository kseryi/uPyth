import tkinter as tk
root = tk.Tk()
root.title("Сітка кнопок")
num = 1
for r in range(3):
    for c in range(3):
        btn = tk.Button(root, text=str(num), width=6, height=3, font=("Arial", 14))
        btn.grid(row=r, column=c, padx=3, pady=3)
        num = num + 1
root.mainloop()
