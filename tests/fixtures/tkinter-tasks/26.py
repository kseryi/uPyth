import tkinter as tk

def update_rgb(val=None):
    r = scale_r.get()
    g = scale_g.get()
    b = scale_b.get()
    hex_color = f"#{r:02x}{g:02x}{b:02x}"
    root.config(bg=hex_color)
    lbl.config(text=hex_color)

root = tk.Tk()
root.title("RGB Міксер")
root.geometry("300x260")

scale_r = tk.Scale(root, from_=0, to=255, orient="horizontal", label="Red", command=update_rgb)
scale_r.pack(fill="x", padx=20)

scale_g = tk.Scale(root, from_=0, to=255, orient="horizontal", label="Green", command=update_rgb)
scale_g.pack(fill="x", padx=20)

scale_b = tk.Scale(root, from_=0, to=255, orient="horizontal", label="Blue", command=update_rgb)
scale_b.pack(fill="x", padx=20)

lbl = tk.Label(root, text="#000000", font=("Arial", 12, "bold"))
lbl.pack(pady=10)

root.mainloop()
