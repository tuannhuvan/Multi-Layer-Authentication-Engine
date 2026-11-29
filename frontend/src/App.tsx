import React, { useState } from 'react';
import {
  DEFAULT_SCREEN_BY_SCOPE,
  GradeAppealItem,
  MASTER_SITEMAP_28,
  PRESET_ACCOUNTS,
  ProblemDetail,
  ScreenCode,
  StudentGradeRow,
  UserSession,
  WorkspaceScope,
  WormAuditEntry,
  calculateGradeLocal,
  callMockerApi,
} from './services/api';
import { StepUpS3Modal } from './components/common/StepUpS3Modal';
import { AkademiHeroDashboard } from './components/common/AkademiHeroDashboard';
import { UserProfileView } from './components/common/UserProfileView';
import { LoginPage } from './workspaces/auth/LoginPage';
import { AuthPortalZone } from './workspaces/auth/AuthPortalZone';
import { AdminWorkspace } from './workspaces/admin/AdminWorkspace';
import { BoardWorkspace } from './workspaces/board/BoardWorkspace';
import { TeacherWorkspace } from './workspaces/teacher/TeacherWorkspace';
import { StudentWorkspace } from './workspaces/student/StudentWorkspace';

const INITIAL_STUDENTS: StudentGradeRow[] = [
  {
    student_id: '44444444-5555-6666-7777-888888888804',
    student_code: 'HS001',
    full_name: 'Nguyễn Hải An',
    tx1: 8.5,
    tx2: 8.0,
    exempt_tx2: false,
    midterm: 8.5,
    final_exam: 9.0,
    average_score: 8.6,
    academic_rank: 'GIOI',
    conduct_grade: 'TỐT',
    attendance_present: '44/45 tiết',
    status: 'DRAFT',
  },
  {
    student_id: '44444444-5555-6666-7777-888888888805',
    student_code: 'HS002',
    full_name: 'Trần Minh Châu',
    tx1: 7.5,
    tx2: 7.0,
    exempt_tx2: false,
    midterm: 6.5,
    final_exam: 6.5,
    average_score: 6.7,
    academic_rank: 'KHA',
    conduct_grade: 'TỐT',
    attendance_present: '45/45 tiết',
    status: 'LOCKED_S3',
  },
  {
    student_id: '44444444-5555-6666-7777-888888888806',
    student_code: 'HS003',
    full_name: 'Lê Quốc Bảo',
    tx1: 8.0,
    tx2: 0.0,
    exempt_tx2: true,
    midterm: 8.0,
    final_exam: 8.0,
    average_score: 8.0,
    academic_rank: 'GIOI',
    conduct_grade: 'KHÁ',
    attendance_present: '43/45 tiết',
    status: 'DRAFT',
  },
  {
    student_id: '44444444-5555-6666-7777-888888888807',
    student_code: 'HS004',
    full_name: 'Phạm Hoàng Long',
    tx1: 4.5,
    tx2: 4.0,
    exempt_tx2: false,
    midterm: 4.5,
    final_exam: 4.5,
    average_score: 4.4,
    academic_rank: 'YEU',
    conduct_grade: 'ĐẠT',
    attendance_present: '40/45 tiết',
    status: 'DRAFT',
  },
];

const INITIAL_APPEALS: GradeAppealItem[] = [
  {
    appeal_code: 'GA-2026-089',
    grade_sheet_id: 'GS-2026-HK1-12A1-MATH',
    class_id: '12A1',
    student_code: 'HS002',
    student_name: 'Trần Minh Châu',
    score_component: 'FINAL_EXAM',
    old_score: 6.5,
    proposed_new_score: 8.0,
    reason: 'Chấm sót câu 4b hình học không gian (có biên bản chấm phúc khảo đính kèm)',
    evidence_file_uri: 's3://authshield-evidence/appeals/GA-2026-089-exam-paper.pdf',
    maker_id: '8f14e45f-ceea-467a-a830-15b3a7490101',
    maker_username: 'gv_kiem_pho_ht_01',
    maker_s3_sig: 'SIG-MAKER-S2-7721A9',
    checker_id: null,
    checker_s3_sig: null,
    status: 'PENDING_APPROVAL',
    unlock_window_hours: 24,
    unlock_expires_at: null,
    created_at: '2026-11-23T14:20:00+07:00',
  },
];

const INITIAL_WORM_LOGS: WormAuditEntry[] = [
  {
    id: 2,
    actor_user_id: '8f14e45f-ceea-467a-a830-15b3a7490101',
    actor_role: 'TEACHER',
    acr_level: 'S2',
    subsystem_code: 'PH4_EXAM',
    use_case_code: 'UC-TCH-08',
    action_type: 'CREATE_APPEAL_MAKER',
    target_table: 'grade_appeals',
    target_record_id: 'GA-2026-089',
    before_state: { pii_masked: true, old_score: 6.5 },
    after_state: { old_score: 6.5, proposed_new_score: 8.0, status: 'PENDING_APPROVAL' },
    prev_hmac_hash: '6f4b98d1a02c781239481029384710293847102938471029384710293847a1b2',
    entry_hmac_hash: '9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d',
    created_at: '2026-11-23T14:20:05Z',
  },
  {
    id: 1,
    actor_user_id: '11111111-2222-3333-4444-555555555501',
    actor_role: 'ADMIN',
    acr_level: 'S3',
    subsystem_code: 'PH1_AUTH',
    use_case_code: 'UC-ADM-08',
    action_type: 'ASSIGN_DUAL_ROLE',
    target_table: 'user_roles',
    target_record_id: 'gv_kiem_pho_ht_01',
    before_state: { pii_masked: true, roles: [] },
    after_state: { roles: ['ROLE_BOARD', 'ROLE_TEACHER'], no_role_duplication: true },
    prev_hmac_hash: '0000000000000000000000000000000000000000000000000000000000000000',
    entry_hmac_hash: '6f4b98d1a02c781239481029384710293847102938471029384710293847a1b2',
    created_at: '2026-11-23T08:00:00Z',
  },
];

type LayoutPreset = 1 | 2 | 3 | 4 | 5 | 6;

const LAYOUT_SIDEBAR_STYLES: Record<LayoutPreset, { sidebarBg: string; headerAccent: string; name: string }> = {
  1: { sidebarBg: 'bg-[#4D44B5] text-white', headerAccent: '', name: 'Default Purple (#4D44B5)' },
  2: { sidebarBg: 'bg-[#E13D45] text-white', headerAccent: 'bg-[#0E2238] text-white', name: 'Layout 1 (Crimson + Navy)' },
  3: { sidebarBg: 'bg-[#0E2238] text-white', headerAccent: '', name: 'Layout 2 (Compact Dark Navy)' },
  4: { sidebarBg: 'bg-[#2563EB] text-white', headerAccent: '', name: 'Layout 3 (Royal Blue)' },
  5: { sidebarBg: 'bg-white text-[#303972] border-r border-[#E6E8F8]', headerAccent: 'bg-[#4D44B5] text-white', name: 'Layout 4 (Purple Topbar)' },
  6: { sidebarBg: 'bg-white text-[#303972] border-r border-[#E6E8F8]', headerAccent: 'bg-[#7C4D6B] text-white', name: 'Layout 5 (Plum Topbar)' },
};

export const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [layoutPreset, setLayoutPreset] = useState<LayoutPreset>(1);
  const [viewMode, setViewMode] = useState<'AKADEMI_DASHBOARD' | 'SCREEN_DETAIL' | 'USER_PROFILE'>('SCREEN_DETAIL');
  const [showRightPanel, setShowRightPanel] = useState<boolean>(true);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);

  const [session, setSession] = useState<UserSession>(PRESET_ACCOUNTS.gv_kiem_pho_ht_01);
  const [academicContext, setAcademicContext] = useState<string>('2026-2027-HK1');
  const [activeScreen, setActiveScreen] = useState<ScreenCode>('SCR-TCH-02');
  const [expandedZone, setExpandedZone] = useState<'AUTH' | WorkspaceScope | null>('TEACHER');

  const [selectedClassId, setSelectedClassId] = useState<string>('12A1');
  const [students, setStudents] = useState<StudentGradeRow[]>(INITIAL_STUDENTS);
  const [sheetLockedS3, setSheetLockedS3] = useState<boolean>(false);
  const [appeals, setAppeals] = useState<GradeAppealItem[]>(INITIAL_APPEALS);
  const [wormLogs, setWormLogs] = useState<WormAuditEntry[]>(INITIAL_WORM_LOGS);
  const [attemptsUsed, setAttemptsUsed] = useState<number>(1);
  const [tuitionPaid, setTuitionPaid] = useState<boolean>(false);

  const [stepUpModalOpen, setStepUpModalOpen] = useState<boolean>(false);
  const [stepUpTargetAcr, setStepUpTargetAcr] = useState<'S2' | 'S3'>('S3');
  const [stepUpContext, setStepUpContext] = useState<string>('GRADE_LOCK_S3');
  const [pendingStepUpCallback, setPendingStepUpCallback] = useState<(() => void) | null>(null);

  const [alertBanner, setAlertBanner] = useState<{
    type: 'success' | 'error';
    title: string;
    detail: string;
    traceId?: string;
    errorCode?: string;
  } | null>(null);

  const currentScreenDef =
    MASTER_SITEMAP_28.find((s) => s.code === activeScreen) || MASTER_SITEMAP_28[0];

  const pushWormLog = (
    useCaseCode: string,
    subsystemCode: string,
    actionType: string,
    targetTable: string,
    targetId: string,
    afterState: Record<string, unknown>
  ) => {
    setWormLogs((prev) => {
      const prevHash = prev[0]?.entry_hmac_hash || '0'.repeat(64);
      const nextId = (prev[0]?.id || 0) + 1;
      const randomHex = Array.from({ length: 64 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join('');
      const entry: WormAuditEntry = {
        id: nextId,
        actor_user_id: session.user_id,
        actor_role: session.active_scope,
        acr_level: session.current_acr,
        subsystem_code: subsystemCode,
        use_case_code: useCaseCode,
        action_type: actionType,
        target_table: targetTable,
        target_record_id: targetId,
        before_state: { pii_masked: true, compliance: 'ND-13/2023/ND-CP' },
        after_state: afterState,
        prev_hmac_hash: prevHash,
        entry_hmac_hash: randomHex,
        created_at: new Date().toISOString(),
      };
      return [entry, ...prev];
    });
  };

  const showProblemAlert = (problem: ProblemDetail) => {
    setAlertBanner({
      type: 'error',
      title: `HTTP ${problem.status} · ${problem.title}`,
      detail: problem.detail,
      traceId: problem.traceId,
      errorCode: problem.error_code,
    });
  };

  const notifySuccess = (title: string, detail: string) => {
    setAlertBanner({ type: 'success', title, detail });
  };

  const isParentPortal = session.login_portal === 'PARENTS';
  const canSeeAkademiDashboard =
    session.active_scope === 'BOARD' || session.active_scope === 'ADMIN';

  const getAllowedWorkspaceScreens = (sess: UserSession) => {
    if (sess.active_scope === 'STUDENT' && sess.login_portal === 'PARENTS') {
      return MASTER_SITEMAP_28.filter((s) =>
        (['SCR-STU-01', 'SCR-STU-02', 'SCR-STU-03', 'SCR-STU-06'] as ScreenCode[]).includes(s.code)
      );
    }
    if (sess.active_scope === 'TEACHER' && !sess.homeroom_class) {
      return MASTER_SITEMAP_28.filter(
        (s) => s.zone === 'TEACHER' && s.code !== 'SCR-TCH-05'
      );
    }
    return MASTER_SITEMAP_28.filter((s) => s.zone === sess.active_scope);
  };

  const allowedWorkspaceScreens = getAllowedWorkspaceScreens(session);
  const allowedSelfServiceScreens = MASTER_SITEMAP_28.filter(
    (s) => s.code === 'SCR-AUTH-03' || s.code === 'SCR-AUTH-04'
  );
  const allowedScreenCodes = new Set<ScreenCode>([
    ...allowedWorkspaceScreens.map((s) => s.code),
    ...allowedSelfServiceScreens.map((s) => s.code),
  ]);

  const handleLoginSuccess = (acc: UserSession) => {
    setSession({ ...acc });
    setIsAuthenticated(true);
    setSelectedClassId('12A1');
    setExpandedZone(acc.active_scope);

    if (acc.active_scope === 'BOARD') {
      setViewMode('AKADEMI_DASHBOARD');
      setActiveScreen('SCR-BRD-01');
    } else if (acc.active_scope === 'ADMIN') {
      setViewMode('SCREEN_DETAIL');
      setActiveScreen('SCR-ADM-01');
    } else if (acc.active_scope === 'TEACHER') {
      setViewMode('SCREEN_DETAIL');
      setActiveScreen('SCR-TCH-02');
    } else if (acc.login_portal === 'PARENTS') {
      setViewMode('SCREEN_DETAIL');
      setActiveScreen('SCR-STU-02');
    } else {
      setViewMode('SCREEN_DETAIL');
      setActiveScreen('SCR-STU-01');
    }

    const portalLabel =
      acc.login_portal === 'PARENTS'
        ? 'Cổng Phụ huynh (Parents)'
        : 'Cổng Cán bộ, Giáo viên & Học sinh (Staff & Student)';
    notifySuccess(
      `UC-01 · Đăng nhập thành công: ${acc.full_name}`,
      `${portalLabel} · Phạm vi menu đã được lọc riêng theo quyền [${acc.active_scope}].`
    );
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setAlertBanner(null);
    setViewMode('SCREEN_DETAIL');
  };

  const handleSelectPresetAccount = (username: string) => {
    const acc = PRESET_ACCOUNTS[username];
    if (!acc) return;
    handleLoginSuccess(acc);
  };

  const handleSwitchWorkspace = async (target: WorkspaceScope, targetScreen?: ScreenCode) => {
    const roleMap: Record<WorkspaceScope, string> = {
      ADMIN: 'ROLE_ADMIN',
      BOARD: 'ROLE_BOARD',
      TEACHER: 'ROLE_TEACHER',
      STUDENT: 'ROLE_STUDENT',
    };
    const reqRole = roleMap[target];
    if (!session.roles.includes(reqRole)) {
      showProblemAlert({
        type: 'https://authshield.edu.vn/errors/workspace_role_missing',
        title: 'Workspace Switch Denied (PEP Guard)',
        status: 403,
        detail: `Tài khoản '${session.username}' chỉ sở hữu [${session.roles.join(', ')}], không có quyền chuyển sang góc '${target}' (${reqRole}).`,
        error_code: 'WORKSPACE_ROLE_MISSING',
        traceId: `tr-${Math.random().toString(16).slice(2, 14)}`,
      });
      return;
    }

    await callMockerApi('/api/auth/switch-context', session, {
      method: 'POST',
      body: JSON.stringify({ username: session.username, target_workspace: target }),
    });

    const oldScope = session.active_scope;
    const nextScreen = targetScreen || DEFAULT_SCREEN_BY_SCOPE[target];
    setSession((prev) => ({
      ...prev,
      active_scope: target,
      access_token: `eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.${prev.username}.${target}.${prev.current_acr}`,
    }));
    setExpandedZone(target);
    setActiveScreen(nextScreen);
    setViewMode(target === 'BOARD' ? 'AKADEMI_DASHBOARD' : 'SCREEN_DETAIL');
    pushWormLog('UC-04', 'PH1_AUTH', 'WORKSPACE_SWITCH', 'workspace_switch_logs', session.username, {
      from_workspace: oldScope,
      to_workspace: target,
    });
    notifySuccess(
      `UC-04 · Đã chuyển góc làm việc: ${oldScope} → ${target} (${nextScreen})`,
      `Menu bên trái đã tự động lọc lại chỉ hiển thị các chức năng của quyền ${target}.`
    );
  };

  const navigateToScreen = (code: ScreenCode) => {
    const scr = MASTER_SITEMAP_28.find((s) => s.code === code);
    if (!scr) return;
    if (!allowedScreenCodes.has(code)) {
      showProblemAlert({
        type: 'https://authshield.edu.vn/errors/rbac_menu_forbidden',
        title: 'Truy cập bị từ chối (RBAC Menu Guard)',
        status: 403,
        detail: `Tài khoản '${session.full_name}' (${session.active_scope}) không có quyền truy cập màn hình ${code} (${scr.shortTitle}).`,
        error_code: 'RBAC_SCREEN_FORBIDDEN',
        traceId: `tr-${Math.random().toString(16).slice(2, 14)}`,
      });
      return;
    }
    setViewMode('SCREEN_DETAIL');
    setExpandedZone(scr.zone);
    setActiveScreen(scr.code);
  };

  const handleTriggerLockoutDemo = async () => {
    const res = await callMockerApi('/api/auth/login', session, {
      method: 'POST',
      body: JSON.stringify({ username: session.username, password: 'wrong_lockout' }),
    });
    if (!res.ok && res.problem) {
      pushWormLog('UC-01', 'PH1_AUTH', 'PROGRESSIVE_LOCKOUT_423', 'users', session.username, {
        locked_duration: '15 minutes',
      });
      showProblemAlert(res.problem);
    }
  };

  const openStepUpModal = (
    targetAcr: 'S2' | 'S3',
    contextLabel: string,
    onVerified?: () => void
  ) => {
    setStepUpTargetAcr(targetAcr);
    setStepUpContext(contextLabel);
    setPendingStepUpCallback(() => onVerified || null);
    setStepUpModalOpen(true);
  };

  const handleConfirmStepUp = async (
    targetAcr: 'S2' | 'S3',
    method: 'TOTP_S2' | 'SMS_OTP_S2' | 'SOFT_HSM_S3' | 'FIDO2_PKI_S3',
    pinOrOtp: string
  ) => {
    await callMockerApi('/api/auth/step-up/s3', session, {
      method: 'POST',
      body: JSON.stringify({
        username: session.username,
        target_acr: targetAcr,
        method,
        pin_or_passkey: pinOrOtp,
        action_context: stepUpContext,
      }),
    });
    const sig = `${targetAcr}-${method}-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
    setSession((prev) => ({ ...prev, current_acr: targetAcr, s3_signature: sig }));
    setStepUpModalOpen(false);
    pushWormLog('UC-02', 'PH1_AUTH', `STEP_UP_${targetAcr}_VERIFIED`, 'step_up_challenges', session.username, {
      method,
      action_context: stepUpContext,
      signature: sig,
    });
    notifySuccess(
      `UC-02 · Đã nâng cấp phiên lên ACR=${targetAcr} (${method})`,
      `Chữ ký / Xác thực: ${sig}.`
    );
    if (pendingStepUpCallback) {
      pendingStepUpCallback();
      setPendingStepUpCallback(null);
    }
  };

  const handleSelectTeacherClass = async (classId: string) => {
    if (!session.assigned_classes.includes(classId)) {
      const res = await callMockerApi(`/api/v1/classes/${classId}/grades`, session, {
        method: 'PUT',
        body: JSON.stringify({
          student_code: 'HS001',
          class_id: classId,
          tx1: 8,
          tx2: 8,
          midterm: 8,
          final_exam: 8,
        }),
      });
      if (!res.ok && res.problem) {
        pushWormLog(
          'ANTI_IDOR_BLOCK',
          'PH3_TEACHING',
          'ACCESS_DENIED_403',
          'exam_grade_sheets',
          classId,
          { attempted_class: classId, assigned_classes: session.assigned_classes }
        );
        showProblemAlert(res.problem);
      }
      return;
    }
    setSelectedClassId(classId);
  };

  const handleUpdateStudentGrade = (
    studentCode: string,
    tx1: number,
    tx2: number,
    exemptTx2: boolean,
    midterm: number,
    finalExam: number
  ) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.student_code !== studentCode) return s;
        const calc = calculateGradeLocal(tx1, tx2, exemptTx2, midterm, finalExam);
        return {
          ...s,
          tx1,
          tx2,
          exempt_tx2: exemptTx2,
          midterm,
          final_exam: finalExam,
          average_score: calc.average_score,
          academic_rank: calc.academic_rank,
        };
      })
    );
  };

  const handleLockGradeSheetS3 = () => {
    if (session.current_acr !== 'S3') {
      openStepUpModal('S3', 'GRADE_LOCK_S3 (SCR-TCH-02 / UC-TCH-07)', () => {
        setSheetLockedS3(true);
        setStudents((prev) => prev.map((s) => ({ ...s, status: 'LOCKED_S3' })));
      });
      return;
    }
    setSheetLockedS3(true);
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'LOCKED_S3' })));
    pushWormLog('UC-TCH-07', 'PH4_EXAM', 'LOCK_GRADE_SHEET_S3', 'exam_grade_sheets', 'GS-2026-HK1-12A1-MATH', {
      class_id: '12A1',
      signature: session.s3_signature,
    });
    notifySuccess(
      'UC-TCH-07 · Đã ký số S3 khóa cứng bảng điểm Lớp 12A1',
      'Mọi chỉnh sửa sau thời điểm này bắt buộc phải đi qua quy trình Phúc khảo Maker-Checker 24h.'
    );
  };

  const handleCreateMakerAppeal = (
    studentCode: string,
    oldScore: number,
    newScore: number,
    reason: string
  ) => {
    const stu = students.find((s) => s.student_code === studentCode);
    const code = `GA-2026-${Math.floor(100 + Math.random() * 900)}`;
    const newAppeal: GradeAppealItem = {
      appeal_code: code,
      grade_sheet_id: 'GS-2026-HK1-12A1-MATH',
      class_id: '12A1',
      student_code: studentCode,
      student_name: stu?.full_name || studentCode,
      score_component: 'FINAL_EXAM',
      old_score: oldScore,
      proposed_new_score: newScore,
      reason,
      evidence_file_uri: `s3://authshield-evidence/appeals/${code}.pdf`,
      maker_id: session.user_id,
      maker_username: session.username,
      maker_s3_sig: `SIG-MAKER-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
      checker_id: null,
      checker_s3_sig: null,
      status: 'PENDING_APPROVAL',
      unlock_window_hours: 24,
      unlock_expires_at: null,
      created_at: new Date().toISOString(),
    };
    setAppeals((prev) => [newAppeal, ...prev]);
    pushWormLog('UC-TCH-08', 'PH4_EXAM', 'CREATE_APPEAL_MAKER', 'grade_appeals', code, {
      student_code: studentCode,
      proposed_new_score: newScore,
    });
    notifySuccess(
      `SCR-TCH-03 / UC-TCH-08 · Đã tạo đơn đề nghị mở khóa sửa điểm ${code} (Maker)`,
      'Chuyển sang SCR-BRD-04 (Tài khoản Hiệu Trưởng) để phê duyệt mở khóa 24 giờ.'
    );
  };

  const handleApproveAppealChecker = async (appealCode: string, simulateSelfApprovalSod02: boolean) => {
    if (session.current_acr !== 'S3') {
      openStepUpModal('S3', `APPEAL_APPROVE_S3 (${appealCode})`);
      return;
    }

    const checkerId = simulateSelfApprovalSod02
      ? '8f14e45f-ceea-467a-a830-15b3a7490101'
      : '22222222-3333-4444-5555-666666666602';

    const res = await callMockerApi('/api/v1/board/appeals/approve', session, {
      method: 'POST',
      body: JSON.stringify({
        appeal_id: appealCode,
        decision: 'APPROVED',
        checker_id: checkerId,
      }),
    });

    if (!res.ok && res.problem) {
      pushWormLog('SOD_02_BLOCK', 'PH4_EXAM', 'ACCESS_DENIED_403', 'grade_appeals', appealCode, {
        reason: 'maker_id == checker_id blocked by SoD-02',
      });
      showProblemAlert(res.problem);
      return;
    }

    const checkerSig = `SIG-CHECKER-S3-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
    setAppeals((prev) =>
      prev.map((a) =>
        a.appeal_code === appealCode
          ? {
              ...a,
              status: 'APPROVED',
              checker_id: checkerId,
              checker_s3_sig: checkerSig,
              unlock_expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
            }
          : a
      )
    );
    setSheetLockedS3(false);
    setStudents((prev) =>
      prev.map((s) => (s.student_code === 'HS002' ? { ...s, status: 'UNLOCKED_FOR_EDIT' } : s))
    );
    pushWormLog('UC-BRD-06', 'PH4_EXAM', 'UNLOCK_MAKER_CHECKER_24H', 'grade_appeals', appealCode, {
      checker_sig: checkerSig,
      window_hours: 24,
    });
    notifySuccess(
      `SCR-BRD-04 / UC-BRD-06 · Đã phê duyệt đơn ${appealCode} & Mở khóa sửa điểm 24 giờ!`,
      `Đã kiểm chứng SoD-02 (Maker ≠ Checker) và lưu chữ ký kép vào WORM Audit.`
    );
  };

  const presetStyle = LAYOUT_SIDEBAR_STYLES[layoutPreset];
  const isWhiteSidebar = layoutPreset === 5 || layoutPreset === 6;

  const recentStudentsList = [
    { name: 'Samantha William (Nguyễn Hải An)', cls: 'Class VII A · 12A1', color: 'bg-[#4D44B5]' },
    { name: 'Tony Soap (Trần Minh Châu)', cls: 'Class VII B · 12A1', color: 'bg-[#FB7D5B]' },
    { name: 'Karen Hope (Lê Quốc Bảo)', cls: 'Web Developer · 12A1', color: 'bg-[#FCC43E]' },
    { name: 'Jordan Nico (Phạm Hoàng Long)', cls: 'Class VII A · 12A1', color: 'bg-[#4CBC9A]' },
    { name: 'Nadila Adja (Hoàng Minh Tuấn)', cls: 'Class VII B · 10A1', color: 'bg-[#303972]' },
  ];

  const messagesList = [
    { name: 'Samantha William', time: '12:45 PM', msg: 'Em đã nộp bài tập Tích phân #45 (SHA-256)...' },
    { name: 'Tony Soap (Maker GV)', time: '12:45 PM', msg: 'Đơn phúc khảo GA-2026-089 chờ Checker duyệt S3...' },
    { name: 'Karen Hope (MOET Sync)', time: '12:45 PM', msg: 'Đã đồng bộ 1,240 học bạ điện tử lên Bộ GD&ĐT...' },
    { name: 'Jordan Nico (VNPAY)', time: '12:45 PM', msg: 'Webhook HMAC-SHA256 gạch nợ học phí HK1...' },
  ];

  const roleSidebarMeta: Record<
    WorkspaceScope,
    { icon: string; label: string; badge: string }
  > = {
    ADMIN: { icon: '⚙️', label: 'Quản trị & WORM', badge: 'Quản trị Hệ thống' },
    BOARD: { icon: '🏛️', label: 'Ban Giám hiệu', badge: 'Ban Giám hiệu' },
    TEACHER: { icon: '👨‍🏫', label: 'Giáo viên', badge: 'Giáo viên Bộ môn' },
    STUDENT: isParentPortal
      ? { icon: '👨‍👩‍👧', label: 'Phụ huynh', badge: 'Phụ huynh Học sinh' }
      : { icon: '🎓', label: 'Học sinh', badge: 'Học sinh' },
  };
  const activeRoleMeta = roleSidebarMeta[session.active_scope];

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${
        isDark
          ? 'theme-dark bg-[#16171B] text-white'
          : 'theme-light bg-[#F3F4FF] text-[#303972]'
      }`}
    >
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* ====================================================================
            1. AKADEMI LEFT SIDEBAR (Strict RBAC: Chỉ hiển thị menu của tài khoản đang đăng nhập)
            ==================================================================== */}
        <aside
          className={`w-full shrink-0 lg:w-64 flex flex-col justify-between p-5 select-none transition-colors ${presetStyle.sidebarBg}`}
        >
          <div>
            {/* Brand Logo: Orange rounded square "A" + "Akademi" */}
            <div className="flex items-center gap-3 px-2 pb-5">
              <div className="keep-white-text flex h-10 w-10 items-center justify-center rounded-xl bg-[#FB7D5B] text-xl font-black text-white shadow-md">
                A
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight">Akademi</div>
                <div className="text-[10px] opacity-80">AuthShield-LMS · V2.1</div>
              </div>
            </div>

            {/* Active User Identity Badge (Click để mở trang Hồ sơ) */}
            <button
              type="button"
              onClick={() => setViewMode('USER_PROFILE')}
              className="mb-5 w-full rounded-2xl bg-white/10 p-3 text-left backdrop-blur-sm transition hover:bg-white/20"
            >
              <div className="flex items-center gap-2.5">
                <div className="keep-white-text flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FB7D5B] text-xs font-extrabold text-white">
                  {session.full_name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold">{session.full_name}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] opacity-85">
                    <span className="rounded bg-white/20 px-1.5 py-0.5 font-semibold">
                      {activeRoleMeta.badge}
                    </span>
                    <span className="font-mono">ACR:{session.current_acr}</span>
                  </div>
                </div>
              </div>
            </button>

            {/* Primary Menu Groups — STRICTLY FILTERED BY LOGGED-IN ACCOUNT */}
            <nav className="space-y-1.5 text-xs">
              {/* Akademi Master Dashboard (Chỉ dành cho Ban Giám hiệu & Quản trị viên) */}
              {canSeeAkademiDashboard && (
                <div>
                  <button
                    onClick={() => setViewMode('AKADEMI_DASHBOARD')}
                    className={`flex w-full items-center justify-between rounded-l-full px-4 py-3 font-bold transition ${
                      viewMode === 'AKADEMI_DASHBOARD'
                        ? isWhiteSidebar
                          ? 'bg-[#4D44B5] text-white keep-white-text'
                          : 'bg-[#F3F4FF] text-[#4D44B5]'
                        : 'opacity-90 hover:bg-white/10 hover:opacity-100'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span>🏠</span>
                      <span>Dashboard</span>
                    </span>
                    <span>▾</span>
                  </button>
                  <div className="mt-1 ml-6 space-y-1 border-l border-current/25 pl-3 text-[11px]">
                    <button
                      onClick={() => {
                        setIsDark(false);
                        setViewMode('AKADEMI_DASHBOARD');
                      }}
                      className={`block w-full py-1 text-left ${
                        !isDark && viewMode === 'AKADEMI_DASHBOARD' ? 'font-extrabold underline' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      Dashboard Light
                    </button>
                    <button
                      onClick={() => {
                        setIsDark(true);
                        setViewMode('AKADEMI_DASHBOARD');
                      }}
                      className={`block w-full py-1 text-left ${
                        isDark && viewMode === 'AKADEMI_DASHBOARD' ? 'font-extrabold underline' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      Dashboard Dark
                    </button>
                  </div>
                </div>
              )}

              {/* Active Role Workspace Menu (Chỉ hiển thị đúng các màn hình của tài khoản) */}
              <div className="pt-1">
                <button
                  onClick={() =>
                    setExpandedZone(
                      expandedZone === session.active_scope ? null : session.active_scope
                    )
                  }
                  className={`flex w-full items-center justify-between rounded-l-full px-4 py-2.5 font-bold transition ${
                    viewMode === 'SCREEN_DETAIL' && currentScreenDef.zone === session.active_scope
                      ? isWhiteSidebar
                        ? 'bg-[#4D44B5] text-white keep-white-text'
                        : 'bg-[#F3F4FF] text-[#4D44B5]'
                      : 'hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span>{activeRoleMeta.icon}</span>
                    <span>
                      {activeRoleMeta.label} ({allowedWorkspaceScreens.length})
                    </span>
                  </span>
                  <span>{expandedZone === session.active_scope ? '▾' : '›'}</span>
                </button>
                <div className="mt-1.5 ml-5 space-y-1 border-l border-current/25 pl-3">
                  {allowedWorkspaceScreens.map((scr) => {
                    const isCurrent =
                      viewMode === 'SCREEN_DETAIL' && activeScreen === scr.code;
                    return (
                      <button
                        key={scr.code}
                        onClick={() => navigateToScreen(scr.code)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[11.5px] transition ${
                          isCurrent
                            ? isWhiteSidebar
                              ? 'bg-[#4D44B5]/15 font-extrabold text-[#4D44B5]'
                              : 'bg-white/20 font-extrabold text-white shadow-sm'
                            : 'opacity-85 hover:bg-white/10 hover:opacity-100'
                        }`}
                      >
                        <span className="truncate">{scr.shortTitle}</span>
                        <span className="ml-1.5 font-mono text-[9.5px] opacity-80">
                          {scr.code.split('-')[2]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Self-Service Security Menu (Thiết bị & Tài khoản cá nhân) */}
              <div className="pt-3">
                <div className="px-4 pb-1 text-[10px] font-bold uppercase tracking-wider opacity-65">
                  Tài khoản & Bảo mật
                </div>
                <div className="ml-5 space-y-1 border-l border-current/20 pl-3">
                  {allowedSelfServiceScreens.map((scr) => {
                    const isCurrent =
                      viewMode === 'SCREEN_DETAIL' && activeScreen === scr.code;
                    return (
                      <button
                        key={scr.code}
                        onClick={() => navigateToScreen(scr.code)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[11px] transition ${
                          isCurrent
                            ? isWhiteSidebar
                              ? 'bg-[#4D44B5]/15 font-extrabold text-[#4D44B5]'
                              : 'bg-white/20 font-extrabold text-white'
                            : 'opacity-80 hover:bg-white/10 hover:opacity-100'
                        }`}
                      >
                        <span className="truncate">{scr.shortTitle}</span>
                        <span className="ml-1.5 font-mono text-[9.5px] opacity-75">
                          {scr.code.split('-')[2]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="mt-6 border-t border-current/15 pt-4 text-[11px] opacity-75">
            <div className="font-bold">School Admission Dashboard</div>
            <div className="mt-0.5">AuthShield-LMS · Zero Trust V2.1</div>
          </div>
        </aside>

        {/* ====================================================================
            2. CENTER MAIN CANVAS (Top Bar + Akademi Dashboard OR 28 Screen Detail)
            ==================================================================== */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Akademi Top Bar */}
          <header
            className={`sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition-colors ${
              presetStyle.headerAccent
                ? presetStyle.headerAccent
                : isDark
                ? 'bg-[#16171B]/95 border-b border-white/10'
                : 'bg-[#F3F4FF]/95'
            }`}
          >
            <div className="flex items-center gap-3">
              {canSeeAkademiDashboard && (
                <button
                  onClick={() => setViewMode(viewMode === 'AKADEMI_DASHBOARD' ? 'SCREEN_DETAIL' : 'AKADEMI_DASHBOARD')}
                  className="rounded-xl p-2 hover:bg-black/5"
                  title="Chuyển giữa Akademi Overview và Màn hình Nghiệp vụ"
                >
                  ⠿
                </button>
              )}
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">
                  {viewMode === 'USER_PROFILE'
                    ? 'Hồ sơ cá nhân'
                    : viewMode === 'AKADEMI_DASHBOARD' && canSeeAkademiDashboard
                    ? 'Dashboard'
                    : `${currentScreenDef.code} · ${currentScreenDef.shortTitle}`}
                </h1>
                <div className="text-[11px] opacity-75">
                  Cổng: <b>{isParentPortal ? 'Parents' : 'Staff & Student'}</b> · Quyền:{' '}
                  <b>{activeRoleMeta.badge}</b> · ACR: <b>{session.current_acr}</b> · Kỳ:{' '}
                  <b>{academicContext}</b>
                </div>
              </div>
            </div>

            {/* Top Bar Controls: Layout Presets (1..6), Workspace Switcher (Dual-Role), Step-Up S3, Dark/Light, Logout */}
            <div className="flex flex-wrap items-center gap-2">
              {/* 6 Layout Variations Selector from screenshots 3 & 4 */}
              <select
                aria-label="Chọn Layout Akademi"
                value={layoutPreset}
                onChange={(e) => setLayoutPreset(Number(e.target.value) as LayoutPreset)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
                  isDark
                    ? 'border-white/15 bg-[#21232B] text-white'
                    : 'border-[#E6E8F8] bg-white text-[#303972]'
                }`}
              >
                <option value={1}>🎨 Theme: Creative Purple</option>
                <option value={2}>🔴 Layout 1: Crimson Sidebar</option>
                <option value={3}>🌑 Layout 2: Dark Navy Sidebar</option>
                <option value={4}>🔵 Layout 3: Royal Blue Sidebar</option>
                <option value={5}>🟣 Layout 4: Purple Topbar</option>
                <option value={6}>🍷 Layout 5: Plum Topbar</option>
              </select>

              {/* Workspace Switcher Pill (UC-04 — Chỉ hiện khi tài khoản có >= 2 vai trò kiêm nhiệm) */}
              {session.roles.length >= 2 && (
                <div
                  className={`flex items-center rounded-full border p-0.5 text-xs ${
                    isDark ? 'border-white/15 bg-[#21232B]' : 'border-[#E6E8F8] bg-white'
                  }`}
                >
                  <button
                    onClick={() => handleSwitchWorkspace('BOARD')}
                    className={`rounded-full px-3 py-1 font-bold transition ${
                      session.active_scope === 'BOARD'
                        ? 'keep-white-text bg-[#4D44B5] text-white'
                        : 'opacity-70'
                    }`}
                  >
                    BOARD
                  </button>
                  <button
                    onClick={() => handleSwitchWorkspace('TEACHER')}
                    className={`rounded-full px-3 py-1 font-bold transition ${
                      session.active_scope === 'TEACHER'
                        ? 'keep-white-text bg-[#FB7D5B] text-white'
                        : 'opacity-70'
                    }`}
                  >
                    TEACHER
                  </button>
                </div>
              )}

              {/* Step-Up S3 Button */}
              <button
                onClick={() => openStepUpModal('S3', 'STEP_UP_HSM_S3')}
                className="keep-white-text rounded-full bg-[#FB7D5B] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
              >
                🔐 ACR:{session.current_acr} (Step-Up S3)
              </button>

              {/* Light / Dark Mode Toggle Icon Button */}
              <button
                onClick={() => setIsDark(!isDark)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition ${
                  isDark
                    ? 'border-white/15 bg-[#21232B] text-amber-300'
                    : 'border-[#E6E8F8] bg-white text-[#303972]'
                }`}
                title="Chuyển đổi Creative Light / Creative Dark"
              >
                {isDark ? '☀️' : '🌙'}
              </button>

              {/* Toggle Right Panel */}
              <button
                onClick={() => setShowRightPanel(!showRightPanel)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition ${
                  isDark
                    ? 'border-white/15 bg-[#21232B] text-white'
                    : 'border-[#E6E8F8] bg-white text-[#303972]'
                }`}
                title="Ẩn/Hiện cột Hoạt động bên phải"
              >
                💬
              </button>

              {/* Notification Bell + Red Count Badge + User Avatar Dropdown (Matches Reference Screenshot 1:1) */}
              <div className="relative flex items-center gap-2.5 pl-1 select-none">
                <button
                  type="button"
                  onClick={() =>
                    notifySuccess(
                      'Thông báo hệ thống',
                      'Không có cảnh báo bảo mật chưa đọc trong phiên hiện tại.'
                    )
                  }
                  className="relative flex items-center gap-1 rounded-full p-1 text-[#F26722] hover:bg-black/5 transition"
                  title="Thông báo"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9"
                    />
                  </svg>
                  <span className="keep-white-text flex h-4 min-w-[16px] items-center justify-center rounded bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                    0
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="relative h-9 w-9 overflow-hidden rounded-full bg-gradient-to-b from-[#3b4b75] via-[#6d7ea8] to-[#e68a4d] ring-2 ring-white shadow-sm hover:ring-[#F26722] transition flex items-end justify-center"
                  title="Hồ sơ cá nhân & Đăng xuất"
                >
                  <svg viewBox="0 0 120 120" className="h-8 w-8 text-[#0b132b]/90" fill="currentColor">
                    <circle cx="60" cy="44" r="22" />
                    <path d="M22 116c2-24 18-38 38-38s36 14 38 38H22z" />
                  </svg>
                </button>

                {profileMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setProfileMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-11 z-40 w-52 overflow-hidden rounded-md border border-slate-200 bg-white py-1 text-slate-800 shadow-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setViewMode('USER_PROFILE');
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-bold text-slate-800 hover:bg-slate-100 transition"
                      >
                        <svg className="h-5 w-5 shrink-0 text-[#F26722]" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4.33 0-8 2.17-8 5v1h16v-1c0-2.83-3.67-5-8-5z" />
                        </svg>
                        <span className="truncate">{session.username}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setViewMode('USER_PROFILE');
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
                      >
                        <svg className="h-5 w-5 shrink-0 text-[#F26722]" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3zm-7 9.18V16l7 3.82L19 16v-3.82L12 16l-7-3.82z" />
                        </svg>
                        <span className="truncate">AuthShield Hà Nội</span>
                      </button>

                      <div className="my-0.5 border-t border-slate-100" />

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          handleLogout();
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-100 transition"
                      >
                        <svg className="h-5 w-5 shrink-0 text-[#F26722]" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M10 17v-2h7v-6h-7V7l-5 5 5 5zm9-14H5a2 2 0 0 0-2 2v4h2V5h14v14H5v-4H3v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" />
                        </svg>
                        <span>Logout</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Main Content Padding */}
          <main className="flex-1 px-6 pb-8">
            {/* Mode Switch Pill Bar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {canSeeAkademiDashboard && (
                  <button
                    onClick={() => setViewMode('AKADEMI_DASHBOARD')}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      viewMode === 'AKADEMI_DASHBOARD'
                        ? 'keep-white-text bg-[#4D44B5] text-white shadow-sm'
                        : isDark
                        ? 'bg-[#21232B] text-slate-300'
                        : 'bg-white text-[#303972]'
                    }`}
                  >
                    📊 Akademi Master Dashboard
                  </button>
                )}
                <button
                  onClick={() => setViewMode('SCREEN_DETAIL')}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    viewMode === 'SCREEN_DETAIL' || !canSeeAkademiDashboard
                      ? 'keep-white-text bg-[#FB7D5B] text-white shadow-sm'
                      : isDark
                      ? 'bg-[#21232B] text-slate-300'
                      : 'bg-white text-[#303972]'
                  }`}
                >
                  🗂️ {activeRoleMeta.label} ({activeScreen})
                </button>
              </div>

              <select
                value={academicContext}
                onChange={(e) => setAcademicContext(e.target.value)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  isDark
                    ? 'border-white/15 bg-[#21232B] text-white'
                    : 'border-[#E6E8F8] bg-white text-[#303972]'
                }`}
              >
                <option value="2026-2027-HK1">📅 Năm học 2026–2027 · Học kỳ I (Khóa sổ sau 14 ngày)</option>
                <option value="2026-2027-HK2">📅 Năm học 2026–2027 · Học kỳ II (UPCOMING)</option>
                <option value="2025-2026-ALL">📅 Năm học 2025–2026 · Cả năm (ARCHIVED_LOCKED)</option>
              </select>
            </div>

            {/* Notification Toast */}
            {alertBanner && (
              <div
                className={`mb-5 flex items-start justify-between gap-4 rounded-2xl border p-4 shadow-sm ${
                  alertBanner.type === 'error'
                    ? 'border-[#FF4550]/40 bg-[#FF4550]/10 text-[#FF4550]'
                    : 'border-[#4CBC9A]/40 bg-[#4CBC9A]/10 text-[#1f9d78]'
                }`}
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{alertBanner.title}</span>
                    {alertBanner.errorCode && (
                      <span className="rounded bg-[#FF4550]/20 px-2 py-0.5 font-mono text-[10px] font-bold">
                        {alertBanner.errorCode}
                      </span>
                    )}
                    {alertBanner.traceId && (
                      <span className="rounded bg-black/10 px-2 py-0.5 font-mono text-[10px]">
                        traceId: {alertBanner.traceId}
                      </span>
                    )}
                  </div>
                  <p className={isDark ? 'text-slate-200' : 'text-[#303972]'}>{alertBanner.detail}</p>
                </div>
                <button
                  onClick={() => setAlertBanner(null)}
                  className="rounded-lg px-2 py-1 text-xs opacity-70 hover:opacity-100"
                >
                  ✕
                </button>
              </div>
            )}

            {viewMode === 'USER_PROFILE' ? (
              <UserProfileView
                session={session}
                isDark={isDark}
                onBackHome={() =>
                  setViewMode(canSeeAkademiDashboard ? 'AKADEMI_DASHBOARD' : 'SCREEN_DETAIL')
                }
              />
            ) : viewMode === 'AKADEMI_DASHBOARD' ? (
              <AkademiHeroDashboard
                isDark={isDark}
                onNavigateScreen={(code) => navigateToScreen(code)}
                onNotify={notifySuccess}
              />
            ) : (
              <div className="space-y-5">
                {/* Active Screen Metadata Header Card */}
                <div
                  className={`rounded-[20px] border p-5 shadow-sm ${
                    isDark ? 'border-white/10 bg-[#21232B]' : 'border-[#E6E8F8] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="keep-white-text rounded-full bg-[#4D44B5] px-3 py-1 font-mono font-bold text-white">
                        {currentScreenDef.code}
                      </span>
                      <span className="rounded-full bg-[#4D44B5]/10 px-3 py-1 font-mono font-semibold text-[#4D44B5]">
                        {currentScreenDef.route}
                      </span>
                      <span className="rounded-full bg-[#FB7D5B]/15 px-3 py-1 font-semibold text-[#FB7D5B]">
                        {currentScreenDef.useCases}
                      </span>
                      <span className="font-mono text-[11px] opacity-75">
                        DB: [{currentScreenDef.tables}]
                      </span>
                    </div>
                    <span className="rounded-full bg-[#FCC43E]/20 px-3 py-1 text-[11px] font-bold text-[#d97706]">
                      🛡️ {currentScreenDef.securityNote}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold">{currentScreenDef.title}</h2>
                </div>

                {/* Render Zone 0..4 */}
                {currentScreenDef.zone === 'AUTH' && (
                  <AuthPortalZone
                    activeScreen={activeScreen}
                    session={session}
                    onSelectScreen={(code) => setActiveScreen(code)}
                    onLoginSuccess={(u) => handleSelectPresetAccount(u)}
                    onSwitchWorkspace={(ws) => handleSwitchWorkspace(ws)}
                    onTriggerLockout423={handleTriggerLockoutDemo}
                    onOpenStepUpModal={(acr, ctx) => openStepUpModal(acr, ctx)}
                    onNotify={notifySuccess}
                  />
                )}

                {currentScreenDef.zone === 'ADMIN' && (
                  <AdminWorkspace
                    activeScreen={activeScreen}
                    session={session}
                    wormLogs={wormLogs}
                    onRequireStepUpS3={(ctx, cb) => openStepUpModal('S3', ctx, cb)}
                    onNotify={notifySuccess}
                  />
                )}

                {currentScreenDef.zone === 'BOARD' && (
                  <BoardWorkspace
                    activeScreen={activeScreen}
                    session={session}
                    appeals={appeals}
                    onApproveAppealChecker={handleApproveAppealChecker}
                    onRequireStepUpS3={(ctx, cb) => openStepUpModal('S3', ctx, cb)}
                    onNotify={notifySuccess}
                  />
                )}

                {currentScreenDef.zone === 'TEACHER' && (
                  <TeacherWorkspace
                    activeScreen={activeScreen}
                    session={session}
                    selectedClassId={selectedClassId}
                    students={students}
                    appeals={appeals}
                    sheetLockedS3={sheetLockedS3}
                    onSelectClass={handleSelectTeacherClass}
                    onUpdateStudentGrade={handleUpdateStudentGrade}
                    onLockGradeSheetS3={handleLockGradeSheetS3}
                    onCreateMakerAppeal={handleCreateMakerAppeal}
                    onNotify={notifySuccess}
                  />
                )}

                {currentScreenDef.zone === 'STUDENT' && (
                  <StudentWorkspace
                    activeScreen={activeScreen}
                    session={session}
                    attemptsUsed={attemptsUsed}
                    maxAttempts={3}
                    tuitionPaid={tuitionPaid}
                    onSubmitAssignment={() => {
                      if (attemptsUsed >= 3) {
                        showProblemAlert({
                          type: 'https://authshield.edu.vn/errors/max_attempts_exceeded',
                          title: 'Max Attempts Exceeded (SCR-STU-04)',
                          status: 400,
                          detail: 'Đã hết số lượt nộp bài cho phép (3/3 lượt)!',
                          error_code: 'MAX_ATTEMPTS_EXCEEDED',
                          traceId: `tr-${Math.random().toString(16).slice(2, 14)}`,
                        });
                        return;
                      }
                      const next = attemptsUsed + 1;
                      setAttemptsUsed(next);
                      notifySuccess(
                        `SCR-STU-04 · Nộp bài lần ${next}/3 thành công! (Nộp muộn 30 phút, trừ 10% điểm)`,
                        'Tệp bài làm đã lưu vào MinIO/S3 kèm mã băm SHA-256. Điểm gốc 9.0 → Sau trừ phạt: 8.1.'
                      );
                    }}
                    onPayTuitionVnpay={() => {
                      setTuitionPaid(true);
                      pushWormLog(
                        'UC-STU-12',
                        'PH5_LMS_FIN',
                        'TUITION_PAYMENT_VNPAY_HMAC',
                        'tuition_payments',
                        'INV-2026-HK1-HS001',
                        { amount_paid: 1500000, e_receipt: 'EREC-VNPAY-2026-8812' }
                      );
                      notifySuccess(
                        'SCR-STU-06 · Thanh toán học phí 1,500,000 VNĐ thành công qua VNPAY!',
                        'Đã đối soát chữ ký Webhook HMAC-SHA256 và phát hành Biên lai điện tử EREC-VNPAY-2026-8812.'
                      );
                    }}
                    onTestStudentIdorViolation={async () => {
                      const res = await callMockerApi('/api/v1/student/portal?studentCode=HS002', session);
                      if (!res.ok && res.problem) {
                        pushWormLog(
                          'UC-STU-01',
                          'PH5_LMS_FIN',
                          'ACCESS_DENIED_403',
                          'student_profiles',
                          'HS002',
                          { reason: 'Gateway Anti-IDOR student_id != token.sub' }
                        );
                        showProblemAlert(res.problem);
                      }
                    }}
                    onRequireStepUpS2={(ctx, cb) => openStepUpModal('S2', ctx, cb)}
                    onNotify={notifySuccess}
                  />
                )}
              </div>
            )}
          </main>
        </div>

        {/* ====================================================================
            3. AKADEMI RIGHT ACTIVITY PANEL (Recent Students, Messages, Foods Menu)
            ==================================================================== */}
        {showRightPanel && (
          <aside
            className={`w-full shrink-0 border-l p-6 xl:w-80 space-y-6 ${
              isDark
                ? 'border-white/10 bg-[#21232B] text-white'
                : 'border-[#E6E8F8] bg-white text-[#303972]'
            }`}
          >
            {/* Recent Students Section */}
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">Recent Students</h3>
                  <p className="text-[11px] text-[#A098AE]">You have 456 Students</p>
                </div>
                <button
                  onClick={() => navigateToScreen('SCR-ADM-04')}
                  className="keep-white-text flex h-9 w-9 items-center justify-center rounded-full bg-[#4D44B5] text-base font-bold text-white shadow-md hover:opacity-90"
                  title="Thêm Học sinh mới (SCR-ADM-04)"
                >
                  +
                </button>
              </div>

              <div className="mt-4 space-y-3.5">
                {recentStudentsList.map((st, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`keep-white-text flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${st.color}`}
                      >
                        {st.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold">{st.name}</div>
                        <div className="text-[11px] text-[#A098AE]">{st.cls}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => navigateToScreen('SCR-TCH-06')}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#A098AE]/40 text-xs text-[#A098AE] hover:border-[#4D44B5] hover:text-[#4D44B5]"
                    >
                      ✉️
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={() => navigateToScreen('SCR-BRD-02')}
                className={`mt-4 w-full rounded-full py-2.5 text-xs font-bold transition ${
                  isDark
                    ? 'bg-white/10 text-white hover:bg-white/15'
                    : 'bg-[#F3F4FF] text-[#4D44B5] hover:bg-[#e5e7ff]'
                }`}
              >
                View More
              </button>
            </div>

            {/* Messages Section */}
            <div>
              <h3 className="text-sm font-bold">Messages & Security Alerts</h3>
              <div className="mt-4 space-y-3.5">
                {messagesList.map((m, i) => (
                  <div
                    key={i}
                    onClick={() => navigateToScreen('SCR-TCH-06')}
                    className="flex cursor-pointer items-start gap-3 border-b border-[#A098AE]/15 pb-3 last:border-b-0"
                  >
                    <div className="keep-white-text flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#303972] text-xs font-bold text-white">
                      {m.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="truncate text-xs font-bold">{m.name}</span>
                        <span className="text-[10px] text-[#A098AE]">{m.time}</span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#A098AE]">{m.msg}</p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => navigateToScreen('SCR-ADM-06')}
                className={`mt-3 w-full rounded-full py-2.5 text-xs font-bold transition ${
                  isDark
                    ? 'bg-white/10 text-white hover:bg-white/15'
                    : 'bg-[#F3F4FF] text-[#4D44B5] hover:bg-[#e5e7ff]'
                }`}
              >
                View More
              </button>
            </div>

            {/* Current Foods Menu / Campus Services */}
            <div>
              <h3 className="text-sm font-bold">Current Foods Menu</h3>
              <div className="mt-3 space-y-3">
                <div
                  className={`overflow-hidden rounded-2xl border p-3 ${
                    isDark ? 'border-white/10 bg-[#16171B]' : 'border-[#E6E8F8] bg-[#F3F4FF]/60'
                  }`}
                >
                  <div className="flex h-24 items-center justify-center rounded-xl bg-gradient-to-r from-[#FB7D5B] to-[#FCC43E] text-3xl shadow-inner">
                    🥩🍟
                  </div>
                  <div className="mt-2.5 text-xs font-bold">Beef Steak with Fried Potato</div>
                  <div className="text-[11px] text-[#A098AE]">
                    Thực đơn bán trú chuẩn dinh dưỡng học đường
                  </div>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Global Step-Up S2 / S3 Modal */}
      <StepUpS3Modal
        isOpen={stepUpModalOpen}
        targetAcr={stepUpTargetAcr}
        actionContext={stepUpContext}
        onClose={() => setStepUpModalOpen(false)}
        onConfirmStepUp={handleConfirmStepUp}
      />
    </div>
  );
};

export default App;
