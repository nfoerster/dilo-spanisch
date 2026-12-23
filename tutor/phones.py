"""Two independent speech-to-phone decoders. No transcript or expected answer is an input."""
import json
import math
import os
from pathlib import Path
import sys

ROOT = Path(os.environ.get("LOCALAPPDATA", ".")) / "Dilo" / "aussprache"
LIB = ROOT / "sherpa-2.0.4"
VOICE = ROOT.parent / "stimme" / "lib"
RATE = 16000
SIZES = {"tokens.txt": 203, "encoder.onnx": 26216198, "decoder.onnx": 303119,
         "joiner.onnx": 19987, "model_int8.onnx": 355373822, "vocab.json": 4637}


def available():
    try:
        return (LIB.is_dir() and (VOICE/"onnxruntime").is_dir()
                and all((ROOT/k).stat().st_size == n for k,n in SIZES.items()))
    except OSError:
        return False


def confidence(p):
    # For rejecting weak evidence, never present these values as a learner's grade.
    return max(0, min(100, round(float(p) * 100)))


class Analyzer:
    def __init__(self):
        if not available():
            raise FileNotFoundError("Lautmodelle fehlen")
        for directory in (LIB, VOICE):
            if str(directory) not in sys.path:
                sys.path.insert(0, str(directory))
        import numpy as np
        import onnxruntime as ort
        import sherpa_onnx
        self.np = np
        cfg = ort.SessionOptions()
        cfg.intra_op_num_threads = min(6, max(1, (os.cpu_count() or 4) // 2))
        cfg.inter_op_num_threads = 1
        cfg.log_severity_level = 3
        cfg.add_session_config_entry("session.intra_op.allow_spinning", "0")
        # No GPU contention with the active conversation model.
        self.multi = ort.InferenceSession(str(ROOT/"model_int8.onnx"), cfg, providers=["CPUExecutionProvider"])
        self.symbols = {v:k for k,v in json.loads((ROOT/"vocab.json").read_text("utf-8")).items()}
        if len(self.symbols) != 392 or self.symbols.get(0) != "<pad>":
            raise ValueError("Unbekanntes Lautinventar")
        self.spanish = sherpa_onnx.OnlineRecognizer.from_transducer(
            tokens=str(ROOT/"tokens.txt"), encoder=str(ROOT/"encoder.onnx"),
            decoder=str(ROOT/"decoder.onnx"), joiner=str(ROOT/"joiner.onnx"),
            sample_rate=RATE, feature_dim=80, enable_endpoint_detection=False,
            decoding_method="greedy_search", temperature_scale=1.0, num_threads=2, provider="cpu")

    def ctc(self, x):
        np = self.np
        lead = 2300
        y = np.pad(x, (lead, 3700))
        y = (y-y.mean()) / np.sqrt(y.var()+1e-7)
        logits = self.multi.run(None, {"input_values": y[None,:]})[0][0]
        if not np.all(np.isfinite(logits)):
            return []
        best = np.argmax(logits, axis=1)
        p = np.exp(logits - logits.max(axis=1, keepdims=True))
        p /= p.sum(axis=1, keepdims=True)
        out = []
        # Peak posterior within each run. Frame centres are only approximate word anchors.
        i = 0
        while i < len(best):
            label = int(best[i])
            j = i + 1
            while j < len(best) and best[j] == label:
                j += 1
            if label >= 4:
                idx = i + int(np.argmax(p[i:j, label]))
                ms = max(0, min(round(len(x)*1000/RATE), round(20*idx+12.5-lead*1000/RATE)))
                out.append([self.symbols[label], confidence(p[idx,label]), ms])
            i = j
        return out

    def zipformer(self, x):
        # The streaming decoder has a variable prediction delay. Do not cut clips at its timestamps.
        stream = self.spanish.create_stream()
        stream.accept_waveform(RATE, self.np.pad(x, (4800, 11520)))
        stream.input_finished()
        while self.spanish.is_ready(stream):
            self.spanish.decode_stream(stream)
        result = self.spanish.get_result_all(stream)
        return [[t,confidence(math.exp(min(0,lp)))]
                for t,lp in zip(result.tokens,result.ys_probs) if t not in ("<eps>", "<UNK>", "#0")]

    @staticmethod
    def consensus(paths):
        # Prefer repeated phone sequences. Average confidence only for identical sequences.
        groups = {}
        for path in paths:
            if path:
                groups.setdefault(tuple(p[0] for p in path), []).append(path)
        if not groups:
            return []
        def quality(group):
            mean = sum(t[1] for row in group for t in row)/len(group)
            return (len(group), mean/len(group[0])**.75)
        agreed = max(groups.values(), key=quality)
        return [[first[0],round(sum(t[1] for t in col)/len(col)),*first[2:]]
                for first,col in zip(agreed[0],zip(*agreed))]

    def decode(self, x, unit):
        # End-to-end phone decoders are sensitive to the length of silence, especially for
        # a single syllable. Stabilize the boundaries without telling either model the word.
        np = self.np
        absolute = np.abs(x)
        edges = np.flatnonzero(absolute > max(.001, float(np.max(absolute)) * .006))
        if not len(edges):
            return {"ctc": [], "es": []}
        # Only trim near-silence. Keep a little original signal to preserve soft consonants.
        begin = max(0, int(edges[0])-800)
        end = min(len(x), int(edges[-1])+801)
        body = x[begin:end]
        left, right = int(edges[0])-begin, end-int(edges[-1])-1
        def padded(ms):
            return np.pad(body, (ms*16-left, 180*16-right))
        # Only the Spanish streaming path needs multiple passes on a sentence. Keep
        # the multilingual path on the original timeline for replay of individual words.
        short = len(body) <= 3*RATE
        offsets = (110,145,180) if short else (180,)
        es = self.consensus([self.zipformer(padded(ms)) for ms in offsets])
        if unit and short:
            ctc = self.consensus([self.ctc(padded(ms)) for ms in (175,205,235)])
        else:
            ctc = self.ctc(x)
        return {"ctc": ctc, "es": es}

    def read(self, pcm, *, unit=False):
        if not 3200 <= len(pcm) <= 480000 or len(pcm) % 2:
            raise ValueError("Audio")
        x = self.np.frombuffer(pcm, "<i2").astype("float32") / 32768
        return self.decode(x,unit)
