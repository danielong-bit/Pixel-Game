"""Bake view-space geometry for painted scenes. Run from the repository root with
python tools/bake-space.py path/to/model_quantized.onnx
(onnx-community/depth-anything-v2-small, numpy, opencv-python-headless, onnxruntime).
No inference, external model or network access in the game.

The art has no camera metadata. These are game-world metre scales, calibrated
to the near paving and furthest visible architecture for each composition.
"""
import gzip
import sys
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort

root = Path('public/assets')
model = ort.InferenceSession(sys.argv[1], providers=['CPUExecutionProvider'])
# Near, far, and effective focal length as fraction of frame width.
rooms = {
    'street': (4, 55, .75), 'alley': (3, 32, .74), 'door': (4, 26, .79),
    'home': (2, 11, .72), 'shop': (2, 9, .78), 'yard': (5, 62, .83),
    'hallway': (2, 27, .71), 'house': (2, 12, .77), 'bridge': (4, 51, .82),
    'court': (3, 36, .84), 'well': (3, 35, .73)
}
width, height = 896, 504
y, x = np.indices((height, width), dtype=np.float32)
x -= width / 2
y -= height / 2


def bake(key, path, near, far, focal):
    # Predict relative disparity. Reproject through a pinhole camera for
    # streets or an orthographic camera for the bird's-eye plans.
    rgb = cv2.imread(str(root / path))[:, :, ::-1]
    samples = cv2.resize(rgb, (width, height), interpolation=cv2.INTER_AREA) / 255
    if key.startswith('buddha'):
        # Include the raised statue in the geometry pass at the same altar
        # anchor used by computeBuddhaDrawRect (1280 x 720 coordinates).
        idols = ['83fa618c', '43936895', '18ed3eaa', 'b15e1532']
        source = root / 'aistudio' / ('image_' + idols[int(key[-1])] + '.png')
        idol = cv2.imread(str(source))[:, :, ::-1]
        patch = cv2.resize(idol, (139, 185), interpolation=cv2.INTER_AREA) / 255
        np.copyto(samples[88:273, 379:518], patch, where=patch.max(axis=2, keepdims=True) > .04)
    tensor = (samples - [.485, .456, .406]) / [.229, .224, .225]
    d = model.run(None, {'pixel_values': tensor.transpose(2, 0, 1)[None].astype('f')})[0].squeeze()
    low, high = np.percentile(d, [.3, 99.7])
    disparity = np.clip((d - low) / (high - low), 0, 1).astype('f')
    if focal:
        z = 1 / (1 / far + disparity * (1 / near - 1 / far))
        scale = z / (focal * width)
    else:
        z = far - disparity * (far - near)
        scale = (far - near) * 1.4 / width

    # Fit local tangent planes to the reconstructed surface. Preserve depth
    # discontinuities at roof edges. Fine relief comes from the paint texture.
    smooth = cv2.GaussianBlur(z, (11, 11), 2.1)
    smooth = cv2.bilateralFilter(smooth, 11, 1.3 if focal else 3.1, 4)
    points = np.stack((x * scale, -y * scale, -smooth), axis=-1)
    dy, dx = np.gradient(points, axis=(0, 1))
    dx = cv2.GaussianBlur(dx, (9, 9), 2)
    dy = cv2.GaussianBlur(dy, (9, 9), 2)
    normal = np.cross(dy, dx)
    normal /= np.maximum(np.linalg.norm(normal, axis=2, keepdims=True), 1e-8)
    gy, gx = np.gradient(samples.mean(axis=2))
    normal[:, :, 0] -= gx * 1.45
    normal[:, :, 1] += gy * 1.45
    normal /= np.maximum(np.linalg.norm(normal, axis=2, keepdims=True), 1e-8)
    # Store centimetres (uint16 LE), then signed unit normals biased to RGB.
    with gzip.open(root / 'space' / (key + '.gz'), 'wb', compresslevel=5) as out:
        out.write(np.rint(z * 100).astype('<u2').tobytes())
        out.write(np.rint((normal + 1) * 127.5).astype('uint8').tobytes())
    print(key, flush=True)


for name, camera in rooms.items():
    bake(name, f'yinwu/{name}.webp', *camera)
for i in range(5):
    bake(f'map{i}', f'yinwu/map{i}.webp', 12, [120, 75, 46, 83, 72][i], 0)
for i in range(4):
    background = f'temple/temple_stage_{i}_hd.jpg' if i < 3 else 'aistudio/image_694b6786.png'
    bake(f'buddha{i}', background, 3, 19, .8)
