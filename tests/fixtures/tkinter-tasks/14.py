import tkinter as tk

def check_password():
    if entry.get() == "1234":
        lbl.config(text="Доступ дозволено", fg="green")
    else:
        lbl.config(text="Помилка", fg="red")

root = tk.Tk()
root.title("Авторизація")
root.geometry("300x200")

entry = tk.Entry(root, show="*", font=("Arial", 14), justify="center")
entry.pack(pady=20)

tk.Button(root, text="Увійти", command=check_password).pack(pady=5)

lbl = tk.Label(root, text="", font=("Arial", 12, "bold"))
lbl.pack(pady=15)

root.mainloop()
