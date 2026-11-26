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
import { WorkspaceSwitcher } from './components/workspace-switcher/WorkspaceSwitcher';
import { StepUpS3Modal } from './components/common/StepUpS3Modal';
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

export const App: React.FC = () => {
  const [session, setSession] = useState<UserSession>(PRESET_ACCOUNTS.gv_kiem_pho_ht_01);
  const [academicContext, setAcademicContext] = useState<string>('2026-2027-HK1');
  const [activeScreen, setActiveScreen] = useState<ScreenCode>('SCR-TCH-02');
  const [showAll28InSidebar, setShowAll28InSidebar] = useState<boolean>(true);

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
      title: `HTTP ${problem.status} ${problem.title}`,
      detail: problem.detail,
      traceId: problem.traceId,
      errorCode: problem.error_code,
    });
  };

  const notifySuccess = (title: string, detail: string) => {
    setAlertBanner({ type: 'success', title, detail });
  };

  const handleSelectPresetAccount = (username: string) => {
    const acc = PRESET_ACCOUNTS[username];
    if (!acc) return;
    setSession({ ...acc });
    setSelectedClassId('12A1');
    setActiveScreen(DEFAULT_SCREEN_BY_SCOPE[acc.active_scope]);
    notifySuccess(
      `UC-01 · Đã chuyển phiên SSO sang '${acc.full_name}'`,
      `Roles: [${acc.roles.join(', ')}] · Active Workspace: ${acc.active_scope} · Trang mặc định: ${DEFAULT_SCREEN_BY_SCOPE[acc.active_scope]}`
    );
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
        detail: `Tài khoản '${session.username}' chỉ sở hữu [${session.roles.join(', ')}], không có quyền chuyển sang góc '${target}' (${reqRole}). Chọn tài khoản phù hợp ở góc phải Header để xem phân khu này!`,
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
    setActiveScreen(nextScreen);
    pushWormLog('UC-04', 'PH1_AUTH', 'WORKSPACE_SWITCH', 'workspace_switch_logs', session.username, {
      from_workspace: oldScope,
      to_workspace: target,
    });
    notifySuccess(
      `UC-04 · Đã chuyển góc làm việc: ${oldScope} → ${target} (${nextScreen})`,
      `API Gateway đã cấp Context Token mới với Header X-Workspace-Context: ${target} (Hình 7 Sequence 5.1).`
    );
  };

  const handleSelectSidebarScreen = (scr: (typeof MASTER_SITEMAP_28)[number]) => {
    if (scr.zone === 'AUTH') {
      setActiveScreen(scr.code);
      return;
    }
    if (scr.zone !== session.active_scope) {
      const roleMap: Record<WorkspaceScope, string> = {
        ADMIN: 'ROLE_ADMIN',
        BOARD: 'ROLE_BOARD',
        TEACHER: 'ROLE_TEACHER',
        STUDENT: 'ROLE_STUDENT',
      };
      const neededRole = roleMap[scr.zone];
      if (session.roles.includes(neededRole)) {
        handleSwitchWorkspace(scr.zone, scr.code);
        return;
      }
      // Auto-switch preset account for smooth 28-screen exploration while logging notice
      const matchingAccount = Object.values(PRESET_ACCOUNTS).find(
        (a) => a.active_scope === scr.zone
      );
      if (matchingAccount) {
        setSession({ ...matchingAccount });
        setActiveScreen(scr.code);
        notifySuccess(
          `Đã chuyển sang '${matchingAccount.full_name}' để mở ${scr.code}`,
          `Route: ${scr.route} · Use Case: ${scr.useCases}`
        );
      }
      return;
    }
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
      'Mọi chỉnh sửa sau thời điểm này bắt buộc phải đi qua quy trình Phúc khảo Maker-Checker 24h (SCR-TCH-03 & SCR-BRD-04).'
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
      openStepUpModal('S3', `APPEAL_APPROVE_S3 (${appealCode})`, () => {
        // user can click approve again or we auto-trigger
      });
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
      `Đã kiểm chứng SoD-02 (Maker ≠ Checker) và lưu chữ ký kép (Maker Sig + Checker Sig ${checkerSig}) vào WORM Audit.`
    );
  };

  const zones: { key: 'AUTH' | WorkspaceScope; label: string; badgeColor: string }[] = [
    { key: 'AUTH', label: 'Phân khu 0: Cổng SSO (4 Trang)', badgeColor: 'text-amber-300' },
    { key: 'ADMIN', label: 'Phân khu 1: Admin (6 Trang)', badgeColor: 'text-sky-300' },
    { key: 'BOARD', label: 'Phân khu 2: Ban Lãnh Đạo (6 Trang)', badgeColor: 'text-purple-300' },
    { key: 'TEACHER', label: 'Phân khu 3: Giáo Viên (6 Trang)', badgeColor: 'text-emerald-300' },
    { key: 'STUDENT', label: 'Phân khu 4: Học Sinh (6 Trang)', badgeColor: 'text-orange-300' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Global Top Bar (4 Security Components) */}
      <WorkspaceSwitcher
        session={session}
        academicContext={academicContext}
        activeScreen={activeScreen}
        onChangeAcademicContext={(ctx) => {
          setAcademicContext(ctx);
          notifySuccess(
            'Đã đổi Ngữ cảnh Năm học & Học kỳ Toàn cục',
            `Toàn bộ dữ liệu trên trang ${activeScreen} đã tự động tải lại theo kỳ ${ctx}.`
          );
        }}
        onSwitchWorkspace={(target) => handleSwitchWorkspace(target)}
        onSelectPresetAccount={handleSelectPresetAccount}
        onOpenStepUpModal={(acr, ctx) => openStepUpModal(acr, ctx)}
        onOpenAuthZoneScreen={(code) => setActiveScreen(code)}
      />

      {/* Global App Shell: Dynamic Left Sidebar (28 Screens) + Main Workspace Canvas */}
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        {/* Dynamic Left Sidebar */}
        <aside className="w-full shrink-0 border-b border-slate-800 bg-slate-900/60 p-4 lg:min-h-[calc(100vh-76px)] lg:w-80 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-white">
                Master Sitemap (28 Trang)
              </div>
              <div className="text-[11px] text-slate-400">
                5 Phân khu · Bấm chọn trang bất kỳ
              </div>
            </div>
            <button
              onClick={() => setShowAll28InSidebar(!showAll28InSidebar)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-semibold text-sky-300"
            >
              {showAll28InSidebar ? 'Thu theo Scope' : 'Hiện đủ 28 trang'}
            </button>
          </div>

          <div className="mt-3 space-y-4 max-h-[calc(100vh-150px)] overflow-y-auto pr-1">
            {zones
              .filter((z) => showAll28InSidebar || z.key === 'AUTH' || z.key === session.active_scope)
              .map((z) => {
                const screens = MASTER_SITEMAP_28.filter((s) => s.zone === z.key);
                return (
                  <div key={z.key} className="space-y-1">
                    <div className={`px-2 text-[11px] font-extrabold uppercase ${z.badgeColor}`}>
                      {z.label}
                    </div>
                    {screens.map((scr) => {
                      const isSelected = activeScreen === scr.code;
                      return (
                        <button
                          key={scr.code}
                          onClick={() => handleSelectSidebarScreen(scr)}
                          className={`w-full rounded-xl px-2.5 py-2 text-left text-xs transition ${
                            isSelected
                              ? 'bg-sky-600 text-white shadow-md'
                              : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold">
                              {scr.code}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.2 text-[10px] font-bold ${
                                isSelected
                                  ? 'bg-black/30 text-white'
                                  : scr.requiredAcr === 'S3'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              ACR:{scr.requiredAcr}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate font-medium">
                            {scr.shortTitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6">
          {/* Active Screen Metadata Header Card */}
          <div className="mb-5 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 font-mono font-black text-sky-300">
                  {currentScreenDef.code}
                </span>
                <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono text-emerald-300">
                  Route: {currentScreenDef.route}
                </span>
                <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-purple-300">
                  Use Case: <b>{currentScreenDef.useCases}</b>
                </span>
                <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono text-amber-300">
                  DB: {currentScreenDef.tables}
                </span>
              </div>
              <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-0.5 font-semibold text-amber-200">
                🛡️ {currentScreenDef.securityNote}
              </span>
            </div>
            <h1 className="mt-2 text-lg font-extrabold text-white">
              {currentScreenDef.title}
            </h1>
          </div>

          {/* RFC 9457 ProblemDetail / Success Alert Notification */}
          {alertBanner && (
            <div
              className={`mb-5 flex items-start justify-between gap-4 rounded-2xl border p-4 shadow-lg ${
                alertBanner.type === 'error'
                  ? 'border-rose-500/50 bg-rose-950/40 text-rose-100'
                  : 'border-emerald-500/40 bg-emerald-950/35 text-emerald-100'
              }`}
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">{alertBanner.title}</span>
                  {alertBanner.errorCode && (
                    <span className="rounded bg-rose-500/30 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-200">
                      {alertBanner.errorCode}
                    </span>
                  )}
                  {alertBanner.traceId && (
                    <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-sky-300">
                      RFC 9457 traceId: {alertBanner.traceId}
                    </span>
                  )}
                </div>
                <p className="text-slate-200">{alertBanner.detail}</p>
              </div>
              <button
                onClick={() => setAlertBanner(null)}
                className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                Đóng
              </button>
            </div>
          )}

          {/* Render Zone 0 (SCR-AUTH-01..04) */}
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

          {/* Render Zone 1 (SCR-ADM-01..06) */}
          {currentScreenDef.zone === 'ADMIN' && (
            <AdminWorkspace
              activeScreen={activeScreen}
              session={session}
              wormLogs={wormLogs}
              onRequireStepUpS3={(ctx, cb) => openStepUpModal('S3', ctx, cb)}
              onNotify={notifySuccess}
            />
          )}

          {/* Render Zone 2 (SCR-BRD-01..06) */}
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

          {/* Render Zone 3 (SCR-TCH-01..06) */}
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

          {/* Render Zone 4 (SCR-STU-01..06) */}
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
                    title: 'Max Attempts Exceeded (SCR-STU-04 / Hình 9 Bước 7)',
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
        </main>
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
