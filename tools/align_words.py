#!/usr/bin/env python3
"""Word-level forced alignment of every skit, via sherox (CTC, ONNX).

Usage: tools/align_words.py [--skit 01] [--force | --check]
Needs: _data/transcripts/skitNN.json (source text), mp3/skitNN.mp3, the Japanese hiragana
CTC model in work/models/ja-hiragana (tools/fetch_align_model.sh) and a sherox checkout at
../sherox (python deps: see tools/requirements.txt).

Writes _data/dialogue/skitNN.json, which _includes/dialogue.html renders:
  {"unaligned": n, "lines": [{"speaker": s, "start": t, "chunks": [[text, start, end], ...]}]}
One entry per transcript line; each chunk is a highlight unit (a content word with its
particles/auxiliaries glued on) or an unaligned/punctuation gap (start/end null). Times are
seconds into the original mp3 (it is decoded and resampled here; the served file is untouched).
Transcript lines marked "unconfirmed": true (known not to match the audio) are aligned, so that the
confirmed lines keep their place, but left out of the output, which then has "partial": true so the
page says so. Correct the text and remove the mark to show them.
Existing files are kept unless --force or stale (the transcript text changed). --check only
lists stale/missing skits (no model needed; exit status 1 if any).
"""
import argparse
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT.parent / "sherox"))  # sherox is imported from its checkout

import fugashi  # noqa: E402
import pykakasi  # noqa: E402
import soundfile as sf  # noqa: E402
from scipy.signal import resample_poly  # noqa: E402

MODEL_DIR = ROOT / "work" / "models" / "ja-hiragana"
SRC = ROOT / "_data" / "transcripts"
OUT = ROOT / "_data" / "dialogue"
# Particles / auxiliaries / suffixes are glued to the preceding word so the highlight
# moves per bunsetsu-ish unit instead of flickering through ます, は, か ...
GLUE_POS1 = {"助詞", "助動詞", "接尾辞"}
SKIP_POS1 = {"補助記号", "空白"}

_tagger = fugashi.Tagger()
_kks = pykakasi.kakasi()
_vocab = set(json.loads((MODEL_DIR / "vocab.json").read_text(encoding="utf-8"))) if (MODEL_DIR / "vocab.json").exists() else set()


def kata2hira(s):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)


def num_kana(n):
    """Rough reading of an integer (no counter sound changes); good enough for alignment."""
    d = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"]
    if n == 0:
        return "ぜろ"
    out = ""
    if n >= 10000:  # 万 tier (below 億 is plenty for workplace amounts)
        q, n = divmod(n, 10000)
        out = num_kana(q) + "まん"
        return out + (num_kana(n) if n else "")
    for unit, name in ((1000, "せん"), (100, "ひゃく"), (10, "じゅう")):
        q, n = divmod(n, unit)
        if q:
            out += ("" if q == 1 else d[q]) + name
    return out + d[n]


LETTERS = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (
    "えー びー しー でぃー いー えふ じー えいち あい じぇー けー える えむ えぬ おー ぴー きゅー あーる えす てぃー ゆー ぶい だぶりゅー えっくす わい ぜっと").split()))


def reading(tok):
    """Hiragana reading of a fugashi token."""
    r = tok.feature.kana
    if not r or r == "*":
        s = unicodedata.normalize("NFKC", tok.surface)
        if re.fullmatch(r"[0-9]+", s):
            return num_kana(int(s))
        if re.fullmatch(r"[A-Za-z]+", s):
            return "".join(LETTERS[c.upper()] for c in s)
        r = "".join(x["hira"] for x in _kks.convert(s))
    return kata2hira(r)  # ー stays: the model's vocab has it


def units(text):
    """Split a line into highlight units: [(c0, c1, kana)] with kana joined per unit."""
    # Stage directions such as （電話） or （図面を見ながら） are not spoken: keep them out of the alignment.
    silent = set()
    for m in re.finditer(r"[（(][^）)]*[）)]", text):
        silent.update(range(m.start(), m.end()))
    toks, pos = [], 0
    for t in _tagger(text):
        i = text.find(t.surface, pos)
        if i < 0:
            continue
        pos = i + len(t.surface)
        if t.feature.pos1 in SKIP_POS1 or not t.surface.strip() or i in silent:
            continue
        toks.append((i, pos, t.feature.pos1, reading(t)))
    merged = []  # digit runs (３,０ -> ３０) become one token so they read as one number
    for t in toks:
        if merged and re.fullmatch(r"[0-9]+", unicodedata.normalize("NFKC", text[t[0]:t[1]])) and \
                re.fullmatch(r"[0-9]+", unicodedata.normalize("NFKC", text[merged[-1][0]:merged[-1][1]])) and merged[-1][1] == t[0]:
            m = merged[-1]
            n = int(unicodedata.normalize("NFKC", text[m[0]:t[1]]))
            merged[-1] = (m[0], t[1], m[2], num_kana(n))
        else:
            merged.append(t)
    toks = merged
    out, open_prefix = [], False  # open_prefix: last unit ends in a 接頭辞 (お/ご) awaiting its word
    for c0, c1, pos1, kana in toks:
        if out and (open_prefix or (pos1 in GLUE_POS1 and c0 - out[-1][1] <= 1)):
            p = out[-1]
            out[-1] = (p[0], c1, p[2] + kana)
        else:
            out.append((c0, c1, kana))
        open_prefix = pos1 == "接頭辞"
    return out


def check_vocab(skit, us):
    """Warn about kana the CTC model cannot emit (it would be dropped or shift the alignment)."""
    if not _vocab:
        return
    for c0, c1, kana in us:
        bad = sorted({c for c in kana if c not in _vocab})
        if bad:
            print(f"warn skit{skit}: unit @{c0}-{c1} has chars outside vocab: {''.join(bad)} ({kana})", file=sys.stderr)


def mp3_sha1(path):
    return hashlib.sha1(path.read_bytes()).hexdigest()


def read_audio(path):
    """Decode an mp3 and return 16 kHz mono float32 samples."""
    x, sr = sf.read(str(path), dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    if sr != 16000:
        g = np.gcd(sr, 16000)
        x = resample_poly(x, 16000 // g, sr // g).astype(np.float32)
    return x


def build(lines, per_line, res):
    """Assemble `lines` with chunks covering every character of each text."""
    k, miss, out = 0, 0, []
    for ln, us in zip(lines, per_line):
        text, chunks, cur, first = ln["text"], [], 0, None
        for c0, c1, _ in us:
            r = res[k] if res else None
            k += 1
            ok = r is not None and r.status == "aligned"
            miss += not ok
            if c0 > cur:
                chunks.append([text[cur:c0], None, None])
            s, e = (round(r.start, 3), round(r.end, 3)) if ok else (None, None)
            chunks.append([text[c0:c1], s, e])
            if ok and first is None:
                first = s
            cur = c1
        if cur < len(text):
            chunks.append([text[cur:], None, None])
        row = {"speaker": ln["speaker"], "start": first, "chunks": chunks}
        if ln.get("key"):
            row["key"] = ln["key"]
        out.append(row)
    return out, miss


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skit", help="e.g. 01")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--force", action="store_true")
    mode.add_argument("--check", action="store_true", help="only list stale/missing skits")
    a = ap.parse_args()

    backend = None  # loaded on the first skit that needs it
    total = bad = pending = failed = 0
    files = sorted(SRC.glob("skit*.json"))
    if a.skit:
        files = [f for f in files if f.stem == f"skit{a.skit}"]
        if not files:
            sys.exit(f"error: no transcript for skit {a.skit}")
    for f in files:
        skit = f.stem[4:]
        lines = json.loads(f.read_text(encoding="utf-8"))["lines"]
        shown = [ln for ln in lines if not ln.get("unconfirmed")]
        partial = len(shown) < len(lines)
        out = OUT / f"skit{skit}.json"
        per_line = [units(ln["text"]) for ln in lines]
        state = None
        if not out.exists():
            state = "missing"
        else:
            try:
                old = json.loads(out.read_text(encoding="utf-8"))
                if [("".join(c[0] for c in r["chunks"]), r["speaker"], r.get("key")) for r in old["lines"]] != [(l["text"], l["speaker"], l.get("key") or None) for l in shown]:
                    state = "stale"
                elif bool(old.get("partial")) != partial:
                    state = "stale"
                elif old.get("mp3_sha1") != mp3_sha1(ROOT / "mp3" / f"skit{skit}.mp3"):
                    state = "stale"  # the audio was replaced: old timings no longer fit
            except (ValueError, KeyError, TypeError):
                state = "stale"
        if state is None and not a.force:
            continue
        if a.check:
            pending += 1
            print(f"{state or 'forced'}: skit{skit}")
            continue
        for us in per_line:
            check_vocab(skit, us)
        mp3 = ROOT / "mp3" / f"skit{skit}.mp3"
        if state == "stale":  # never leave timings for old text/audio live while (re)aligning
            out.unlink()
        if backend is None:
            from sherox.alignment import get_backend
            backend = get_backend("ctc", model_dir=str(MODEL_DIR), num_threads=8, language="ja")
        flat = [u for us in per_line for u in us]
        try:
            res = backend.align(read_audio(mp3), 16000, [u[2] for u in flat], "ja")
            assert len(res) == len(flat)
        except Exception as e:  # noqa: BLE001 - keep going, report at the end
            print(f"FAIL skit{skit}: {e}", file=sys.stderr)
            failed += 1
            continue  # a stale output was already removed above
        rows, miss = build(lines, per_line, res)
        rows = [row for ln, row in zip(lines, rows) if not ln.get("unconfirmed")]
        total += len(flat)
        bad += miss
        OUT.mkdir(parents=True, exist_ok=True)
        tmp = out.with_suffix(".tmp")
        head = {"unaligned": miss, "mp3_sha1": mp3_sha1(mp3)}
        if partial:
            head["partial"] = True
        tmp.write_text(json.dumps({**head, "lines": rows}, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        tmp.replace(out)
        print(f"skit{skit}: {len(flat)} units, {miss} unaligned", flush=True)
    if a.check:
        print(f"{pending} skit(s) need alignment")
        sys.exit(1 if pending else 0)
    print(f"done: {total} units, {bad} unaligned")
    if failed:
        sys.exit(f"error: {failed} skit(s) failed to align")


if __name__ == "__main__":
    main()
