import tkinter as tk
from tkinter import messagebox
root = tk.Tk()
root.title("Traffic light")
root.geometry("300x250")
radio_var = tk.StringVar(value="red")
radio_1 = tk.Radiobutton(root, text="Red", variable=radio_var, value="red")
radio_1.pack(pady=5)
radio_2 = tk.Radiobutton(root, text="Yellow", variable=radio_var, value="yellow")
radio_2.pack(pady=5)
radio_3 = tk.Radiobutton(root, text="Green", variable=radio_var, value="green")
radio_3.pack(pady=5)
def choose():
    color = radio_var.get()
    if (color == "red"):
        messagebox.showinfo("Color", "Stop!")
    elif (color == "yellow"):
        messagebox.showinfo("Color", "Get ready")
    else:
        messagebox.showinfo("Color", "Go!")
btn = tk.Button(root, text="Show", command=choose)
btn.pack(pady=10)
root.mainloop()
