"""Shared building sources for village scenes and menu portraits."""
import json
from functools import lru_cache

import numpy as np
from PIL import Image

from .apk import attachment_source
from .bundle import ROOT, digest
from .sc6 import SC6, require
from .ui_atlas import Atlas


class Sheet(Atlas):
    """Decode only sampled ASTC blocks. Bound temporary arrays for large crops."""
    @property
    def size(self):
        return self.shape[1], self.shape[0]

    def crop(self, rect):
        left, top, right, bottom = rect
        result = Image.new('RGBA', (right-left, bottom-top))
        for start in range(top, bottom, 64):
            y, x = np.indices((min(64, bottom-start), right-left))
            pixels = np.rint(self[y+start, x+left] * 255).astype('uint8')
            result.paste(Image.fromarray(pixels), (0, start-top))
        return result


class VillageSource:
    def __init__(self, archive):
        self.archive = archive
        self.pins = {}
        fingerprint = self.read('fingerprint.json')
        require(digest(fingerprint) == '0f9168e3ba276b3a0cd4de71d17106037ec4227f970840adb21d124076c34dc8',
                'Review new client before replacing village graphics')
        meta = json.loads(fingerprint)
        self.version = meta['version']
        self.bundle = meta['sha']
        expansion = json.loads((ROOT/'reference/full-client/home-19.json').read_bytes())
        require(self.version == expansion['version'], 'Refresh the Town Hall expansion first')
        self.additions = {r['name']: r['level'] for r in expansion['levels'].values()}
        self.scene = lru_cache(4)(lambda path: SC6(self.read(path)))
        self.texture = lru_cache(6)(self._texture)

    def read(self, path):
        data = (attachment_source(self.archive, path)[1] if path.startswith('sc/')
                else self.archive.read('assets/' + path))
        self.pins[path] = digest(data)
        return data

    def _texture(self, path, index):
        return Sheet(self.read('sc/' + self.scene(path).textures[index]['external']))

    def levels(self, name, rows):
        # The newest levels ship separately with their own per-level scenes.
        if name in self.additions:
            require(len(rows) == self.additions[name], 'Review level split for ' + name)
            return rows[:-1]
        return rows
