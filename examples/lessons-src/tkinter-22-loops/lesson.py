import tkinter as tk
def print_table():
    n = int(entry1.get())
    for i in range(1, 11):
        print("{} x {} = {}".format(n, i, (n * i)))
def count_down():
    n = int(entry1.get())
    while (n > 0):
        print(n)
        n = (n - 1)
    print("Go!")
root = tk.Tk()
root.title("Loops")
root.geometry("300x250")
label1 = tk.Label(root, text="Enter a number:")
label1.pack(pady=10)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
btn1 = tk.Button(root, text="Multiplication table", command=print_table)
btn1.pack(pady=10)
btn2 = tk.Button(root, text="Countdown", command=count_down)
btn2.pack(pady=5)
root.mainloop()
