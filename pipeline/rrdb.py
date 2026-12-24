"""Export 128 px tiles from Real-ESRGAN x4plus and OpenSR SEN2-SR v1."""

import numpy as np
import onnx
import onnxruntime as ort
import torch
from export import cache, out, source
from onnx import TensorProto, helper, numpy_helper
from torch import nn
from torch.nn import functional as F


class Dense(nn.Module):
    def __init__(self, satellite):
        super().__init__()
        self.satellite = satellite
        for i in range(5):
            setattr(
                self,
                f"conv{i + 1}",
                nn.Conv2d(64 + i * 32, 32 if i < 4 else 64, 3, padding=1),
            )

    def forward(self, x):
        features = x
        for layer in (self.conv1, self.conv2, self.conv3, self.conv4):
            features = torch.cat((features, F.leaky_relu(layer(features), 0.2)), dim=1)
        result = self.conv5(features)
        # Only the general RGB network has an inner residual here.
        return result if self.satellite else x + 0.2 * result


class Block(nn.Module):
    def __init__(self, satellite):
        super().__init__()
        self.rdb1 = Dense(satellite)
        self.rdb2 = Dense(satellite)
        self.rdb3 = Dense(satellite)

    def forward(self, x):
        return x + 0.2 * self.rdb3(self.rdb2(self.rdb1(x)))


class Generator(nn.Module):
    def __init__(self, satellite):
        super().__init__()
        channels = 4 if satellite else 3
        self.satellite = satellite
        self.conv_first = nn.Conv2d(channels, 64, 3, padding=1)
        self.body = nn.Sequential(*(Block(satellite) for _ in range(23)))
        self.conv_body = nn.Conv2d(64, 64, 3, padding=1)
        if satellite:

            def stage():
                return (
                    nn.Conv2d(64, 256, 3, padding=1),
                    nn.PixelShuffle(2),
                    nn.PReLU(),
                )

            self.upsampler = nn.Sequential(*stage(), *stage())
        else:
            self.conv_up1 = nn.Conv2d(64, 64, 3, padding=1)
            self.conv_up2 = nn.Conv2d(64, 64, 3, padding=1)
        self.conv_hr = nn.Conv2d(64, 64, 3, padding=1)
        self.conv_last = nn.Conv2d(64, channels, 3, padding=1)

    def forward(self, x):
        h = self.conv_first(x)
        h = h + self.conv_body(self.body(h))
        if self.satellite:
            h = self.upsampler(h)
        else:
            for layer in (self.conv_up1, self.conv_up2):
                h = F.leaky_relu(
                    layer(F.interpolate(h, scale_factor=2, mode="nearest")), 0.2
                )
        return self.conv_last(F.leaky_relu(self.conv_hr(h), 0.2))


def pack(net, name, sample):
    # Keep arithmetic in fp32. Store only convolution kernels as half precision
    # with casts that ORT can fold when preparing the session.
    net.eval()
    path = cache / (name + "-float.onnx")
    torch.onnx.export(
        net,
        sample,
        path,
        opset_version=17,
        dynamo=False,
        input_names=["image"],
        output_names=["sr"],
    )
    graph = onnx.load(path)
    casts = []
    for w in graph.graph.initializer:
        if len(w.dims) != 4:
            continue
        old = w.name
        w.CopyFrom(
            numpy_helper.from_array(
                numpy_helper.to_array(w).astype(np.float16), old + "_packed"
            )
        )
        casts.append(helper.make_node("Cast", [w.name], [old], to=TensorProto.FLOAT))
    original = list(graph.graph.node)
    del graph.graph.node[:]
    graph.graph.node.extend(casts + original)
    onnx.checker.check_model(graph)
    target = out / (name + ".onnx")
    onnx.save(graph, target)
    session = ort.InferenceSession(str(target), providers=["CPUExecutionProvider"])
    with torch.inference_mode():
        expected = net(sample).numpy()
    actual = session.run(None, {"image": sample.numpy()})[0]
    assert actual.shape == (1, sample.shape[1], 512, 512)
    err = np.abs(expected - actual)
    print(name, "MAE", err.mean(), "max error", err.max(), flush=True)
    assert np.isfinite(actual).all() and err.mean() < 0.003


if __name__ == "__main__":
    torch.manual_seed(17)
    for name, filename, url, digest in [
        (
            "opensr",
            "opensr.ckpt",
            "https://huggingface.co/simon-donike/SR-GAN/resolve/b31d2728952cfaa022bd1df92d82a54c23cf4f8f/models/sen2-sr/v1/weights/inference.ckpt",
            "0d983a7eb8a7249dbb9d92885947f9e7679e003e757462648951f3144fb53a23",
        ),
        (
            "plus",
            "plus.pth",
            "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth",
            "4fa0d38905f75ac06eb49a7951b426670021be3018265fd191d2125df9d682f1",
        ),
    ]:
        archive = torch.load(
            source(filename, url, digest), map_location="cpu", weights_only=True
        )
        satellite = name == "opensr"
        weights = archive["state_dict" if satellite else "params_ema"]
        if satellite:
            weights = {
                k.removeprefix("generator.")
                .replace(".db", ".rdb")
                .replace(".c1.", ".conv1.")
                .replace(".c2.", ".conv2.")
                .replace(".c3.", ".conv3.")
                .replace(".c4.", ".conv4.")
                .replace(".c5.", ".conv5."): v
                for k, v in weights.items()
            }
        net = Generator(satellite)
        net.load_state_dict(weights)
        pack(net, name, torch.rand(1, 4 if satellite else 3, 128, 128) * 0.4)
