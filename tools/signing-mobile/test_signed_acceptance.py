"""Helper tests only; these do not claim a live signature, provider, or database pass."""
import unittest
from unittest.mock import Mock, patch
from datetime import datetime, timezone
import live_signed_acceptance as acceptance

class SignedAcceptanceHelpers(unittest.TestCase):
 def test_only_pinned_relative_api_paths_are_accepted(self):
  self.assertEqual('/api/v3/lms/grades', acceptance.validate_path('/api/v3/lms/grades'))
  for path in ['https://example.com/api/v3/lms/grades','//example.com/api/v2/auth/login','/other','http://127.0.0.1:18086/api/v3/lms/grades']:
   with self.assertRaises(ValueError): acceptance.validate_path(path)
 def test_server_deadlines_require_timezone_and_preserve_the_instant(self):
  self.assertEqual(acceptance.instant('2027-08-01T00:00:00Z'),acceptance.instant('2027-08-01T07:00:00+07:00'))
  with self.assertRaises(AssertionError): acceptance.instant('2027-08-01T00:00:00')
 def test_grade_body_contains_only_editable_component_fields(self):
  source=dict(tx1=8,tx2=7,exempt_tx2=False,midterm=8,final_exam=9,version=3,sheet_id='one',student_code='HS001')
  result=acceptance.grade_body(source,tx1=9.25)
  self.assertEqual(set(result),{'tx1','tx2','exempt_tx2','midterm','final_exam'})
  self.assertEqual(9.25,result['tx1']);self.assertEqual(8,source['tx1'])
 def test_clients_use_independent_cookie_jars(self):
  teacher,board=acceptance.Client(),acceptance.Client()
  self.assertIsNot(teacher.cookies,board.cookies)
  self.assertFalse(teacher.has_cookie('AUTHSHIELD_SM_USER_SESSION'))
 def issue(self,code,until):
  return {'code':code,'periodSeconds':60,'validUntil':datetime.fromtimestamp(until,timezone.utc).isoformat()}
 def test_scheduler_never_returns_a_code_from_a_consumed_server_period(self):
  admin=Mock();admin.call.side_effect=[self.issue('123456',420),self.issue('234567',480)]
  scheduler=acceptance.TotpScheduler(admin,lambda _:None);scheduler.synchronized=True;scheduler.used_steps['teacher']=6
  with patch.object(scheduler,'wait_until') as wait,patch.object(acceptance.time,'time',return_value=440):
   self.assertEqual(('234567',7),scheduler.credentials('teacher'));wait.assert_called_once()
  self.assertEqual(2,admin.call.call_count)
 def test_scheduler_skips_codes_too_close_to_expiration(self):
  admin=Mock();admin.call.side_effect=[self.issue('123456',480),self.issue('234567',540)]
  scheduler=acceptance.TotpScheduler(admin,lambda _:None);scheduler.synchronized=True
  with patch.object(scheduler,'wait_until') as wait,patch.object(acceptance.time,'time',side_effect=[477,507]):
   self.assertEqual(('234567',8),scheduler.credentials('teacher'));wait.assert_called_once()
 def test_redirect_handler_never_forwards_credentials_to_another_origin(self):
  handler=acceptance.NoRedirect()
  self.assertIsNone(handler.redirect_request(None,None,307,'redirect',{},'https://example.com/collect'))
 def qwen_audit(self,actor='fresh_student',first_id=11):
  return [{'id':first_id,'actor':actor,'action':'AI_CHAT_REQUEST','target':'qwen3'},
          {'id':first_id+1,'actor':actor,'action':'AI_CHAT_COMPLETE','target':'qwen3'}]
 def test_qwen_check_reuses_student_session_and_records_only_fixed_arithmetic_exchange(self):
  student,admin=Mock(),Mock();student.call.return_value={'model':'qwen3:0.6b','reply':'2 + 2 = 4.'}
  admin.call.side_effect=[{'events':[{'id':10}]},{'events':self.qwen_audit()}]
  proof=acceptance.check_authenticated_qwen(student,admin,'fresh_student')
  student.call.assert_called_once_with('POST','/api/v2/ai/chat',{'message':'Tính 2 + 2; trả lời ngắn gọn bằng tiếng Việt.'})
  self.assertTrue(proof['reusedAuthenticatedStudentSession']);self.assertEqual(10,proof['replyCharacters'])
  self.assertEqual('2 + 2 = 4.',proof['reply']);self.assertEqual(2,len(proof['auditEvents']))
 def test_qwen_check_cannot_use_another_actors_success_as_its_own_proof(self):
  student,admin=Mock(),Mock();student.call.return_value={'model':'qwen3:0.6b','reply':'4'}
  admin.call.side_effect=[{'events':[{'id':10}]},{'events':self.qwen_audit('another_student')}]
  with self.assertRaises(AssertionError):acceptance.check_authenticated_qwen(student,admin,'fresh_student')
 def test_qwen_check_cannot_reuse_a_preexisting_audit_pair(self):
  student,admin=Mock(),Mock();student.call.return_value={'model':'qwen3:0.6b','reply':'4'}
  old=self.qwen_audit(first_id=1);admin.call.side_effect=[{'events':old},{'events':old}]
  with self.assertRaises(AssertionError):acceptance.check_authenticated_qwen(student,admin,'fresh_student')
 def test_qwen_check_requires_a_nonempty_model_reply(self):
  student,admin=Mock(),Mock();student.call.return_value={'model':'qwen3:0.6b','reply':'  '}
  admin.call.return_value={'events':[]}
  with self.assertRaises(AssertionError):acceptance.check_authenticated_qwen(student,admin,'fresh_student')
 def test_capacity_wait_respects_both_physical_and_commit_limits(self):
  low={'availablePhysicalBytes':900*1024**2,'availableCommitBytes':1024**3}
  enough={'availablePhysicalBytes':900*1024**2,'availableCommitBytes':3*1024**3}
  with patch.object(acceptance,'available_memory',side_effect=[low,enough]),patch.object(acceptance.time,'sleep') as sleep:
   self.assertEqual(enough,acceptance.wait_for_qwen_capacity(lambda _:None));sleep.assert_called_once_with(20)
 def test_capacity_timeout_never_stops_processes_or_calls_the_model(self):
  low={'availablePhysicalBytes':700*1024**2,'availableCommitBytes':3*1024**3}
  with patch.object(acceptance,'available_memory',return_value=low),patch.object(acceptance.time,'monotonic',side_effect=[0,601]),patch.object(acceptance.time,'sleep') as sleep:
   with self.assertRaisesRegex(RuntimeError,'no model request was made'):acceptance.wait_for_qwen_capacity(lambda _:None)
   sleep.assert_not_called()

if __name__=='__main__':unittest.main()
