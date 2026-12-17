"""The attachment index scans each header once and never mixes open packages."""
import struct
import unittest
from io import BytesIO
from unittest.mock import patch
from zipfile import ZIP_DEFLATED, ZipFile

from .apk import attachment_source


def package(payload):
    data = BytesIO()
    with ZipFile(data, 'w', ZIP_DEFLATED) as archive:
        archive.writestr('assets/base-attachments/missing', b'malformed')
        for i, (name, body) in enumerate([('one', payload), ('two', b'two'), ('one', b'late')]):
            key = ('source_assets:/' + name).encode()
            header = struct.pack('<III', 1, 16 + len(key), len(key))
            archive.writestr('assets/base-attachments/' + str(i), header + key + b'ABCD' + body)
    return ZipFile(data)


class AttachmentTests(unittest.TestCase):
    def test_reverse_reads_and_repeated_misses(self):
        with package(b'first') as archive, patch.object(archive, 'open', wraps=archive.open) as opened:
            self.assertEqual(attachment_source(archive, 'two')[1], b'two')
            self.assertEqual(opened.call_count, 4)
            self.assertEqual(attachment_source(archive, 'one')[1], b'first')
            self.assertEqual(opened.call_count, 5)
            for _ in range(2):
                with self.assertRaisesRegex(ValueError, 'Missing absent'):
                    attachment_source(archive, 'absent')
            self.assertEqual(opened.call_count, 6)
            self.assertEqual(attachment_source(archive, 'one')[1], b'first')

    def test_same_name_different_package(self):
        with package(b'old') as old, package(b'new') as new:
            for archive, expected in [(old, b'old'), (new, b'new'), (old, b'old')]:
                self.assertEqual(attachment_source(archive, 'one')[1], expected)
