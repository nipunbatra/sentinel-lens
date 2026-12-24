"""Export Allen AI S2-NAIP checkpoints for the fixed Kochi trial.
Run python pipeline/satlas.py CACHE_DIR. No local training or reference input.
Architecture adapted from allenai/satlas-super-resolution (Apache-2.0)
4206ae4eeed515c939be53f3f2ee01c782948e18, including their WorldStrat
HighResNet adaptation by Oršolić, Cornebise, Mertens and Kalaitzis.
"""

import torch
from torch import nn
from rrdb import Generator, pack
from export import source

SIDE = 48
hashes = {
    1: "b4b1bb6c7d1b926083fc01edc039f1b143c743f9c403cd09878331765c20c405",
    4: "f7570ccf01aee006dfd1cfa2ddae76387c08f8f0bfe34e6bf7e2e7545f6df6d9",
    8: "167d6b9d5c931be06bde6cfbdd62edf5f1ac8aa9b357c4146c7e948d3f672e07",
}


def conv(a, b):
    return nn.Conv2d(a, b, 3, padding=1, padding_mode="reflect")


def double(a, b):
    return nn.Sequential(
        conv(a, b),
        nn.Identity(),
        nn.PReLU(),
        nn.Identity(),
        conv(b, b),
        nn.Identity(),
        nn.PReLU(),
    )


class Residual(nn.Module):
    def __init__(self):
        super().__init__()
        self.layers = double(256, 256)

    def forward(self, x):
        return x + self.layers(x)


class HighResNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.encoder = double(3, 128)
        self.fuse = nn.Sequential(Residual(), conv(256, 128), nn.Identity(), nn.PReLU())
        self.head = nn.Sequential(
            nn.PixelShuffle(4),
            nn.Conv2d(8, 8, 1),
            nn.Identity(),
            nn.PReLU(),
            nn.Conv2d(8, 3, 1),
            nn.Identity(),
            nn.PReLU(),
        )

    def forward(self, x):
        y = self.encoder(x.reshape(8, 3, SIDE, SIDE))
        for half in (4, 2, 1):
            y = self.fuse(torch.cat([y[:half], y[half:]], dim=1))
        return self.head(y)


def highres():
    url = "https://storage.googleapis.com/satlas-explorer-public/satlas_explorer_datasets/super_resolution_models/highresnet_s2naip.pth"
    file = source(
        "high.pth",
        url,
        "dd9675081d495a601715b1b48d8f5bf38510c62c672499d03008d6e009cd544b",
    )
    weights = torch.load(file, weights_only=True, map_location="cpu")["params"]
    net = HighResNet()
    active = {}
    for k, w in weights.items():
        if k.startswith("encoder."):
            active[k.replace("doubleconv2d.", "")] = w
        if k.startswith("fusion.fusion.0.fuse."):
            for n in (1, 2):
                assert torch.equal(w, weights[k.replace("fusion.0.", f"fusion.{n}.")])
            active[
                k.removeprefix("fusion.fusion.0.").replace(
                    "residualblock.doubleconv2d.", "layers."
                )
            ] = w
        if k.startswith("sr.upsample."):
            active[k.replace("sr.upsample.", "head.")] = w
    # No masks or SRCNN-specific layers participate in HighResNet.forward.
    net.load_state_dict(active)
    return net


def esr(n):
    url = f"https://storage.googleapis.com/satlas-satellite-super-resolution/esrgan_{n}S2.pth"
    file = source(f"s{n}.pth", url, hashes[n])
    weights = torch.load(file, weights_only=True, map_location="cpu")["params_ema"]
    net = Generator(False)
    net.conv_first = nn.Conv2d(n * 3, 64, 3, padding=1)
    net.load_state_dict(weights)
    return net


if __name__ == "__main__":
    torch.manual_seed(17)
    pack(highres(), "highres8", torch.rand(1, 24, SIDE, SIDE))
    for n in (1, 4, 8):
        pack(esr(n), f"satlas{n}", torch.rand(1, 3 * n, SIDE, SIDE))
