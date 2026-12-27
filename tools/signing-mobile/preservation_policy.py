"""Protect the existing identity boundary as well as individual row bytes."""


def additional_protected_identity_links(expected, actual):
    old_accounts = set(expected.get('accounts', {}))
    old_students = set(expected.get('students', {}))
    failures = []
    for table in ('account_roles', 'teaching_assignments', 'student_links', 'mfa_credentials'):
        previous_keys = set(expected.get(table, {}))
        for key in set(actual.get(table, {})) - previous_keys:
            parts = key.split('\t')
            belongs_to_existing_identity = parts[0] in old_accounts
            if table == 'student_links' and len(parts) == 2:
                belongs_to_existing_identity |= parts[1] in old_students
            if belongs_to_existing_identity:
                failures.append(f'{table}:{key}')
    return sorted(failures)
