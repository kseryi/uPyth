import tkinter as tk

def change_btn_style():
    btn.config(bg="orange", fg="white")

root = tk.Tk()
root.title("Колір кнопки")
root.geometry("300x200")

btn = tk.Button(root, text="Зміни мене", font=("Arial", 12), command=change_btn_style)
btn.pack(pady=60)

root.mainloop()
