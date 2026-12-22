# Eye-only retargeting of DIYAN's straight face with LivePortrait (CPU): eye-open ratios from his own down to closed.
import sys, os, time, cv2, numpy as np, torch
T0 = time.time(); P = lambda *a: print(f'[{time.time()-T0:6.1f}s]', *a, flush=True)
torch.set_num_threads(4)
os.chdir('LivePortrait'); sys.path.insert(0, '.')
from src.config.inference_config import InferenceConfig
from src.config.crop_config import CropConfig
from src.live_portrait_wrapper import LivePortraitWrapper
from src.utils.cropper import Cropper
from src.utils.crop import prepare_paste_back, paste_back
from src.utils.retargeting_utils import calc_eye_close_ratio
inf = InferenceConfig(); crop = CropConfig()
if hasattr(crop, 'scale'): crop.scale = 1.8          # tighter crop: more pixels on his eyes
for o in (inf, crop):
    if hasattr(o, 'flag_force_cpu'): o.flag_force_cpu = True
P('config', getattr(inf,'flag_force_cpu',None), getattr(inf,'device_id',None))
w = LivePortraitWrapper(inference_cfg=inf); P('wrapper ok', getattr(w,'device',None)); cr = Cropper(crop_cfg=crop); P('cropper ok')
img = cv2.cvtColor(cv2.imread('../blink_lp/open.png'), cv2.COLOR_BGR2RGB)
ci = cr.crop_source_image(img, crop); P('cropped')
lmk = ci['lmk_crop']; I_s = w.prepare_source(ci['img_crop_256x256'])
x_s_info = w.get_kp_info(I_s); f_s = w.extract_feature_3d(I_s); x_s = w.transform_keypoint(x_s_info)
er = calc_eye_close_ratio(lmk[None]); s0 = float(np.mean(er)); print('source eye ratio', er, s0)
mask = prepare_paste_back(inf.mask_crop, ci['M_c2o'], dsize=(img.shape[1], img.shape[0]))
os.makedirs('../blink_lp/out', exist_ok=True)
for i, f in enumerate((2.4, 2.0, 1.7, 1.45, 1.25, 1.05, 0.88, 0.72, 0.6, 0.5, 0.42, 0.34)):
    if os.path.exists(f'../blink_lp/out/eye_{i:02d}.png'): continue      # done in an earlier attempt
    with torch.no_grad():
        ratio = w.calc_combined_eye_ratio([[s0 * f]], lmk)
        x_d = w.stitching(x_s, x_s + w.retarget_eye(x_s, ratio))
        out = w.parse_output(w.warp_decode(f_s, x_s, x_d)['out'])[0]
    full = paste_back(out, ci['M_c2o'], img, mask)
    cv2.imwrite(f'../blink_lp/out/eye_{i:02d}.png', cv2.cvtColor(full, cv2.COLOR_RGB2BGR)); P('frame', i, f)
