import tkinter as tk
def on_click():
    print("Button was clicked")
    print("Hello from the handler")
root = tk.Tk()
root.title("Button")
root.geometry("300x200")
label1 = tk.Label(root, text="Press the button")
label1.pack(pady=10)
btn = tk.Button(root, text="Click me", command=on_click)
btn.pack(pady=10)
root.mainloop()
