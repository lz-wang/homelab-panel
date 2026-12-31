import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import release_assets as assets


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.folder = Path(root.name)
        sums = []
        for name in sorted(assets.archives("1.2.3")):
            path = self.folder / name
            path.write_bytes(b"test")
            sums.append(f"{assets.digest(path)}  {name}\n")
            (self.folder / (name + ".sha256")).write_text(sums[-1])
        (self.folder / "checksums.txt").write_text("".join(sums))
        self.files = assets.validate(self.folder, "1.2.3")

    def test_reject_extra_missing_and_changed(self):
        extra = self.folder / "unexpected"
        extra.write_text("extra")
        with self.assertRaises(SystemExit):
            assets.validate(self.folder, "1.2.3")
        extra.unlink()
        path = self.folder / next(iter(assets.archives("1.2.3")))
        path.write_bytes(b"changed")
        with self.assertRaises(SystemExit):
            assets.validate(self.folder, "1.2.3")
        path.unlink()
        with self.assertRaises(SystemExit):
            assets.validate(self.folder, "1.2.3")

    @patch("release_assets.existing")
    @patch("release_assets.subprocess.run")
    def test_resume_and_verify(self, run, existing):
        remote = {path.name: path.read_bytes() for path in self.files[:-1]}
        def view(*args):
            return {"assets": [{"name": name} for name in remote]}
        def command(argv, **kwargs):
            if argv[2] == "download":
                for name, data in remote.items():
                    (Path(argv[-1]) / name).write_bytes(data)
            else:
                self.assertEqual(argv[2], "upload")
                self.assertEqual(argv[6:], [self.files[-1]])
                remote[self.files[-1].name] = self.files[-1].read_bytes()
        existing.side_effect = view
        run.side_effect = command
        assets.publish(self.files, "owner/repo", "v1.2.3", [])
        self.assertEqual(run.call_count, 3)
        assets.publish(self.files, "owner/repo", "v1.2.3", [])
        self.assertEqual(run.call_count, 4)
        remote[self.files[0].name] = b"conflict"
        with self.assertRaisesRegex(SystemExit, "Refusing"):
            assets.publish(self.files, "owner/repo", "v1.2.3", [])
        self.assertEqual(run.call_count, 5)

    def test_reject_corrupt_manifest_and_symlink(self):
        manifest = self.folder / "checksums.txt"
        original = manifest.read_bytes()
        manifest.write_bytes(original + original)
        with self.assertRaisesRegex(SystemExit, "Invalid checksums"):
            assets.validate(self.folder, "1.2.3")
        manifest.unlink()
        manifest.symlink_to(self.files[-1])
        with self.assertRaisesRegex(SystemExit, "Invalid release file"):
            assets.validate(self.folder, "1.2.3")

    @patch("release_assets.existing")
    @patch("release_assets.subprocess.run")
    def test_sync_notes_only_when_needed(self, run, existing):
        tag = "v1.2.3"
        notes = self.folder / "release-notes.md"
        notes.write_text("Changes\n")
        current = {"name": tag, "body": "Changes"}
        existing.return_value = current
        assets.sync_notes(current, "owner/repo", tag, notes)
        run.assert_not_called()
        assets.sync_notes({"name": tag, "body": ""}, "owner/repo", tag, notes)
        self.assertEqual(run.call_args.args[0][2], "edit")
        existing.assert_called_once_with("owner/repo", tag)
