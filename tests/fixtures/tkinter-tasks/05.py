import tkinter as tk

def toggle_btn():
    if btn["text"] == "Увімкнути":
        btn.config(text="Вимкнути", bg="lightcoral")
    else:
        btn.config(text="Увімкнути", bg="lightgreen")

root = tk.Tk()
root.title("Перемикач")
root.geometry("300x200")

btn = tk.Button(root, text="Увімкнути", bg="lightgreen", width=15, command=toggle_btn)
btn.pack(pady=60)

root.mainloop()
