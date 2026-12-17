import tkinter as tk

def start_program():
    lbl.config(text="Програма працює!")

root = tk.Tk()
root.title("Зміна напису")
root.geometry("300x200")

lbl = tk.Label(root, text="Очікування...", font=("Arial", 14))
lbl.pack(pady=20)

btn = tk.Button(root, text="Запустити", command=start_program)
btn.pack(pady=10)

root.mainloop()
