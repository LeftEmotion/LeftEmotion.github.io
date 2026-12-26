"""Use the real switching code under a temporary root. Never touch the live pointer."""
import tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import release

class TestPublishing(unittest.TestCase):
    def test_switch_and_rollback(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            versions=root/'releases'
            old,new=versions/'old',versions/'next'
            old.mkdir(parents=True)
            new.mkdir()
            link=root/'current'
            link.symlink_to(old)
            def fail_on_https(path,live=False):
                if live:
                    self.assertEqual(link.resolve(),path)
                    if path==new:
                        raise RuntimeError("simulated bad response")
            with patch.multiple(release,ROOT=root,STATE=root,LINK=link,RELEASES=versions,check=fail_on_https):
                with self.assertRaisesRegex(RuntimeError,"simulated bad response"):
                    release.activate(new)
                self.assertEqual(link.resolve(),old)
                with patch.object(release,'check',return_value=None):
                    release.activate(new)
                    self.assertEqual(link.resolve(),new)
                    self.assertEqual((root/'previous').read_text(),'old')
                    with self.assertRaisesRegex(RuntimeError,'concurrent release'):
                        release.swap(old,new)
                    self.assertEqual(link.resolve(),new)
if __name__=='__main__':
    unittest.main()
