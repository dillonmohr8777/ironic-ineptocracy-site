import unittest
from unittest.mock import patch
import letters
class Letters(unittest.TestCase):
 def setUp(self):
  self.row=dict(id='fixture',type='letter',addr='reader@example.invalid',state='new',opt='example',optout='test')
 def test_confirmation(self):
  body,state=letters.render(self.row)
  self.assertEqual(state,'waiting');self.assertIn('/confirm/',body['body']);self.assertNotIn('/play/',body['body'])
 def test_single_request(self):
  body,state=letters.render(dict(self.row,type='file'))
  self.assertEqual(state,'sent');self.assertNotIn('/confirm/',body['body'])
 def test_no_cross_enrollment(self):
  for kind in ['press','reader']:
   with self.assertRaises(ValueError):letters.render(dict(self.row,type=kind))
 def test_sequence(self):
  for before,after in [('confirmed','first'),('first','second'),('second','subscribed')]:
   body,state=letters.render(dict(self.row,state=before));self.assertEqual(state,after)
   self.assertIn('/stop/',body['body'])
 def test_fail_closed(self):
  with patch.object(letters,'connected') as conn,patch.object(letters,'permitted',return_value=False):
   self.assertEqual(letters.delivery(self.row),'blocked');conn.assert_not_called()
 def test_no_repeat(self):
  with patch.object(letters,'connected') as conn,patch.object(letters,'permitted',return_value=True),patch.object(letters,'desk',return_value={'claimed':False}):
   self.assertEqual(letters.delivery(self.row),'claimed_elsewhere');conn.assert_not_called()
 def test_unclear_delivery(self):
  with patch.object(letters,'connected',return_value={}) as conn,patch.object(letters,'permitted',return_value=True),patch.object(letters,'desk',side_effect=[{'claimed':True},{'valid':True},{'done':True}]):
   self.assertEqual(letters.delivery(self.row),'uncertain');self.assertEqual(conn.call_count,1)
if __name__=='__main__':unittest.main()
