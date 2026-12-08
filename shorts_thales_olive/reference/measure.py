# Measure a reference Short (skill F01/F03/F08): edits, camera motion, light, contact sheet.
import cv2, numpy as np, sys, json, os
path, outdir = sys.argv[1], sys.argv[2]; name = os.path.splitext(os.path.basename(path))[0]
cap = cv2.VideoCapture(path); fps = cap.get(cv2.CAP_PROP_FPS)
W, H = 270, 480
prev = None; mad = []; hc = []; motion = []; light = []; thumbs = []; prevh = None; i = 0
while True:
    ok, fr = cap.read()
    if not ok: break
    sm = cv2.resize(fr, (W, H), interpolation=cv2.INTER_AREA); g = cv2.cvtColor(sm, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(sm, cv2.COLOR_BGR2HSV); h = cv2.calcHist([hsv], [0, 1], None, [30, 32], [0, 180, 0, 256]); cv2.normalize(h, h)
    # light: use only the top 60% of frame (captions live lower)
    v = hsv[:int(H*0.6), :, 2] / 255.0; s = hsv[:int(H*0.6), :, 1] / 255.0
    light.append([v.mean()*100, s.mean()*100, (v < 0.35).mean()*100])
    if prev is not None:
        mad.append(float(np.abs(g.astype(float) - prev).mean())); hc.append(float(cv2.compareHist(prevh, h, cv2.HISTCMP_CORREL)))
        p0 = cv2.goodFeaturesToTrack(prev.astype(np.uint8), 200, 0.01, 8)
        sp = np.nan
        if p0 is not None and len(p0) > 12:
            p1, st, _ = cv2.calcOpticalFlowPyrLK(prev.astype(np.uint8), g, p0, None)
            a, b = p0[st == 1], p1[st == 1]
            if len(a) > 10:
                M, inl = cv2.estimateAffinePartial2D(a, b, method=cv2.RANSAC, ransacReprojThreshold=2)
                if M is not None:
                    sc = np.hypot(M[0, 0], M[1, 0]); tx, ty = M[0, 2], M[1, 2]
                    sp = (np.hypot(tx, ty) + abs(sc - 1) * H / 2) / W * 100 * fps  # % frame width per second
        motion.append(sp)
    if i % int(fps / 2) == 0: thumbs.append(cv2.resize(fr, (135, 240), interpolation=cv2.INTER_AREA))
    prev, prevh = g.astype(float), h; i += 1
n = i; mad = np.array(mad); hc = np.array(hc)
cuts = []
for k in range(3, len(mad) - 3):
    nb = np.r_[mad[k-3:k], mad[k+1:k+4]]
    if mad[k] > 2.5 * np.median(nb) and mad[k] > 8 and hc[k] < 0.7: cuts.append(round((k + 1) / fps, 2))
m = np.array(motion, float); m = np.where(np.isnan(m), 0, m); ms = np.array([np.median(m[max(0, k-2):k+3]) for k in range(len(m))])
L = np.array(light)
res = dict(name=name, dur=round(n / fps, 2), hard_cuts=cuts, n_cuts=len(cuts), asl=round(n / fps / (len(cuts) + 1), 2),
           moving_pct=round((ms > 10).mean()*100, 1), drift_pct=round((ms > 2).mean()*100, 1), fast_pct=round((ms > 60).mean()*100, 1),
           brightness=round(L[:, 0].mean(), 1), saturation=round(L[:, 1].mean(), 1), shadow_area=round(L[:, 2].mean(), 1))
# contact sheet
cols = 10; rows = (len(thumbs) + cols - 1) // cols; sheet = np.full((rows*248, cols*139, 3), 20, np.uint8)
for k, t in enumerate(thumbs):
    r, c = divmod(k, cols); sheet[r*248:r*248+240, c*139:c*139+135] = t
    cv2.putText(sheet, f"{k/2:.1f}", (c*139+3, r*248+14), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1)
cv2.imwrite(os.path.join(outdir, name + '_sheet.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 80])
json.dump(res, open(os.path.join(outdir, name + '.json'), 'w')); print(json.dumps(res))
