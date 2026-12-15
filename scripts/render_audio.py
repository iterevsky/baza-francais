"""Optional maintainer tool. Render authored French prompts in a new folder, offline.

See notes/audio-sources.md. There is no capture, speech recognition or network I/O.
Use Node to read the same local catalogue as the app. No learner inputs are read.
"""
import os
import sys

# No init-time telemetry: set the environment flag before importing native code.
if "onnxruntime" in sys.modules:
    raise RuntimeError("Run as a separate process in an offline environment")
os.environ["ORT_DISABLE_TELEMETRY"] = "1"

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import subprocess

import numpy as np
import onnxruntime as ort
ort.disable_telemetry_events()
from piper import PiperVoice, SynthesisConfig
from piper.config import PiperConfig

ROOT = Path(__file__).resolve().parents[1]
RATE = 22050
MODEL_SHA256 = {
    "siwis": (
        "b1d946fd68d0347155fa59bce0a018924abbef3c1561181db45ca463d83963ef",
        "3b3efdbcdcae930c40d8255527170ec5c87bf05e510b67f53d75fd028df40f43",
    ),
    "upmc": (
        "5fb1f33170653efe62f5d209d7c89743c5402e24e6010cb0b66cd39ec836e315",
        "ee6df9a4ee72b042c0f8dc666bf3045c8a0c126c71b7bc5e45d2c61bcbdf8954",
    ),
}
REPLY = {"which", "near", "point", "dayAfter"}


def load_voice(folder, name):
    model = folder / f"fr_FR-{name}-medium.onnx"
    config = model.with_suffix(".onnx.json")
    for path, expected in zip([model, config], MODEL_SHA256[name]):
        if sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError(f"Unknown voice file: {path.name}")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    ort.set_seed(2525)
    return PiperVoice(
        config=PiperConfig.from_dict(json.loads(config.read_text(encoding="utf-8"))),
        session=ort.InferenceSession(str(model), sess_options=options,
                                     providers=["CPUExecutionProvider"]),
    )


def catalogue():
    js = """import {audioCatalog} from './docs/js/content.js';
             const pairs = Object.entries(audioCatalog).map(([id,a])=>[id,a.fr]);
             process.stdout.write(JSON.stringify(Object.fromEntries(pairs)));"""
    clips = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", js], cwd=ROOT))
    if len(clips) != 19 or not REPLY.issubset(clips):
        raise ValueError("Check spoken roles and credits before changing the v0.1.0 catalogue")
    for key, text in clips.items():
        if not re.fullmatch(r"[a-zA-Z0-9_-]+", key) or not text.strip():
            raise ValueError(f"Bad clip ID or text: {key}")
    return clips


def prepare(x):
    # Preserve weak consonants and keep short unvoiced margins for mobile playback.
    e = np.convolve(x*x, np.ones(120)/120, mode="same")
    ix = np.flatnonzero(e > 1e-4)
    if len(ix) < 1500:
        raise ValueError("No usable speech")
    x = x[max(0, ix[0]-2500):ix[-1]+3307].copy()
    x[:900] *= np.linspace(0, 1, 900)
    x[-1550:] *= np.linspace(1, 0, 1550)
    # Match the active (not silent) part. A soft knee only affects large peaks.
    x *= (10 ** (-18.6 / 20)) / np.sqrt(np.mean(e[ix]))
    a = np.abs(x)
    hot = a > 0.59
    x[hot] = np.sign(x[hot]) * (0.59 + .13 * np.tanh((a[hot]-.59)/.13))
    return np.asarray(x, dtype="<f4")


def encode(path, samples, name):
    source = ("SIWIS (CC BY 4.0)" if name == "siwis" else "UPMC Pierre (CC BY-SA 4.0)")
    args = ["ffmpeg", "-protocol_whitelist", "file,pipe", "-nostdin", "-v", "error", "-n", "-f", "f32le", "-ac", "1",
            "-ar", str(RATE), "-i", "pipe:0", "-map_metadata", "-1", "-c:a", "libmp3lame",
            "-b:a", "96k", "-write_xing", "1", "-id3v2_version", "3",
            "-metadata", f"comment=Synthetic: Piper fr_FR-{name}-medium / {source}. See CREDITS.txt.",
            str(path)]
    subprocess.run(args, input=samples.tobytes(), check=True)
    raw = subprocess.check_output(["ffmpeg", "-protocol_whitelist", "file,pipe", "-v", "error", "-xerror", "-i", str(path),
                                   "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"])
    decoded = np.frombuffer(raw, dtype="<f4")
    duration = len(decoded)/RATE
    peak = 20*np.log10(max(np.max(np.abs(decoded)), 1e-12))
    rms = 10*np.log10(max(np.mean(decoded**2), 1e-12))
    if not (.45 <= duration <= 4 and -12 < peak < -.5 and -30 < rms < -14):
        raise ValueError(f"Check level and duration: {path.name}")
    print(f"{path.stem:14} {duration:.3f}s  peak {peak:5.1f} dBFS  RMS {rms:5.1f} dBFS")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("models", type=Path, help="Directory of checksum-matched local voices")
    ap.add_argument("output", type=Path, help="New directory; existing paths are never overwritten")
    args = ap.parse_args()
    clips = catalogue()
    args.output.mkdir(exist_ok=False, parents=True)
    for name in ("siwis", "upmc"):
        voice = load_voice(args.models, name)
        for key, text in clips.items():
            if (key in REPLY) != (name == "upmc"):
                continue
            if name == "siwis":
                cfg = SynthesisConfig(speaker_id=0, length_scale=1.06,
                                      noise_scale=.44, noise_w_scale=.23)
            else:
                cfg = SynthesisConfig(speaker_id=1, length_scale=1.05,
                                      noise_scale=.48, noise_w_scale=.34)
            chunks = list(voice.synthesize(text, cfg))
            if not chunks or any(c.sample_rate != RATE for c in chunks):
                raise ValueError(f"Check voice and text: {key}")
            audio = np.concatenate([chunk.audio_float_array for chunk in chunks])
            encode(args.output / f"{key}.mp3", prepare(audio), name)
    shutil.copyfile(ROOT / "docs/audio/CREDITS.txt", args.output / "CREDITS.txt")


if __name__ == "__main__":
    main()
