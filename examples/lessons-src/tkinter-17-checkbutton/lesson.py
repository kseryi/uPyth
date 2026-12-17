import tkinter as tk
from tkinter import messagebox
def check():
    if (check_var.get() == 1):
        messagebox.showinfo("Result", "You agreed")
    else:
        messagebox.showinfo("Result", "You did not agree")
root = tk.Tk()
root.title("Checkbutton")
root.geometry("300x200")
check_var = tk.IntVar()
check_btn = tk.Checkbutton(root, text="I agree", variable=check_var)
check_btn.pack(pady=10)
btn = tk.Button(root, text="Check", command=check)
btn.pack(pady=10)
root.mainloop()
