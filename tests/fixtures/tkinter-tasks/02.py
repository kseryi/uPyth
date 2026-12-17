import tkinter as tk

root = tk.Tk()
root.title("Оформлення тексту")
root.geometry("400x200")

lbl = tk.Label(
    root,
    text="Вітаю у програмі!",
    font=("Verdana", 18, "bold"),
    fg="darkblue",
    bg="lightyellow",
    padx=10,
    pady=10
)
lbl.pack(pady=40)

root.mainloop()
