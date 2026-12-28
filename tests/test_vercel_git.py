import json
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch
from runpy import run_path

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/executable_vercel-git'


class ConnectionTest(unittest.TestCase):
    def test_options(self):
        for flag, status in [('--help', 0), ('--unexpected', 2)]:
            result = subprocess.run([SCRIPT, flag], capture_output=True, text=True)
            self.assertEqual(result.returncode, status)
            self.assertIn(flag, result.stdout + result.stderr)

    def test_missing_link_and_repair(self):
        main = run_path(str(SCRIPT))['main']
        local = patch.object(Path, 'read_text', return_value=json.dumps({'projectName': 'blood-home', 'projectId': 'p'}))
        local.start()
        self.addCleanup(local.stop)
        project = {'name': 'blood-home', 'id': 'p'}
        linked = dict(project, link={'type': 'github', 'org': 'blood-stack',
                                    'repo': 'bloodstack-site', 'productionBranch': 'main'})
        with patch.dict(main.__globals__, run=lambda *args: project), patch('sys.stdout') as out:
            self.assertEqual(main(['--dry-run', '--json']), 0)
            self.assertFalse(json.loads(out.write.call_args_list[0].args[0])['connected'])
            self.assertEqual(main(['--plain', '--dry-run']), 0)
            self.assertTrue(out.write.call_args_list[-2].args[0].isascii())
        with patch.dict(main.__globals__) as scope:
            from unittest.mock import Mock
            scope['run'] = Mock(side_effect=[project, None, linked])
            self.assertEqual(main(['--quiet']), 0)
            self.assertEqual(scope['run'].call_args_list[1].args[:2], ('git', 'connect'))
            scope['run'] = Mock(return_value=dict(project, link={'repo': 'other'}))
            self.assertEqual(main(['--quiet']), 3)
            self.assertEqual(scope['run'].call_count, 1)
