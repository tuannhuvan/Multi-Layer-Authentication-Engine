[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings = Get-StagingDatabaseSettings
Assert-StagingServer $settings
$privileges = [ordered]@{
 accounts='SELECT,INSERT,UPDATE';account_roles='SELECT,INSERT,DELETE';classes='SELECT,INSERT';
 teaching_assignments='SELECT,INSERT,DELETE';students='SELECT,INSERT';student_links='SELECT,INSERT,DELETE';
 mfa_credentials='SELECT,INSERT,UPDATE';grades='SELECT,INSERT';grade_appeals='SELECT';
 audit_events='SELECT,INSERT';totp_issues='SELECT,INSERT';login_attempt_windows='SELECT,INSERT,UPDATE,DELETE';
 SPRING_SESSION='SELECT,INSERT,UPDATE,DELETE';SPRING_SESSION_ATTRIBUTES='SELECT,INSERT,UPDATE,DELETE'
}
foreach ($table in @('lms_years','lms_semesters','lms_subjects','lms_classes','lms_enrolments','lms_teacher_assignments','lms_grade_sheets','lms_grades','lms_exemptions','lms_attendance','lms_leaves','lms_materials','lms_assignments','lms_submissions','lms_timetable','lms_invoices','lms_payment_intents','lms_notices','lms_messages','lms_appeals','signature_challenges')) { $privileges[$table]='SELECT,INSERT,UPDATE' }
$privileges['account_change_events']='SELECT,INSERT'
$privileges['signature_records']='SELECT,INSERT'
$tables = @(Invoke-StagingSql $settings "SELECT table_name FROM information_schema.tables WHERE table_schema='authshield_staging';")
foreach ($table in $privileges.Keys) { if ($tables -notcontains $table) { throw "Migration incomplete; expected table missing: $table" } }
$schemaGrants = @(Invoke-StagingSql $settings "SELECT COUNT(*) FROM mysql.db WHERE User='authshield_sm_app' AND Host='127.0.0.1' AND Db='authshield_staging';")
if ([int]$schemaGrants[0] -gt 0) { Invoke-StagingSql $settings "REVOKE ALL PRIVILEGES ON authshield_staging.* FROM 'authshield_sm_app'@'127.0.0.1';" | Out-Null }
# The dedicated account belongs only to this private database. Replace table grants, never passwords or rows.
$sql = "REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'authshield_sm_app'@'127.0.0.1';`n"
foreach ($table in $privileges.Keys) { $sql += "GRANT " + $privileges[$table] + " ON authshield_staging." + $table + " TO 'authshield_sm_app'@'127.0.0.1';`n" }
Invoke-StagingSql $settings $sql | Out-Null
$auditDenied = @(Invoke-StagingSql $settings "SELECT COUNT(*) FROM information_schema.TABLE_PRIVILEGES WHERE GRANTEE=CONCAT(CHAR(39),'authshield_sm_app',CHAR(39),'@',CHAR(39),'127.0.0.1',CHAR(39)) AND TABLE_SCHEMA='authshield_staging' AND TABLE_NAME='audit_events' AND PRIVILEGE_TYPE IN ('UPDATE','DELETE');")
if ([int]$auditDenied[0] -ne 0) { throw 'Audit append-only grants could not be verified.' }
Write-Output 'Runtime table grants applied. No schema DDL, audit UPDATE/DELETE or GRANT OPTION was granted to the application account.'
