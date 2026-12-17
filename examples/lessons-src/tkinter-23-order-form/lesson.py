import tkinter as tk
from tkinter import messagebox
root = tk.Tk()
root.title("Pizza order")
root.geometry("320x380")
label1 = tk.Label(root, text="Your name:")
label1.pack(pady=5)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
label2 = tk.Label(root, text="Size:")
label2.pack(pady=5)
size_var = tk.StringVar(value="small")
radio_1 = tk.Radiobutton(root, text="Small", variable=size_var, value="small")
radio_1.pack(pady=2)
radio_2 = tk.Radiobutton(root, text="Large", variable=size_var, value="large")
radio_2.pack(pady=2)
extra_var = tk.IntVar()
check_btn = tk.Checkbutton(root, text="Extra cheese", variable=extra_var)
check_btn.pack(pady=10)
def make_order():
    name = entry1.get()
    size = size_var.get()
    if (extra_var.get() == 1):
        extra = "with cheese"
    else:
        extra = "without cheese"
    messagebox.showinfo("Order", "{}: {} pizza {}".format(name, size, extra))
btn = tk.Button(root, text="Order", command=make_order)
btn.pack(pady=10)
root.mainloop()
