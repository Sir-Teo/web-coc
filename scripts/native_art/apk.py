"""Read individual versioned attachments without unpacking a game archive."""
import struct
from weakref import WeakKeyDictionary

from .sc6 import require


# Only remember paths and offsets. A sequential export can visit dozens of different
# sheets in one APK. Keep each scan lazy and release its index with the ZipFile.
_indexes = WeakKeyDictionary()


def attachment_source(archive, name):
    """Find the payload by the source path inside its versioned attachment header."""
    if archive not in _indexes:
        _indexes[archive] = {}, iter(archive.infolist())
    paths, remaining = _indexes[archive]
    key = f'source_assets:/{name}'.encode()
    if key not in paths:
        for entry in remaining:
            if not entry.filename.startswith('assets/base-attachments/') or entry.is_dir():
                continue
            with archive.open(entry) as stream:
                header = stream.read(12)
                if len(header) != 12:
                    continue
                version, offset, size = struct.unpack('<III', header)
                if version != 1 or not 12 + size <= offset <= entry.file_size or size > 4096:
                    continue
                path = stream.read(size)
                paths.setdefault(path, (entry, offset))
                if path == key:
                    break
        else:
            raise ValueError(f'Missing {name} attachment')
    entry, offset = paths[key]
    require(entry.file_size < 64 * 1024 ** 2, 'UI attachment exceeds size limit')
    with archive.open(entry) as stream:
        stream.seek(offset)
        return entry.filename, stream.read()
