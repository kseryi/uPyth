import tkinter as tk

def change_case(mode):
    text = entry.get()
    if mode == "upper":
        lbl.config(text=text.upper())
    else:
        lbl.config(text=text.lower())

root = tk.Tk()
root.title("Регістр тексту")
root.geometry("350x200")

entry = tk.Entry(root, font=("Arial", 12), width=28)
entry.pack(pady=15)

tk.Button(root, text="ВЕЛИКІ", width=10, command=lambda: change_case("upper")).pack(pady=5)
tk.Button(root, text="малі", width=10, command=lambda: change_case("lower")).pack(pady=5)

lbl = tk.Label(root, text="", font=("Arial", 14, "bold"))
lbl.pack(pady=10)

root.mainloop()
