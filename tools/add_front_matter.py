#!/usr/bin/env python3
"""Add Jekyll front matter to lessons/lesson_NN.md and regenerate _data/lessons.yml."""
import re, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
entries = []
for f in sorted((root / "lessons").glob("lesson_[0-9][0-9].md")):
    text = f.read_text(encoding="utf-8")
    num = int(f.stem.split("_")[1])
    m = re.search(r"^# Lesson #?\d+:\s*(.+)$", text, re.M)
    topic = m.group(1).strip() if m else f.stem
    if not text.startswith("---\nlayout:"):
        title = f"Lesson {num}: {topic}".replace('"', '\\"')
        text = f'---\nlayout: default\ntitle: "{title}"\nlesson: {num}\n---\n\n' + text
        f.write_text(text, encoding="utf-8")
    entries.append((num, topic, f.stem))

out = []
for num, topic, stem in entries:
    out.append(f'- num: {num}\n  title: "{topic.replace(chr(34), chr(92)+chr(34))}"\n  url: /lessons/{stem}.html\n')
(root / "_data" / "lessons.yml").write_text("".join(out), encoding="utf-8")
print(len(entries), "lessons")
