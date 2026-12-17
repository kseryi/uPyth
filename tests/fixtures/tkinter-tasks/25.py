import tkinter as tk
from tkinter import ttk

cities_info = {
    "Київ": "Столиця України (індекс: 01001)",
    "Львів": "Культурна столиця (індекс: 79000)",
    "Дніпро": "Місто на Дніпрі (індекс: 49000)",
    "Одеса": "Перлина біля моря (індекс: 65000)"
}

def show_city():
    city = combo.get()
    lbl.config(text=cities_info.get(city, "Оберіть місто зі списку"))

root = tk.Tk()
root.title("Міста України")
root.geometry("350x200")

combo = ttk.Combobox(root, values=list(cities_info.keys()), state="readonly")
combo.current(0)
combo.pack(pady=15)

tk.Button(root, text="Дізнатися більше", command=show_city).pack(pady=5)

lbl = tk.Label(root, text="", font=("Arial", 11))
lbl.pack(pady=15)

root.mainloop()
