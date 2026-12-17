import tkinter as tk
root = tk.Tk()
root.title("Labels")
root.geometry("300x200")
label1 = tk.Label(root, text="Hello, tkinter!")
label1.pack(pady=10)
label2 = tk.Label(root, text="This is a label")
label2.pack(pady=20)
root.mainloop()
