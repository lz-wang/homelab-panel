import io
import json
import os
import textwrap
import unittest
from pathlib import Path
from unittest.mock import patch


class NotificationTest(unittest.TestCase):
    def render(self, publish="success", mirror="success", tap="success"):
        workflow = Path(__file__).parents[1] / "workflows/notify.yml"
        script = textwrap.dedent(workflow.read_text().split("        run: |\n", 1)[1])
        stages = {"准备": "success", "验证": "success", "发布": publish, "WebDAV": mirror, "Homebrew": tap}
        env = {
            "GITHUB_API_URL": "https://example.invalid", "GH_TOKEN": "test",
            "PHASE": "release", "RESULTS": json.dumps(stages), "OPTIONAL_SKIPS": "Homebrew",
            "PUSHOVER_TOKEN": "test", "PUSHOVER_USER": "test", "GITHUB_ACTOR": "test",
            "GITHUB_SERVER_URL": "https://example.invalid", "GITHUB_REPOSITORY": "owner/repo",
            "GITHUB_RUN_ID": "123", "GITHUB_SHA": "a" * 40, "GITHUB_REF_NAME": "main",
            "VERSION": "1.2.3", "RELEASE_TAG": "v1.2.3", "REVISION": "b" * 40,
        }
        scope = {}
        with patch.dict(os.environ, env, clear=True), patch("urllib.request.urlopen") as request:
            request.side_effect = [
                io.BytesIO(b'{"commit":{"message":"Subject\\nBody"}}'), io.BytesIO(b'{"status":1}'),
            ]
            exec(script, scope)
        return scope["data"]

    def test_stale_homebrew(self):
        data = self.render(tap="skipped")
        self.assertIn("发布成功", data["title"])
        self.assertIn("SKIPPED", data["message"])
        self.assertTrue(data["message"].endswith("Subject"))
        self.assertNotIn("Body", data["message"])
        self.assertIn("/releases/tag/v1.2.3", data["message"])

    def test_channel_failure_preserves_release_link(self):
        for failure in ({"mirror": "failure"}, {"tap": "failure"}):
            data = self.render(**failure)
            self.assertIn("部分失败", data["title"])
            self.assertEqual(data["priority"], 1)
            self.assertIn("FAILURE", data["message"])
            self.assertIn("/releases/tag/v1.2.3", data["message"])
            self.assertLessEqual(len(data["message"]), 1024)

    def test_failed_release_has_no_link(self):
        data = self.render("failure", "skipped", "skipped")
        self.assertIn("发布失败", data["title"])
        self.assertNotIn("/releases/tag/", data["message"])
