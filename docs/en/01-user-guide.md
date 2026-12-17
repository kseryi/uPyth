# User guide

## 1. The window

- **Left** — block palette by category: start, output, input, variables, data structures, loops, logic, math, functions, boards, libraries.
- **Center** — the block workspace.
- **Right** — Python code (editor) and the run log. The lesson theory panel can also open on the right.
- **Top bar** — project menu, language selector, help, lessons, run buttons.

Dividers between panels can be dragged. In a narrow window the code panel keeps a minimum height so the code stays readable.

## 2. Blocks and code

- Drag a block onto the workspace — code appears automatically.
- Edit the code and press Enter — the blocks are rebuilt.
- A construct the blocks do not recognize becomes a grey placeholder block; the code is kept unchanged.
- Some blocks have a variable number of inputs (e.g. `print` with several arguments) — change them with the mutator (gear icon).
- For loops there are `for _ in range(n)`, `for i in range(…)` and `range` blocks with one, two and three arguments.
- **Comments.** A `# …` line in the code is attached to the next block as its comment (a “?” icon on the block) and is written back above the command. Comments are saved with the project. A trailing comment on a code line is moved above the command. The “Program start” block is a separate block.

## 3. Choosing a board

The board determines which pins, libraries and blocks are available.

| Board | Notes |
|-------|-------|
| Raspberry Pi Pico / Pico W | The variant (Pico or Pico W) is detected automatically. Some lessons require Pico W (Wi-Fi) — the tile carries a label. |
| ESP32 | Wi-Fi, Bluetooth, more pins. |
| ESP8266 (NodeMCU, D1 mini) | Pins 0–5, 12–16, ADC A0. GPIO 6–11 are used by flash. |
| ESP-01 | Only GPIO0 and GPIO2; libraries DHT, DS18B20 and webserver. |

One board is active at a time. Changing the board rebuilds the code for it. A saved project records its board, so it opens with the right one.

**Pinout.** Click the board picture in the board panel to open its pin diagram. The window lets you switch between boards (Pico, Pico W, Pico 2, Pico 2 W, ESP32 38 and 30 pin, ESP8266 NodeMCU, ESP-01 — also with the ← → keys), change the background (standard, light), print the diagram or save it as a PDF.

## 4. Connecting and running

1. Connect the board with a USB cable (it must carry data, not only power).
2. Press "Connect board" and choose the port in the browser dialog.
3. Run code on the board; the log shows output and errors.
4. The file panel lets you browse and upload files to the board.

If the port is "already open", close other programs (Thonny, serial monitors) and replug the cable.

Flashing MicroPython: see [Boards and flashing](02-boards-and-flashing.md).

## 5. Libraries

Libraries are enabled manually in the "Libraries" category or automatically from `import` in code.
Available: I²C, NeoPixel, displays (SSD1306, ST7789, ILI9341, LCD1602), sensors (DHT, DS18B20, BH1750, BMP280, MPU6050, HC-SR04),
motors (servo, stepper, PCA9685, Waveshare Motor Driver), networking (urequests, umqtt, webserver, aioble), asyncio, SD card.
If the selected board does not support a library, the app warns you.
Library files are bundled (`libraries/` folder) and uploaded to the board without internet.

## 6. Projects

- **New project** creates an empty project named “Project N” (rename it in “My projects”). The lesson, theory, selected libraries and modules start clean, and the previous project stays in the list.
- **🗂 My projects** (next to “Lessons”) lists the projects saved automatically in this browser’s memory. After closing the tab or the browser, or a power cut, open the app, click “My projects” and carry on. You can open, rename or delete a project, or “Clear all”.
- A lesson from the catalog and an `.xml` file open as separate projects; the next lesson replaces the previous one only if that one was not changed.
- Marks: “⚠ not saved to a file”, “⚠ changed after export”, “✓ saved to a file”. At most 121 projects without an up-to-date file are allowed (121 projects in total). The list is sorted by modification date: a project you change moves to the top — a reminder to save your work (“Save .xml” or “Save lesson (ZIP)”).
- **Note:** projects live only in this browser on this computer. Clearing site data, a private window or another computer means no projects. A file is the real backup.

- **Save / open** — an `.xml` file with blocks and the board mark. A file without a board mark opens on any board.
- **New project** clears everything: lesson, theory, selected libraries and modules. Autosave restores state after a page reload.
- **SVG** — the script as an image (plain or with text converted to outlines).
- **PNG** — Turtle drawing and Tkinter windows (with XY axes).
- Full-screen mode for Turtle and Tkinter.

## 7. Lessons

The "Lessons" button opens a window with categories. Each category shows one row of tiles; the "⋯" button expands all.
Board categories show the matching board on their tiles.
A lesson opens blocks and a theory panel. "Save PDF" exports the theory as PDF (A4, 2 cm margins), named after the lesson.

Draft lessons are hidden; teachers can reveal them by adding `?drafts=1` to the address — see the [Teacher guide](03-teacher-guide.md).

## 8. Common problems

| Problem | What to do |
|---------|------------|
| No connect button | Use Chrome or Edge and `https://` or `localhost`. |
| Port does not appear | Use a data USB cable, another port, install CH340/CP210x driver. |
| Board unresponsive after flashing | Unplug and replug, press EN/RESET. |
| Code does not become blocks | The spot became a grey block — that is allowed; check the syntax. |
| Lessons do not show | Run through a server, not `file://`. |

## Tkinter module

Enable the “Tkinter” extension and code with `import tkinter as tk` runs right in the browser: the window appears in the output panel, and `eval()` is available in programs with a window.

Supported: Tk, Toplevel, Label, Button, Entry, Text, Checkbutton, Radiobutton, Listbox, Scale, Spinbox, Frame, LabelFrame, Canvas, Scrollbar, Menu/Menubutton/OptionMenu, PanedWindow, Message, ttk (Combobox, Notebook, Treeview, Progressbar, Separator, Sizegrip), PhotoImage, messagebox, simpledialog, filedialog, colorchooser; pack/grid/place layout; bind, after, StringVar/IntVar etc.

Limits: `PhotoImage(file=...)` (no file system — use `data=`), `Canvas.create_window`, embedded windows and images in Text, `ttk.Style` (accepted but does not change the look).
