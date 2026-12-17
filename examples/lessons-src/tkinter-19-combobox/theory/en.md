# The Combobox drop-down list and a dictionary

When there are many options, radiobuttons fill the whole screen. A **drop-down list** (Combobox) shows one item and hides the rest until it is opened. We also meet a **dictionary** — a handy “reference book” in the program’s memory.

## What we will build

A window “Міста України” (Cities of Ukraine) with a drop-down list of cities (“Київ”, “Львів”, “Дніпро”, “Одеса”), a “Дізнатися більше” (Learn more) button and a label. We choose a city, press the button, and a short description of the city with its postal code appears below it.

![The opened list of cities](assets/shot1.png)

**The task:**

- choose a city from a list, typing your own text is not allowed;
- keep the data about the cities in a **dictionary**: “city → description”;
- adding a new city must need only one new entry in the dictionary.

## The idea: Combobox and a dictionary

A **Combobox** lives in the `ttk` submodule (“themed tk” — themed widgets), so it is imported separately: `from tkinter import ttk`. The items are passed as a list `values`; the parameter `state="readonly"` forbids typing your own text, only choosing. The chosen item is returned by `get()`; `current(0)` chooses the first item at the start.

A **dictionary** is a set of “key: value” pairs, like a phone book: by a name (the key) we find a number (the value).

```python
info = {"Київ": "Столиця", "Львів": "Культурна столиця"}
info["Київ"]                                  # "Столиця"
info.get("Одеса", "Оберіть місто зі списку")  # no such key — the fallback value
```

Square brackets `info["Одеса"]` would raise an error for a missing key, while the method `get(key, fallback)` gently returns the fallback. The list of all keys is `info.keys()`, and `list(...)` turns them into an ordinary list for `values`.

## Program

```python
import tkinter as tk
from tkinter import ttk

cities_info = {"Київ": "Столиця України (індекс: 01001)", "Львів": "Культурна столиця (індекс: 79000)", "Дніпро": "Місто на Дніпрі (індекс: 49000)", "Одеса": "Перлина біля моря (індекс: 65000)"}

def show_city():
    city = combo.get()
    lbl.config(text=cities_info.get(city, "Оберіть місто зі списку"))

root = tk.Tk()
root.title("Міста України")
root.geometry("350x200")

combo = ttk.Combobox(root, values=list(cities_info.keys()), state="readonly")
combo.current(0)
combo.pack(pady=15)
tk.Button(root, text="Дізнатися більше", command=show_city).pack(pady=5)
lbl = tk.Label(root, text="", font=("Arial", 11))
lbl.pack(pady=15)

root.mainloop()
```

The chosen city and its description:

![The chosen city and description](assets/shot2.png)

## Code walkthrough

- `from tkinter import ttk` — imports the themed widgets, among them `Combobox`.
- `cities_info = {...}` — the dictionary “city → description”; pairs are written with a colon and separated by commas.
- `list(cities_info.keys())` — the list of keys (city names) for the drop-down list.
- `state="readonly"` — you can only choose from the ready items.
- `combo.current(0)` — the first item is chosen at the start (numbering starts from zero).
- `combo.get()` — which city is chosen now.
- `cities_info.get(city, "…")` — the city’s description or a fallback text if there is no such key.

## Why this way

- **Data separate from code.** Everything about the cities lies in one dictionary. To add a city we touch neither the function nor the widgets.
- **The list is made of the dictionary’s keys.** City names are not written twice, so the list and the dictionary cannot drift apart.
- **`readonly`.** The user cannot enter a city that is not in the dictionary, so there are no spelling errors.

## Common mistakes

- **Forgot `from tkinter import ttk`.** You get `NameError: name 'ttk' is not defined`.
- **Wrote `tk.Combobox`.** `Combobox` exists only in `ttk`, not in `tk`: `AttributeError`.
- **`cities_info[city]` for a missing key.** You get a `KeyError`. The `get` method with a fallback avoids it.
- **Passed the dictionary itself to `values`.** The list of cities becomes “unpredictable”; you need `list(cities_info.keys())`.

## Experiments

- Remove `state="readonly"` and try to type your own city. What does the label show after the button?
- Change `combo.current(0)` to `current(2)`. Which city is chosen at the start?
- Replace the fallback text with “Такого міста немає”. When does it appear?
- Add a fifth city to the dictionary. Did it appear in the list with no other changes?

## Tasks

- **Task 1. New cities.** Add two more cities and their descriptions to the dictionary.
- **Task 2. Countries and capitals.** Create the same program for countries and their capitals: we choose a country and see the capital.
- **Task 3. Choice without a button.** Make the description appear at once when a city is chosen: after creating the list add `combo.bind("<<ComboboxSelected>>", lambda e: show_city())`. The button becomes unnecessary.
- **Task 4. Currencies.** Make a drop-down list of currencies (“USD”, “EUR”, “PLN”) for a converter: a field for the amount in hryvnias, a list of currencies and a label with the result. Keep the rates in a dictionary (for example `{"USD": 41.5, "EUR": 45.0, "PLN": 10.4}`).
- **Task 5 (harder). Two values in a dictionary.** Let the dictionary hold a pair “description” and “population” for each city (for example the value is a list `["Столиця", 2900000]`). Show both values in the label; take them out of the list with the indexes `info[0]` and `info[1]`.

## Summary

`ttk.Combobox` gives a compact choice from a list, and a dictionary stores “key → value” data apart from the code. The `get(key, fallback)` method safely looks a value up.
