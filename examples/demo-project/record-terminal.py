#!/usr/bin/env python3
"""Record a REAL terminal session (pty + pyte screen state -> frames -> mp4).
Commands are typed and genuinely executed; nothing is staged or screenshotted.
Produces rec-parts/part2-terminal.mp4. Also (re)creates index.html via apply-skill.sh."""
import fcntl, os, pty, select, shutil, struct, subprocess, sys, termios, time
from pathlib import Path

import pyte
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
FRAMES = HERE / "rec-parts" / "term-frames"
COLS, ROWS = 118, 30
CELL_W, CELL_H = 11, 22
W, H = COLS * CELL_W, ROWS * CELL_H
FONT = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 16)
COLORS = {
    "black": "#3f4440", "red": "#ff7b72", "green": "#7ee2a0", "yellow": "#e8c873",
    "blue": "#79b8ff", "magenta": "#d2a8ff", "cyan": "#7ee2d0", "white": "#f2f5f0",
    "brightblack": "#8a978c", "brightred": "#ffa198", "brightgreen": "#a5f3c0",
    "brightyellow": "#f9e2af", "brightblue": "#a8d3ff", "brightmagenta": "#e3c8ff",
    "brightcyan": "#a8f0e3", "brightwhite": "#ffffff",
}
DEFAULT_FG, DEFAULT_BG = "#d7ded6", "#0d100e"

# reset to the pre-skill state
shutil.rmtree(HERE / ".copy", ignore_errors=True)
(HERE / "index.html").unlink(missing_ok=True)
FRAMES.mkdir(parents=True, exist_ok=True)
for f in FRAMES.glob("*.png"):
    f.unlink()

master, slave = pty.openpty()
fcntl.ioctl(slave, termios.TIOCSWINSZ, struct.pack("HHHH", ROWS, COLS, 0, 0))
env = dict(os.environ, TERM="xterm-256color")
proc = subprocess.Popen(["zsh", "-f", "-i"], stdin=slave, stdout=slave, stderr=slave,
                        cwd=str(HERE), env=env, close_fds=True)
os.close(slave)
screen = pyte.HistoryScreen(COLS, ROWS, history=400)
stream = pyte.ByteStream(screen)

frame_ticks = []   # (tick, path)
tick = 0
last_render = None

def render():
    global last_render
    img = Image.new("RGB", (W, H), DEFAULT_BG)
    d = ImageDraw.Draw(img)
    snap = []
    for y in range(ROWS):
        row = screen.buffer[y]
        line = []
        for x in range(COLS):
            ch = row[x]
            snap.append((ch.data, ch.fg, ch.bg, ch.bold))
            if ch.data == " ":
                continue
            fg = ch.fg if ch.fg.startswith("#") else COLORS.get(ch.fg, DEFAULT_FG)
            if ch.bg not in ("default", "black") or ch.data != " ":
                pass
            d.text((x * CELL_W + 1, y * CELL_H + 2), ch.data, font=FONT, fill=fg)
            line.append(ch.data)
    key = tuple(snap)
    if key == last_render:
        return False
    last_render = key
    p = FRAMES / f"f-{len(frame_ticks):05d}.png"
    img.save(p)
    frame_ticks.append((tick, p))
    return True

def pump(duration=None, quiet_for=None):
    """Read output for `duration` seconds, or until quiet for `quiet_for` seconds."""
    global tick
    start = time.time()
    last_data = time.time()
    while True:
        now = time.time()
        if duration is not None and now - start >= duration:
            break
        if quiet_for is not None and now - last_data >= quiet_for and now - start > 0.5:
            break
        if quiet_for is None and duration is None:
            break
        r, _, _ = select.select([master], [], [], 0.033)
        tick += 1
        if r:
            try:
                data = os.read(master, 65536)
            except OSError:
                break
            if not data:
                break
            stream.feed(data)
            last_data = time.time()
            render()

def type_cmd(cmd, settle_quiet=1.1, settle_fixed=None):
    for ch in cmd:
        os.write(master, ch.encode())
        time.sleep(0.007)
    os.write(master, b"\r")
    if settle_fixed is not None:
        pump(duration=settle_fixed)
    else:
        pump(quiet_for=settle_quiet)
    render()

try:
    pump(duration=1.0)
    render()
    type_cmd("export PS1='$ '; clear", settle_quiet=0.8)
    type_cmd("echo '=== the instruction ==='")
    pump(duration=0.4); render()
    type_cmd("cat prompt.txt", settle_quiet=1.0)
    type_cmd("echo '=== lint BEFORE (no skill) ==='; node ../../skills/copywise/scripts/copy-lint.mjs before.html --instructions prompt.txt; echo LINT_EXIT=$?", settle_quiet=1.4)
    type_cmd("echo '=== applying the copywise skill ==='; bash apply-skill.sh", settle_fixed=26)
    pump(duration=2.0); render()
finally:
    try:
        os.write(master, b"exit\r")
        pump(duration=1.0)
    except OSError:
        pass
    proc.terminate()

# expand frames to a constant 30fps timeline (preserves real pauses)
expanded = HERE / "rec-parts" / "term-expanded"
expanded.mkdir(exist_ok=True)
for f in expanded.glob("*.png"):
    f.unlink()
out_idx = 0
for i, (t, p) in enumerate(frame_ticks):
    nxt = frame_ticks[i + 1][0] if i + 1 < len(frame_ticks) else t + 30
    for _ in range(max(1, nxt - t)):
        shutil.copy(p, expanded / f"f-{out_idx:05d}.png")
        out_idx += 1
print(f"frames: {len(frame_ticks)} distinct, {out_idx} at 30fps ({out_idx/30:.1f}s)")
r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "30", "-i", str(expanded / "f-%05d.png"),
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
                    str(HERE / "rec-parts" / "part2-terminal.mp4")], capture_output=True, text=True)
print(r.stderr[-1000:] if r.returncode else "part2-terminal.mp4 encoded")
sys.exit(r.returncode)
