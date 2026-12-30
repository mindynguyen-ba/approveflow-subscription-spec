import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import memory_hook as hook
from scripts import sync_memory as sync

ROOT = Path(__file__).resolve().parents[1]
BODY = "# ApproveFlow project memory\nExample only"


class ReadTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name).resolve()
        for change in (patch.object(hook, "ROOT", self.root),
                       patch.object(hook, "state_path", side_effect=lambda c, s: self.root / c)):
            change.start()
            self.addCleanup(change.stop)
        self.event = dict(session_id="session", hook_event_name="SessionStart",
                          cwd=str(self.root), prompt="never publish me")

    def test_all_clients(self):
        for client, path in (("codex", ".codex/hooks.json"), ("claude", ".claude/settings.json"),
                             ("antigravity", ".agents/hooks.json")):
            config = json.loads((ROOT / path).read_text())
            agy = client == "antigravity"
            event = (dict(cwd=str(self.root), hookEventName="PreInvocation",
                          conversationId="test", lastUserInput="never publish me")
                     if agy else self.event)
            group = config["approveflow-memory"] if agy else config["hooks"]
            self.assertEqual(set(group), {"PreInvocation"} if agy else {"SessionStart", "UserPromptSubmit"})
            for items in group.values():
                cmd = (items[0] if agy else items[0]["hooks"][0])["command"]
                self.assertTrue(cmd.endswith(" " + client))
                self.assertIn("scripts/memory_hook.py", cmd)
            with patch.object(hook, "remote", return_value=BODY) as fetch:
                result = hook.handle(client, event)
                fetch.assert_called_once_with()
                msg = (result["injectSteps"][0]["systemMessage"]["systemMessage"] if agy
                       else result["hookSpecificOutput"]["additionalContext"])
                self.assertIn(BODY, msg)
                self.assertNotIn("never publish me", msg)
                self.assertNotIn("never publish me", (self.root / client).read_text())

    def test_refresh(self):
        event = dict(self.event, hook_event_name="UserPromptSubmit")
        with patch.object(hook, "remote", side_effect=[BODY, BODY, BODY + " changed"]) as fetch:
            self.assertTrue(hook.handle("codex", self.event))
            self.assertFalse(hook.handle("codex", event))
            self.assertEqual(fetch.call_count, 1)
            with patch.object(hook.time, "time", return_value=9000000000):
                self.assertFalse(hook.handle("codex", event))
            with patch.object(hook.time, "time", return_value=9000000031):
                self.assertIn("changed", str(hook.handle("codex", event)))

    def test_offline(self):
        (self.root / "MEMORY.md").write_text(BODY)
        with patch.object(hook, "remote", side_effect=TimeoutError):
            msg = str(hook.handle("claude", self.event))
            self.assertIn("may be stale", msg)
            self.assertIn("Example only", msg)

    def test_ignored(self):
        with patch.object(hook, "remote") as fetch:
            for change in (dict(cwd="/"), dict(agent_id="child"), dict(hook_event_name="Stop")):
                self.assertFalse(hook.handle("codex", dict(self.event, **change)))
            fetch.assert_not_called()

    def test_fixed_public_request(self):
        with patch.object(hook.shutil, "which", return_value="/usr/bin/curl"), \
                patch.object(hook.time, "time", side_effect=[60, 90]), \
                patch.object(hook.subprocess, "check_output", return_value=BODY.encode()) as read:
            hook.remote()
            hook.remote()
            for window, call in zip((2, 3), read.call_args_list):
                args = call.args[0]
                self.assertEqual(args[-1], hook.URL + "&window=" + str(window))
                self.assertTrue(args[-1].startswith("https://api.github.com/repos/"))
                self.assertIn("Accept: application/vnd.github.raw+json", args)
                self.assertEqual(args[1], "-q")
                self.assertEqual(call.kwargs["stdin"], subprocess.DEVNULL)

    def test_bad_snapshot(self):
        for raw in (b"Other project", (BODY + "a" * 66000).encode()):
            with self.assertRaises(ValueError):
                hook.checked(raw)


class PublishTests(unittest.TestCase):
    def commit(self, title):
        sync.git("add", ".")
        sync.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid",
                 "-c", "commit.gpgsign=false", "commit", "-m", title, "--quiet")

    def test_cycle(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(sync, "ROOT", Path(folder)):
            sync.git("init", "-q")
            reg = Path(folder) / sync.REGISTER
            reg.parent.mkdir(parents=True)
            reg.write_text("| DEC-A-01 | First | Baseline | Team |\n")
            self.commit("Initial")
            reg.write_text(reg.read_text() + "| DEC-B-02 | Second | Changed | Team |\n")
            self.commit("Update\n\nTrade-off: Longer wait\nNext: Check timing")
            body = "Manual\n" + sync.START + "\n" + sync.END + "\nProtected\n"
            result = sync.render(body)
            for expected in ("Manual", "Protected", "DEC-B-02", "Changed", "Longer wait",
                             "Check timing", "governance", "Suggested checks"):
                self.assertIn(expected, result)
            sha = sync.git("rev-parse", "HEAD").strip()
            self.assertIn(sha, result)
            (Path(folder) / "MEMORY.md").write_text(result)
            self.commit("Refresh memory")
            self.assertEqual(result, sync.render(result))
            self.assertNotIn(sync.git("rev-parse", "HEAD").strip(), result)
            self.assertNotIn("Unpublished", sync.render(result))
            reg.write_text("| DEC-C-03 | Unpublished | Local | Team |\n")
            self.assertEqual(result, sync.render(result))

    def test_broken_markers(self):
        for body in ("", sync.START * 2 + sync.END, sync.END + sync.START,
                     sync.START + "\n## Other\n" + sync.END):
            with self.assertRaises(ValueError):
                sync.render(body)
