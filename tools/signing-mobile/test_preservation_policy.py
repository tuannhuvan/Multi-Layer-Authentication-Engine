import unittest
from preservation_policy import additional_protected_identity_links


class IdentityBoundaryTests(unittest.TestCase):
    def setUp(self):
        self.baseline = {'accounts': {'old_user': 'hash'}, 'students': {'OLD_CHILD': 'hash'},
                         'account_roles': {'old_user\tROLE_STUDENT': 'hash'}}

    def test_existing_role_binding_is_accepted(self):
        self.assertEqual([], additional_protected_identity_links(self.baseline, self.baseline))

    def test_added_role_on_existing_account_is_rejected(self):
        actual = {**self.baseline, 'account_roles': {**self.baseline['account_roles'],
                                                   'old_user\tROLE_BOARD': 'new'}}
        self.assertEqual(['account_roles:old_user\tROLE_BOARD'],
                         additional_protected_identity_links(self.baseline, actual))

    def test_new_parent_cannot_gain_link_to_original_child(self):
        actual = {**self.baseline, 'student_links': {'new_parent\tOLD_CHILD': 'new'}}
        self.assertEqual(['student_links:new_parent\tOLD_CHILD'],
                         additional_protected_identity_links(self.baseline, actual))

    def test_old_account_cannot_gain_new_class_or_mfa(self):
        actual = {**self.baseline, 'teaching_assignments': {'old_user\tNEW_CLASS': 'new'},
                  'mfa_credentials': {'old_user': 'new'}}
        self.assertEqual(2, len(additional_protected_identity_links(self.baseline, actual)))

    def test_new_fixture_identity_relationships_are_allowed(self):
        actual = {**self.baseline, 'account_roles': {'new_teacher\tROLE_TEACHER': 'new'},
                  'teaching_assignments': {'new_teacher\tNEW_CLASS': 'new'},
                  'student_links': {'new_parent\tNEW_CHILD': 'new'},
                  'mfa_credentials': {'new_teacher': 'new'}}
        self.assertEqual([], additional_protected_identity_links(self.baseline, actual))


if __name__ == '__main__':
    unittest.main()
