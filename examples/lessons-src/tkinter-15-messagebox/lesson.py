import tkinter as tk
from tkinter import messagebox
def greet():
    name = entry1.get()
    messagebox.showinfo("Greeting", "Hello, {}!".format(name))
root = tk.Tk()
root.title("Greeting")
root.geometry("300x200")
label1 = tk.Label(root, text="What is your name?")
label1.pack(pady=10)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
btn = tk.Button(root, text="Greet", command=greet)
btn.pack(pady=10)
root.mainloop()
