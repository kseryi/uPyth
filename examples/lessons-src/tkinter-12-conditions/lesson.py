import tkinter as tk
from tkinter import messagebox
def check_age():
    age = int(entry1.get())
    if (age < 18):
        messagebox.showinfo("Result", "You are a minor")
    else:
        if (age < 65):
            messagebox.showinfo("Result", "You are an adult")
        else:
            messagebox.showinfo("Result", "You are a senior")
root = tk.Tk()
root.title("Age check")
root.geometry("300x200")
label1 = tk.Label(root, text="Enter your age:")
label1.pack(pady=10)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
btn = tk.Button(root, text="Check", command=check_age)
btn.pack(pady=10)
root.mainloop()
