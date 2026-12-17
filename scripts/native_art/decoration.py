"""Decode one decoration record from the supplied logic index."""
import struct

from .sc6 import Flat, require


def decoration(data, name):
    # This version stores three length-prefixed identifiers followed by an aligned
    # index header and a FlatBuffer. Check the string block before following offsets.
    f = Flat(data)
    marker = struct.pack('<I', len(name)) + name.encode()
    require(data.count(marker) == 1, 'Review decoration name ' + name)
    cursor = data.index(marker)
    end = cursor + f.read(cursor - 4)
    fields = []
    for _ in range(3):
        size = f.read(cursor)
        fields.append(f.span(cursor + 4, size).decode())
        cursor += 4 + size
    require(cursor == end, 'Review decoration identifiers')
    header = (end + 4 + 7) & ~7
    require(f.read(header) == 16 and f.read(header + 35, 'B') == 64, 'Review index format')
    table = f.ref(header + 40)
    require(f.scalar(table, 0) == f.scalar(table, 1), 'Expected square decoration')
    return dict(source=fields[0], title=fields[1], description=fields[2],
                size=f.scalar(table, 0), chiefLevel=f.scalar(table, 3),
                max=f.scalar(table, 5), currency=f.string(f.field(table, 12)),
                cost=f.scalar(table, 13))
