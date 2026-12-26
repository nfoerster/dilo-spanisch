"""Private Windows helper for the bundled whisper.cpp b5907 CUDA build.

The model is shared across consecutive requests. Native decoding state, prompt and audio
are allocated per request. No listener, disk cache, diagnostics or microphone access.
API definitions: https://github.com/ggml-org/whisper.cpp/blob/b5907/include/whisper.h
"""
import ctypes as C
import hashlib
import json
import os
from pathlib import Path
import struct
import sys

# Keep the layout specific to the installed x64 build. Never try a different ABI.
ROOT = Path(os.environ.get("LOCALAPPDATA", ".")) / "Dilo"
GPU = ROOT / "whisper-gpu-b5907"
MODEL = ROOT / "whisper" / "ggml-small-q5_1.bin"
BUILD = "c7d9775804955884e1a12bb2cdefb92d66150e5ddd15fee9d665737cc380c842"
I, F, B, P, S, Z = C.c_int, C.c_float, C.c_bool, C.c_void_p, C.c_char_p, C.c_size_t


def fields(*groups):
    return [(name, kind) for kind, names in groups for name in names.split()]


class Context(C.Structure):
    _fields_ = fields((B, "use_gpu flash"), (I, "device"), (B, "dtw"), (I, "preset layers"),
                      (Z, "head_count"), (P, "heads"), (Z, "workspace"))


class Decode(C.Structure):
    # Nested numeric groups have the same alignment as their constituent types.
    _fields_ = fields(
        (I, "strategy threads context offset duration"),
        (B, "translate no_context no_timestamps single special progress realtime timestamps tokens"),
        (F, "word_threshold sum_threshold"), (I, "max_length"), (B, "split"), (I, "max_tokens"),
        (B, "debug"), (I, "audio_context"), (B, "diarize"),
        (S, "suppress prompt"), (B, "carry"), (P, "prompt_tokens"), (I, "prompt_count"),
        (S, "language"), (B, "detect suppress_blank suppress_non_speech"),
        (F, "temperature initial_ts length_penalty increment entropy logprob silence"),
        (I, "best_of beams"), (F, "patience"),
        (P, "segment segment_data advance advance_data begin begin_data abort abort_data filter filter_data rules"),
        (Z, "rule_count rule_index"), (F, "penalty"), (B, "vad"), (S, "vad_model"),
        (F, "threshold"), (I, "speech_ms silence_ms"), (F, "max_s"), (I, "pad_ms"), (F, "overlap"))


def api(library, name, result, *args):
    fn = getattr(library, name)
    fn.argtypes, fn.restype = list(args), result
    return fn


class Recognizer:
    def __init__(self):
        dll = GPU / "whisper.dll"
        if os.name != "nt" or C.sizeof(P) != 8 or hashlib.sha256(dll.read_bytes()).hexdigest() != BUILD:
            raise RuntimeError("Unsupported Whisper runtime")
        self.directory = os.add_dll_directory(str(GPU))
        self.backend = C.CDLL(str(GPU / "ggml.dll"))
        # Load the CUDA backend with its own DLL directory in scope. ggml's
        # native plugin loader otherwise searches the Python executable folder.
        self.cuda = C.CDLL(str(GPU / "ggml-cuda.dll"))
        load = api(self.backend, "ggml_backend_load", P, S)
        for name in ("ggml-cpu-x64.dll", "ggml-cuda.dll"):
            if not load(str(GPU / name).encode()):
                raise RuntimeError("Whisper backend")
        lib = self.library = C.CDLL(str(dll))
        self.destroy = api(lib, "whisper_free", None, P)
        self.init_state = api(lib, "whisper_init_state", P, P)
        self.free_state = api(lib, "whisper_free_state", None, P)
        self.options = api(lib, "whisper_full_default_params", Decode, I)
        self.run = api(lib, "whisper_full_with_state", I, P, P, Decode, C.POINTER(F), I)
        self.count = api(lib, "whisper_full_n_segments_from_state", I, P)
        self.segment = api(lib, "whisper_full_get_segment_text_from_state", S, P, I)
        self.language_id = api(lib, "whisper_full_lang_id_from_state", I, P)
        self.language_code = api(lib, "whisper_lang_str", S, I)
        config = api(lib, "whisper_context_default_params", Context)()
        config.use_gpu = config.flash = True
        init = api(lib, "whisper_init_from_file_with_params_no_state", P, S, Context)
        self.model = init(str(MODEL).encode(), config)
        if not self.model:
            raise RuntimeError("Whisper model")

    def read(self, pcm, language, prompt):
        if language not in {"es", "de", "auto"} or not isinstance(prompt, str) or len(prompt) > 1024:
            raise ValueError("Invalid request")
        # Match the CLI's short-utterance padding and signed 16-bit mono conversion.
        count = len(pcm) // 2
        samples = (F * (2400 + count + 7040))()
        for i, sample in enumerate(memoryview(pcm).cast("h"), 2400):
            samples[i] = sample / 32768.0
        params = self.options(0)
        params.strategy = 1  # beam search, same as the installed CLI with -bs 2
        params.threads = max(1, min(8, (os.cpu_count() or 8) - 1))
        params.best_of, params.beams = 1, 2
        params.language, params.prompt = language.encode(), prompt.encode()
        params.no_context, params.no_timestamps, params.carry = True, True, False
        params.special = params.progress = params.realtime = params.timestamps = False
        params.increment = 0.0
        state = self.init_state(self.model)
        if not state:
            raise RuntimeError("Whisper state")
        try:
            if self.run(self.model, state, params, samples, len(samples)) != 0:
                raise RuntimeError("Whisper decode")
            detected = self.language_code(self.language_id(state)) if language == "auto" else None
            value = " ".join(self.segment(state, i).decode("utf-8", "replace") for i in range(self.count(state)))
            return value, detected.decode("ascii") if detected else language
        finally:
            self.free_state(state)

    def close(self):
        if self.model:
            self.destroy(self.model)
            self.model = None


def serve():
    source = sys.stdin.buffer
    recognizer = Recognizer()
    try:
        while header := source.read(8):
            size, length = struct.unpack("<II", header)
            if not (0 < size <= 4096 and 0 < length <= 480000 and length % 2 == 0):
                return
            language, prompt = json.loads(source.read(size))
            audio = source.read(length)
            if len(audio) != length:
                return
            result = recognizer.read(audio, language, prompt)
            print(json.dumps(result, ensure_ascii=True), flush=True)
            del audio, result
    finally:
        recognizer.close()


if __name__ == "__main__":
    serve()
