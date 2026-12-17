import tkinter as tk

def hide_text():
    lbl.pack_forget()

def show_text():
    lbl.pack(pady=20)

root = tk.Tk()
root.title("Сховати / Показати")
root.geometry("300x200")

btn_frame = tk.Frame(root)
btn_frame.pack(pady=10)

tk.Button(btn_frame, text="Сховати", command=hide_text).pack(side="left", padx=5)
tk.Button(btn_frame, text="Показати", command=show_text).pack(side="left", padx=5)

lbl = tk.Label(root, text="Секретне повідомлення!", font=("Arial", 14), fg="purple")
lbl.pack(pady=20)

root.mainloop()
