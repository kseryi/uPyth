import tkinter as tk

def show_fruit(name):
    lbl.config(text=f"Ви обрали: {name}")

root = tk.Tk()
root.title("Вибір фрукта")
root.geometry("350x220")

fruits = ["Яблуко", "Банан", "Ківі", "Груша"]
for fruit in fruits:
    tk.Button(root, text=fruit, width=15, command=lambda f=fruit: show_fruit(f)).pack(pady=4)

lbl = tk.Label(root, text="Оберіть фрукт", font=("Arial", 12, "bold"), fg="darkgreen")
lbl.pack(pady=15)

root.mainloop()
