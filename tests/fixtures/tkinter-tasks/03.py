import tkinter as tk

root = tk.Tk()
root.title("Стилізована кнопка")
root.geometry("300x200")

btn = tk.Button(
    root,
    text="Старт",
    bg="green",
    fg="white",
    width=15,
    height=2,
    font=("Arial", 12, "bold")
)
btn.pack(pady=50)

root.mainloop()
