import pathlib
import subprocess
import sys
import os
import unittest

HERE = pathlib.Path(__file__).resolve().parent

class PrivacyTests(unittest.TestCase):
    def test_no_personal_address_in_script_or_sender_line(self):
        self.assertFalse('@gmail.com' in (HERE / 'daily_analytics.py').read_text().lower())
        page = (HERE.parent / 'growth' / 'outreach-batch-01-2026-07-30.md').read_text()
        self.assertFalse(any('@' in line for line in page.splitlines() if line.startswith('Sender:')))

    def test_private_recipient_required_before_sending(self):
        result = subprocess.run([sys.executable, str(HERE/'daily_analytics.py'), '--send'],
                                env={'HOME': '/nonexistent'}, capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertTrue('AUTHOR_REPORT_RECIPIENT' in result.stderr)

if __name__ == '__main__':
    unittest.main()
