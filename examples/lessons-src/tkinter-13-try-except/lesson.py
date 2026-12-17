import tkinter as tk
from tkinter import messagebox
root = tk.Tk()
root.title("Calculator")
root.geometry("300x250")
label1 = tk.Label(root, text="First number:")
label1.pack(pady=5)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
label2 = tk.Label(root, text="Second number:")
label2.pack(pady=5)
entry2 = tk.Entry(root)
entry2.pack(pady=5)
def add_numbers():
    try:
        a = int(entry1.get())
        b = int(entry2.get())
        total = (a + b)
        messagebox.showinfo("Result", "{} + {} = {}".format(a, b, total))
    except ValueError:
        messagebox.showinfo("Error", "Enter whole numbers")
btn = tk.Button(root, text="Add", command=add_numbers)
btn.pack(pady=10)
root.mainloop()
