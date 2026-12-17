import tkinter as tk
def show_text():
    text = entry1.get()
    print("You typed:", text)
root = tk.Tk()
root.title("Entry")
root.geometry("300x200")
label1 = tk.Label(root, text="Type something")
label1.pack(pady=10)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
btn = tk.Button(root, text="Print", command=show_text)
btn.pack(pady=10)
root.mainloop()
