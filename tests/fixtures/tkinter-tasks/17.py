import tkinter as tk

count = 0

def update_count(step):
    global count
    count += step
    lbl.config(text=str(count))

root = tk.Tk()
root.title("Лічильник")
root.geometry("250x180")

lbl = tk.Label(root, text="0", font=("Arial", 28, "bold"))
lbl.pack(pady=15)

tk.Button(root, text="-1", width=8, command=lambda: update_count(-1)).pack(side="left", padx=30)
tk.Button(root, text="+1", width=8, command=lambda: update_count(1)).pack(side="right", padx=30)

root.mainloop()
