"""DIYAN idle motion from his own face photo, made with LivePortrait (MIT; InsightFace detector = non-commercial use only,
fine for the free DIYAN app). Run from inside a LivePortrait checkout:  python motion.py <face.jpg> <outdir>
Every clip starts and ends on the neutral face, so the app can cross-fade between the still photo and the clips."""
import sys, os, math, types, json
sys.path.insert(0, os.getcwd())   # run from inside the LivePortrait checkout
sys.modules.setdefault("gradio", types.SimpleNamespace(Error=Exception, Info=print, update=lambda **k: k))
import numpy as np, cv2, torch
from src.gradio_pipeline import GradioPipeline
from src.config.crop_config import CropConfig
from src.config.argument_config import ArgumentConfig
from src.config.inference_config import InferenceConfig
from src.utils.camera import get_rotation_matrix

SRC, OUT = sys.argv[1], sys.argv[2]
FPS = 24
os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(os.cpu_count() or 4)

def fields(cls, d): return cls(**{k: v for k, v in d.items() if hasattr(cls, k)})
args = ArgumentConfig(); args.flag_force_cpu = True; args.flag_use_half_precision = False
pipe = GradioPipeline(inference_cfg=fields(InferenceConfig, args.__dict__), crop_cfg=fields(CropConfig, args.__dict__), args=args)
SCALE = 2.3
eye0, lip0 = pipe.init_retargeting_image(SCALE, 0.0, 0.0, SRC)

# Crop, features and keypoints are the same for every frame: work them out once, only the head rotation changes.
base = pipe.prepare_retargeting_image(SRC, 0.0, 0.0, 0.0, SCALE, flag_do_crop=True)
f_s, x_s, R_s, _, info, lmk, M, mask, img = base
orig_prepare = pipe.prepare_retargeting_image
def cached_prepare(input_image, dp, dy, dr, scale, flag_do_crop=True):
    R_d = get_rotation_matrix(info['pitch'] + dp, info['yaw'] + dy, info['roll'] + dr)
    x_info = {k: (v.clone() if torch.is_tensor(v) else v) for k, v in info.items()}
    return f_s, x_s, R_s, R_d, x_info, lmk, M, mask, img
pipe.prepare_retargeting_image = cached_prepare

KEYS = ["pitch", "yaw", "roll", "mov_y", "smile", "wink", "eyebrow", "gx", "gy", "grin"]
def frame(p):
    q = {k: float(p.get(k, 0.0)) for k in KEYS}
    _, full = pipe.execute_image_retargeting(
        eye0, lip0, q["pitch"], q["yaw"], q["roll"], 0.0, q["mov_y"], 1.0,
        0.0, 0.0, q["grin"], 0.0, q["smile"], q["wink"], q["eyebrow"], q["gx"], q["gy"], SRC, SCALE, True, True)
    return cv2.cvtColor(full, cv2.COLOR_RGB2BGR)

def ease(a): return 0.5 - 0.5 * math.cos(math.pi * a)
def track(keys, t):
    """keys = [(sec, {params})]: smooth (cosine) blend between key poses."""
    for (t0, p0), (t1, p1) in zip(keys, keys[1:]):
        if t0 <= t <= t1:
            a = ease((t - t0) / max(1e-6, t1 - t0))
            return {k: p0.get(k, 0) + (p1.get(k, 0) - p0.get(k, 0)) * a for k in KEYS}
    return dict(keys[-1][1])

GAZE = float(os.environ.get("GAZE_K", "0.8"))   # sign checked on the gaze test: + keeps the eyes on the viewer   # eyes counter-turn so he keeps looking at the viewer
def look(p):
    p = dict(p); p["gx"] = p.get("gx", 0) + GAZE * p.get("yaw", 0); return p

CLIPS = {
  # "somebody is there waiting for our command": half right, back to us with a smile, half left, back, smile
  "idle": (8.0, True, [(0, {}), (1.3, look({"yaw": 9, "pitch": -1, "smile": 0.2})), (2.3, look({"yaw": 9, "pitch": -1, "smile": 0.3})),
                       (3.4, {"smile": 0.6, "pitch": 1}), (4.6, look({"yaw": -9, "pitch": -1, "smile": 0.3})),
                       (5.6, look({"yaw": -9, "smile": 0.3})), (6.7, {"smile": 0.55, "pitch": 1}), (8.0, {})]),
  # funny faces for when nobody has used DIYAN for a while
  "brow":  (2.6, False, [(0, {}), (0.7, {"eyebrow": 30, "roll": 7, "smile": 0.45, "gy": 8}), (1.7, {"eyebrow": 30, "roll": 7, "smile": 0.6, "gy": 8}), (2.6, {})]),
  "wink":  (2.4, False, [(0, {}), (0.6, {"smile": 0.7, "roll": -4}), (0.9, {"smile": 0.8, "roll": -4, "wink": 24}), (1.4, {"smile": 0.8, "roll": -4, "wink": 24}),
                         (1.7, {"smile": 0.7, "roll": -4}), (2.4, {})]),
  "tilt":  (2.8, False, [(0, {}), (0.8, {"roll": -11, "pitch": -4, "gy": 10, "eyebrow": 10, "smile": 0.25}), (1.9, {"roll": -11, "pitch": -4, "gy": 10, "eyebrow": 10, "smile": 0.45}), (2.8, {})]),
  "grin":  (2.6, False, [(0, {}), (0.6, {"smile": 1.0, "grin": 8}), (1.0, look({"smile": 1.0, "grin": 8, "yaw": 5})), (1.4, look({"smile": 1.0, "grin": 8, "yaw": -5})),
                         (1.8, {"smile": 1.0, "grin": 8}), (2.6, {})]),
}
only = set(filter(None, os.environ.get("CLIPS", "").split(",")))
meta = {}
for name, (dur, breathe, keys) in CLIPS.items():
    if only and name not in only: continue
    d = os.path.join(OUT, name); os.makedirs(d, exist_ok=True)
    n = int(round(dur * FPS))
    for i in range(n):
        t = i / FPS; p = track(keys, t)
        if breathe:   # slow breathing, two breaths per loop, zero at the loop seam
            p["mov_y"] = p.get("mov_y", 0) + 0.006 * math.sin(2 * math.pi * t / (dur / 2))
            p["pitch"] = p.get("pitch", 0) + 0.5 * math.sin(2 * math.pi * t / (dur / 2))
        cv2.imwrite(os.path.join(d, "%04d.png" % i), frame(p))
        if i % 24 == 0: print(name, i, "/", n, flush=True)
    meta[name] = {"frames": n, "fps": FPS, "loop": breathe}
# gaze test: which way the eyes must move to keep looking at the viewer when the head turns
gt = os.path.join(OUT, "gaze_test"); os.makedirs(gt, exist_ok=True)
for gx in (-10, 0, 10):
    cv2.imwrite(os.path.join(gt, "yaw12_gx%+d.png" % gx), frame({"yaw": 12, "gx": gx}))
cv2.imwrite(os.path.join(OUT, "neutral.png"), frame({}))
json.dump(meta, open(os.path.join(OUT, "meta.json"), "w"), indent=1)
print("done", meta)
