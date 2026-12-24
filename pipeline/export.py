"""Export fixed-size inference graphs from published model checkpoints."""

import hashlib
import importlib.util
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import requests
import torch
from config import ROOT, H, W
from safetensors.torch import load_file
from torch import nn
from torch.nn import functional as F

out = ROOT / "public/models"
cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
torch.set_num_threads(3)


def source(name, url, digest):
    path = cache / name
    if not path.exists():
        r = requests.get(url, timeout=60)
        r.raise_for_status()
        path.write_bytes(r.content)
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(name)
    return path


class RGB(nn.Module):
    """Real-ESRGAN general-x4v3 SRVGGNetCompact, PReLU variant."""

    def __init__(self):
        super().__init__()
        layers = []
        for i in range(33):
            layers.extend([nn.Conv2d(64 if i else 3, 64, 3, padding=1), nn.PReLU(64)])
        self.body = nn.Sequential(*layers, nn.Conv2d(64, 48, 3, padding=1))

    def forward(self, x):
        return F.pixel_shuffle(self.body(x), 4) + F.interpolate(
            x, scale_factor=4, mode="nearest"
        )


def export(model, name, n):
    model.eval()
    sample = torch.rand(1, n, H, W) * 0.5
    target = out / (name + ".onnx")
    torch.onnx.export(
        model,
        sample,
        target,
        opset_version=17,
        dynamo=False,
        input_names=["image"],
        output_names=["sr"],
    )
    session = ort.InferenceSession(str(target), providers=["CPUExecutionProvider"])
    result = session.run(None, {"image": sample.numpy()})[0]
    with torch.no_grad():
        expected = model(sample).numpy()
    assert result.shape == (1, n, H * 4, W * 4)
    print(name, "max error vs PyTorch", np.abs(result - expected).max())
    np.testing.assert_allclose(result, expected, atol=0.0001)


if __name__ == "__main__":
    torch.manual_seed(17)
    ckpt = source(
        "rgb.pth",
        "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth",
        "8dc7edb9ac80ccdc30c3a5dca6616509367f05fbc184ad95b731f05bece96292",
    )
    rgb = RGB()
    rgb.load_state_dict(
        torch.load(ckpt, weights_only=True, map_location="cpu")["params"]
    )
    export(rgb, "rgb", 3)
    base = "https://huggingface.co/tacofoundation/sen2sr/resolve/469e9b3a049f9320ba66b3a39b9655dbd31480b3/SEN2SRLite/NonReference_RGBN_x4/"
    weights = source(
        "model.safetensor",
        base + "model.safetensor",
        "479aa796d5068d0b1206118ccbca27bd3223df0214db1a9b31a1e18349ed1c7e",
    )
    mask = source(
        "hard_constraint.safetensor",
        base + "hard_constraint.safetensor",
        "fbad981519066387c413ead1d6af7ef3e0d2947c34147ba90163fc79ae539239",
    )
    cnn = source(
        "cnn.py",
        "https://raw.githubusercontent.com/ESAOpenSR/SEN2SR/ffb97ea32e4f1596843eb44215a2fc4e164fa718/sen2sr/models/opensr_baseline/cnn.py",
        "e60014894000bb5f8fb00354fe7aa6761323841a80a072cb4e61773e7f268fda",
    )
    spec = importlib.util.spec_from_file_location("cnn", cnn)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    net = module.CNNSR(4, 4, 24, 4, True, False, 6)
    net.load_state_dict(load_file(weights))
    # Freeze the fused inference convolutions before export.
    for parent in list(net.modules()):
        for name, component in list(parent.named_children()):
            if isinstance(component, module.Conv3XC):
                component.update_params()
                setattr(parent, name, component.eval_conv)
    export(net, "sen2sr", 4)
    # Fourier mask is separable. Export its 1D spatial kernel for the JS constraint.
    m = load_file(mask)["weights"]
    assert (m - m[256:257, :] * m[:, 256:257]).abs().max() < 1e-6
    k = torch.fft.ifft(torch.fft.ifftshift(m[256])).real
    assert k[13:-12].abs().max() < 1e-6
    import json

    (ROOT / "src/filter.json").write_text(
        json.dumps(torch.cat([k[-12:], k[:13]]).tolist()) + "\n"
    )
