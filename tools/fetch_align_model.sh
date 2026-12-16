#!/usr/bin/env bash
# Japanese hiragana wav2vec2 CTC (ONNX) used by align_words.py -> work/models/ja-hiragana/
set -euo pipefail
cd "$(dirname "$0")/.."
d=work/models/ja-hiragana; mkdir -p $d
for f in vocab.json preprocessor_config.json; do
  [ -s $d/$f ] || { curl -fL -o $d/$f.part https://huggingface.co/juujika/wav2vec2-japanese-hiragana-onnx/resolve/main/$f &&
    python3 -c "import json,sys; json.load(open(sys.argv[1]))" $d/$f.part && mv $d/$f.part $d/$f; }
done
# onnx/model.onnx (317 MB); -C - resumes an interrupted download
[ "$(wc -c < $d/model.onnx 2>/dev/null || echo 0)" = 317452740 ] ||
  curl -fL -C - --retry 5 -o $d/model.onnx https://huggingface.co/juujika/wav2vec2-japanese-hiragana-onnx/resolve/main/onnx/model.onnx
