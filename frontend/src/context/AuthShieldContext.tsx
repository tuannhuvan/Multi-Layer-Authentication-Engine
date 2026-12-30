import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  calculateGradeLocal,
  callMockerApi,
  DEFAULT_SCREEN_BY_SCOPE,
  GradeAppealItem,
  isStudentGradeRowLocked,
  MASTER_SITEMAP_28,
  PRESET_ACCOUNTS,
  ProblemDetail,
  ScreenCode,
  ScreenDefinition,
  StudentGradeRow,
  UserSession,
  WorkspaceScope,
  WormAuditEntry,
} from '../services/api';
import {
  getPathnameForScreen,
  resolveRouteTarget,
  useBrowserRouter,
} from '../hooks/useBrowserRouter';

export type ViewMode = 'AKADEMI_DASHBOARD' | 'SCREEN_DETAIL' | 'USER_PROFILE';

export interface AlertBannerState {
  type: 'success' | 'error';
  title: string;
  detail: string;
  traceId?: string;
  errorCode?: string;
}

export interface ConfirmModalState {
  title: string;
  description: string;
  consequenceNote?: string;
  confirmLabel: string;
  tone: 'primary' | 'warning' | 'danger';
  onConfirmAction: () => Promise<void> | void;
}

const SESSION_STORAGE_KEY = 'authshield_session_v21';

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

interface StoredSessionSnapshot {
  isAuthenticated: boolean;
  session: UserSession;
  academicContext: string;
}

function loadStoredSnapshot(): StoredSessionSnapshot | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSessionSnapshot;
    if (parsed && parsed.isAuthenticated && parsed.session && parsed.session.username) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function getAllowedWorkspaceScreens(sess: UserSession): ScreenDefinition[] {
  if (sess.active_scope === 'STUDENT' && sess.login_portal === 'PARENTS') {
    return MASTER_SITEMAP_28.filter((s) =>
      (['SCR-STU-01', 'SCR-STU-02', 'SCR-STU-03', 'SCR-STU-06'] as ScreenCode[]).includes(s.code)
    );
  }
  if (sess.active_scope === 'TEACHER' && !sess.homeroom_class) {
    return MASTER_SITEMAP_28.filter((s) => s.zone === 'TEACHER' && s.code !== 'SCR-TCH-05');
  }
  return MASTER_SITEMAP_28.filter((s) => s.zone === sess.active_scope);
}

interface AuthShieldContextValue {
  isAuthenticated: boolean;
  isOfflineFallback: boolean;
  isSubmitting: boolean;
  viewMode: ViewMode;
  pathname: string;
  session: UserSession;
  academicContext: string;
  activeScreen: ScreenCode;
  currentScreenDef: ScreenDefinition;
  allowedWorkspaceScreens: ScreenDefinition[];
  allowedSelfServiceScreens: ScreenDefinition[];
  canSeeAkademiDashboard: boolean;
  isParentPortal: boolean;
  selectedClassId: string;
  students: StudentGradeRow[];
  sheetLockedS3: boolean;
  appeals: GradeAppealItem[];
  wormLogs: WormAuditEntry[];
  wormChainValid: boolean;
  attemptsUsed: number;
  tuitionPaid: boolean;
  alertBanner: AlertBannerState | null;
  stepUpModalOpen: boolean;
  stepUpTargetAcr: 'S2' | 'S3';
  stepUpContext: string;
  confirmModal: ConfirmModalState | null;
  setAcademicContext: (ctx: string) => void;
  dismissAlert: () => void;
  notifySuccess: (title: string, detail: string) => void;
  showProblemAlert: (problem: ProblemDetail) => void;
  handleLoginSuccess: (acc: UserSession, fromLiveServer?: boolean) => void;
  handleLogout: () => void;
  handleSelectPresetAccount: (username: string) => Promise<void>;
  handleSwitchWorkspace: (target: WorkspaceScope, targetScreen?: ScreenCode) => Promise<void>;
  navigateToScreen: (code: ScreenCode) => void;
  openDashboardView: () => void;
  openProfileView: () => void;
  closeProfileView: () => void;
  openStepUpModal: (targetAcr: 'S2' | 'S3', contextLabel: string, onVerified?: () => void) => void;
  closeStepUpModal: () => void;
  handleConfirmStepUp: (
    targetAcr: 'S2' | 'S3',
    method: 'TOTP_S2' | 'SMS_OTP_S2' | 'SOFT_HSM_S3' | 'FIDO2_PKI_S3',
    pinOrOtp: string
  ) => Promise<void>;
  openConfirmModal: (cfg: ConfirmModalState) => void;
  closeConfirmModal: () => void;
  executeConfirmModal: () => Promise<void>;
  handleTriggerLockoutDemo: () => Promise<void>;
  handleSelectTeacherClass: (classId: string) => Promise<void>;
  handleUpdateStudentGrade: (
    studentCode: string,
    tx1: number,
    tx2: number,
    exemptTx2: boolean,
    midterm: number,
    finalExam: number
  ) => Promise<void>;
  requestLockGradeSheetS3: () => void;
  handleCreateMakerAppeal: (
    studentCode: string,
    oldScore: number,
    newScore: number,
    reason: string
  ) => void;
  requestApproveAppealChecker: (appealCode: string, simulateSelfApprovalSod02: boolean) => void;
  handleVerifyWormChainLive: () => Promise<void>;
  handleSubmitStudentAssignment: () => Promise<void>;
  requestPayTuitionVnpay: () => void;
  handleTestStudentIdorViolation: () => Promise<void>;
}

const AuthShieldContext = createContext<AuthShieldContextValue | null>(null);

export const AuthShieldProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const stored = useMemo(() => (typeof window !== 'undefined' ? loadStoredSnapshot() : null), []);
  const { pathname, routeTarget, navigatePath } = useBrowserRouter();

  const initialRequestedRouteRef = useRef<string>(
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(stored?.isAuthenticated));
  const [session, setSession] = useState<UserSession>(
    () => stored?.session || PRESET_ACCOUNTS.gv_kiem_pho_ht_01
  );
  const [academicContext, setAcademicContext] = useState<string>(
    () => stored?.academicContext || '2026-2027-HK1'
  );
  const [isOfflineFallback, setIsOfflineFallback] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [viewMode, setViewMode] = useState<ViewMode>('SCREEN_DETAIL');
  const [activeScreen, setActiveScreen] = useState<ScreenCode>(() => {
    const target = resolveRouteTarget(typeof window !== 'undefined' ? window.location.pathname : '/');
    if (target.kind === 'SCREEN') return target.screenCode;
    if (stored?.session) return DEFAULT_SCREEN_BY_SCOPE[stored.session.active_scope];
    return 'SCR-TCH-02';
  });

  const [selectedClassId, setSelectedClassId] = useState<string>('12A1');
  const [students, setStudents] = useState<StudentGradeRow[]>(INITIAL_STUDENTS);
  const [sheetLockedS3, setSheetLockedS3] = useState<boolean>(false);
  const [appeals, setAppeals] = useState<GradeAppealItem[]>(INITIAL_APPEALS);
  const [wormLogs, setWormLogs] = useState<WormAuditEntry[]>(INITIAL_WORM_LOGS);
  const [wormChainValid, setWormChainValid] = useState<boolean>(true);
  const [attemptsUsed, setAttemptsUsed] = useState<number>(1);
  const [tuitionPaid, setTuitionPaid] = useState<boolean>(false);

  const [stepUpModalOpen, setStepUpModalOpen] = useState<boolean>(false);
  const [stepUpTargetAcr, setStepUpTargetAcr] = useState<'S2' | 'S3'>('S3');
  const [stepUpContext, setStepUpContext] = useState<string>('GRADE_LOCK_S3');
  const pendingStepUpCallbackRef = useRef<(() => void) | null>(null);

  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const [alertBanner, setAlertBanner] = useState<AlertBannerState | null>(null);

  const allowedWorkspaceScreens = useMemo(() => getAllowedWorkspaceScreens(session), [session]);
  const allowedSelfServiceScreens = useMemo(
    () => MASTER_SITEMAP_28.filter((s) => s.code === 'SCR-AUTH-03' || s.code === 'SCR-AUTH-04'),
    []
  );
  const allowedScreenCodes = useMemo(
    () =>
      new Set<ScreenCode>([
        ...allowedWorkspaceScreens.map((s) => s.code),
        ...allowedSelfServiceScreens.map((s) => s.code),
      ]),
    [allowedWorkspaceScreens, allowedSelfServiceScreens]
  );

  const isParentPortal = session.login_portal === 'PARENTS';
  const canSeeAkademiDashboard =
    session.active_scope === 'BOARD' || session.active_scope === 'ADMIN';

  const currentScreenDef = useMemo(
    () => MASTER_SITEMAP_28.find((s) => s.code === activeScreen) || MASTER_SITEMAP_28[0],
    [activeScreen]
  );

  // Persist session metadata across F5 Reload
  useEffect(() => {
    try {
      if (isAuthenticated) {
        const payload: StoredSessionSnapshot = {
          isAuthenticated: true,
          session,
          academicContext,
        };
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
      } else {
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [isAuthenticated, session, academicContext]);

  // Synchronize URL <-> ViewMode & ActiveScreen (supports F5 reload & Browser Back/Forward)
  useEffect(() => {
    if (!isAuthenticated) {
      if (routeTarget.kind !== 'LOGIN') {
        navigatePath('/login', true);
      }
      return;
    }

    if (routeTarget.kind === 'PROFILE') {
      setViewMode('USER_PROFILE');
      return;
    }

    if (routeTarget.kind === 'DASHBOARD' && canSeeAkademiDashboard) {
      setViewMode('AKADEMI_DASHBOARD');
      return;
    }

    if (routeTarget.kind === 'SCREEN') {
      if (allowedScreenCodes.has(routeTarget.screenCode)) {
        setViewMode('SCREEN_DETAIL');
        setActiveScreen(routeTarget.screenCode);
        return;
      }
    }

    // Fallback default screen for authenticated user
    if (canSeeAkademiDashboard && session.active_scope === 'BOARD' && routeTarget.kind === 'ROOT') {
      setViewMode('AKADEMI_DASHBOARD');
      navigatePath('/dashboard', true);
      return;
    }
    const fallbackCode =
      session.login_portal === 'PARENTS'
        ? 'SCR-STU-02'
        : DEFAULT_SCREEN_BY_SCOPE[session.active_scope];
    setViewMode('SCREEN_DETAIL');
    setActiveScreen(fallbackCode);
    navigatePath(getPathnameForScreen(fallbackCode), true);
  }, [
    isAuthenticated,
    routeTarget,
    allowedScreenCodes,
    canSeeAkademiDashboard,
    session.active_scope,
    session.login_portal,
    navigatePath,
  ]);

  const dismissAlert = useCallback(() => setAlertBanner(null), []);

  const showProblemAlert = useCallback((problem: ProblemDetail) => {
    setAlertBanner({
      type: 'error',
      title: `HTTP ${problem.status} · ${problem.title}`,
      detail: problem.detail,
      traceId: problem.traceId,
      errorCode: problem.error_code,
    });
  }, []);

  const notifySuccess = useCallback((title: string, detail: string) => {
    setAlertBanner({ type: 'success', title, detail });
  }, []);

  const syncAuditLogsFromServer = useCallback(async (activeSession: UserSession) => {
    if (activeSession.active_scope !== 'ADMIN' || !activeSession.access_token) return;
    const res = await callMockerApi<{
      chain_valid?: boolean;
      entries?: WormAuditEntry[];
    }>('/api/v1/admin/audit-logs?verify=true', activeSession);
    setIsOfflineFallback(!res.fromLiveMocker);
    if (res.ok && res.data) {
      if (typeof res.data.chain_valid === 'boolean') {
        setWormChainValid(res.data.chain_valid);
      }
      if (Array.isArray(res.data.entries) && res.data.entries.length > 0) {
        setWormLogs(res.data.entries);
      }
    }
  }, []);

  const handleLoginSuccess = useCallback(
    (acc: UserSession, fromLiveServer = true) => {
      setSession({ ...acc });
      setIsAuthenticated(true);
      setIsOfflineFallback(!fromLiveServer);
      setSelectedClassId(acc.assigned_classes[0] || '12A1');

      const allowedForAcc = new Set<ScreenCode>([
        ...getAllowedWorkspaceScreens(acc).map((s) => s.code),
        'SCR-AUTH-03',
        'SCR-AUTH-04',
      ]);

      const remembered = resolveRouteTarget(initialRequestedRouteRef.current);
      if (remembered.kind === 'PROFILE') {
        setViewMode('USER_PROFILE');
        navigatePath('/profile');
      } else if (
        remembered.kind === 'DASHBOARD' &&
        (acc.active_scope === 'BOARD' || acc.active_scope === 'ADMIN')
      ) {
        setViewMode('AKADEMI_DASHBOARD');
        navigatePath('/dashboard');
      } else if (remembered.kind === 'SCREEN' && allowedForAcc.has(remembered.screenCode)) {
        setViewMode('SCREEN_DETAIL');
        setActiveScreen(remembered.screenCode);
        navigatePath(remembered.path);
      } else if (acc.active_scope === 'BOARD') {
        setViewMode('AKADEMI_DASHBOARD');
        setActiveScreen('SCR-BRD-01');
        navigatePath('/dashboard');
      } else {
        const nextCode: ScreenCode =
          acc.login_portal === 'PARENTS'
            ? 'SCR-STU-02'
            : DEFAULT_SCREEN_BY_SCOPE[acc.active_scope];
        setViewMode('SCREEN_DETAIL');
        setActiveScreen(nextCode);
        navigatePath(getPathnameForScreen(nextCode));
      }

      initialRequestedRouteRef.current = '/';

      const portalLabel =
        acc.login_portal === 'PARENTS'
          ? 'Cổng Phụ huynh'
          : 'Cổng Cán bộ, Giáo viên & Học sinh';
      notifySuccess(
        `Đăng nhập thành công: ${acc.full_name}`,
        `${portalLabel} · Phạm vi quyền hoạt động: ${acc.active_scope} (ACR=${acc.current_acr}).`
      );

      if (acc.active_scope === 'ADMIN') {
        void syncAuditLogsFromServer(acc);
      }
    },
    [navigatePath, notifySuccess, syncAuditLogsFromServer]
  );

  const handleLogout = useCallback(() => {
    setIsAuthenticated(false);
    setAlertBanner(null);
    setViewMode('SCREEN_DETAIL');
    navigatePath('/login');
  }, [navigatePath]);

  const handleSelectPresetAccount = useCallback(
    async (username: string) => {
      const preset = PRESET_ACCOUNTS[username];
      if (!preset) return;
      setIsSubmitting(true);
      try {
        const body =
          preset.login_portal === 'PARENTS'
            ? { portal: 'PARENTS', phone: '0912345678', otp_code: '682419' }
            : { portal: 'STAFF_STUDENT', username: preset.username, password: 'AuthShield@2026' };
        const res = await callMockerApi<Partial<UserSession>>('/api/auth/login', preset, {
          method: 'POST',
          body: JSON.stringify(body),
        });
        if (res.ok && res.data) {
          handleLoginSuccess(
            {
              ...preset,
              ...res.data,
              login_portal: preset.login_portal,
              access_token: res.data.access_token || '',
            } as UserSession,
            res.fromLiveMocker
          );
          return;
        }
        handleLoginSuccess({ ...preset }, false);
      } finally {
        setIsSubmitting(false);
      }
    },
    [handleLoginSuccess]
  );

  const handleSwitchWorkspace = useCallback(
    async (target: WorkspaceScope, targetScreen?: ScreenCode) => {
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
          title: 'Từ chối chuyển góc làm việc (PEP Guard)',
          status: 403,
          detail: `Tài khoản '${session.username}' chỉ sở hữu [${session.roles.join(', ')}], không có quyền chuyển sang góc '${target}' (${reqRole}).`,
          error_code: 'WORKSPACE_ROLE_MISSING',
          traceId: 'tr-rbac-switch-denied',
        });
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await callMockerApi<{ access_token?: string; active_scope?: WorkspaceScope }>(
          '/api/auth/switch-context',
          session,
          {
            method: 'POST',
            body: JSON.stringify({ username: session.username, target_workspace: target }),
          }
        );
        setIsOfflineFallback(!res.fromLiveMocker);
        if (!res.ok) {
          if (res.problem) showProblemAlert(res.problem);
          return;
        }

        const oldScope = session.active_scope;
        const nextScreen = targetScreen || DEFAULT_SCREEN_BY_SCOPE[target];
        setSession((prev) => ({
          ...prev,
          active_scope: target,
          access_token: res.data?.access_token || prev.access_token,
        }));
        setActiveScreen(nextScreen);
        if (target === 'BOARD' && !targetScreen) {
          setViewMode('AKADEMI_DASHBOARD');
          navigatePath('/dashboard');
        } else {
          setViewMode('SCREEN_DETAIL');
          navigatePath(getPathnameForScreen(nextScreen));
        }
        notifySuccess(
          `Đã chuyển góc làm việc: ${oldScope} → ${target}`,
          `Danh mục chức năng và JWT scope đã đồng bộ sang quyền ${target}.`
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [session, showProblemAlert, navigatePath, notifySuccess]
  );

  const navigateToScreen = useCallback(
    (code: ScreenCode) => {
      const scr = MASTER_SITEMAP_28.find((s) => s.code === code);
      if (!scr) return;
      if (!allowedScreenCodes.has(code)) {
        showProblemAlert({
          type: 'https://authshield.edu.vn/errors/rbac_menu_forbidden',
          title: 'Truy cập bị từ chối (RBAC Menu Guard)',
          status: 403,
          detail: `Tài khoản '${session.full_name}' (${session.active_scope}) không có quyền mở màn hình ${code} (${scr.shortTitle}).`,
          error_code: 'RBAC_SCREEN_FORBIDDEN',
          traceId: 'tr-rbac-menu-guard',
        });
        return;
      }
      setViewMode('SCREEN_DETAIL');
      setActiveScreen(scr.code);
      navigatePath(scr.route);
    },
    [allowedScreenCodes, session.full_name, session.active_scope, showProblemAlert, navigatePath]
  );

  const openDashboardView = useCallback(() => {
    if (!canSeeAkademiDashboard) return;
    setViewMode('AKADEMI_DASHBOARD');
    navigatePath('/dashboard');
  }, [canSeeAkademiDashboard, navigatePath]);

  const openProfileView = useCallback(() => {
    setViewMode('USER_PROFILE');
    navigatePath('/profile');
  }, [navigatePath]);

  const closeProfileView = useCallback(() => {
    if (canSeeAkademiDashboard && session.active_scope === 'BOARD') {
      setViewMode('AKADEMI_DASHBOARD');
      navigatePath('/dashboard');
    } else {
      setViewMode('SCREEN_DETAIL');
      navigatePath(getPathnameForScreen(activeScreen));
    }
  }, [canSeeAkademiDashboard, session.active_scope, activeScreen, navigatePath]);

  const openStepUpModal = useCallback(
    (targetAcr: 'S2' | 'S3', contextLabel: string, onVerified?: () => void) => {
      setStepUpTargetAcr(targetAcr);
      setStepUpContext(contextLabel);
      pendingStepUpCallbackRef.current = onVerified || null;
      setStepUpModalOpen(true);
    },
    []
  );

  const closeStepUpModal = useCallback(() => {
    setStepUpModalOpen(false);
  }, []);

  const handleConfirmStepUp = useCallback(
    async (
      targetAcr: 'S2' | 'S3',
      method: 'TOTP_S2' | 'SMS_OTP_S2' | 'SOFT_HSM_S3' | 'FIDO2_PKI_S3',
      pinOrOtp: string
    ) => {
      setIsSubmitting(true);
      try {
        const res = await callMockerApi<{
          current_acr: 'S2' | 'S3';
          s3_signature: string;
          access_token?: string;
        }>('/api/auth/step-up/s3', session, {
          method: 'POST',
          body: JSON.stringify({
            username: session.username,
            target_acr: targetAcr,
            method,
            pin_or_passkey: pinOrOtp,
            action_context: stepUpContext,
          }),
        });
        setIsOfflineFallback(!res.fromLiveMocker);
        if (!res.ok) {
          if (res.problem) showProblemAlert(res.problem);
          return;
        }
        const sig = res.data?.s3_signature || `${targetAcr}-${method}-VERIFIED`;
        setSession((prev) => ({
          ...prev,
          current_acr: targetAcr,
          s3_signature: sig,
          access_token: res.data?.access_token || prev.access_token,
        }));
        setStepUpModalOpen(false);
        notifySuccess(
          `Đã nâng cấp phiên xác thực lên ACR=${targetAcr}`,
          `Phương thức: ${method} · Chữ ký xác thực: ${sig}.`
        );
        const cb = pendingStepUpCallbackRef.current;
        pendingStepUpCallbackRef.current = null;
        if (cb) cb();
      } finally {
        setIsSubmitting(false);
      }
    },
    [session, stepUpContext, showProblemAlert, notifySuccess]
  );

  const openConfirmModal = useCallback((cfg: ConfirmModalState) => {
    setConfirmModal(cfg);
  }, []);

  const closeConfirmModal = useCallback(() => {
    if (!isSubmitting) {
      setConfirmModal(null);
    }
  }, [isSubmitting]);

  const executeConfirmModal = useCallback(async () => {
    if (!confirmModal || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await confirmModal.onConfirmAction();
      setConfirmModal(null);
    } finally {
      setIsSubmitting(false);
    }
  }, [confirmModal, isSubmitting]);

  const handleTriggerLockoutDemo = useCallback(async () => {
    setIsSubmitting(true);
    try {
      const res = await callMockerApi('/api/auth/login', session, {
        method: 'POST',
        body: JSON.stringify({ username: session.username, password: 'wrong_lockout' }),
      });
      setIsOfflineFallback(!res.fromLiveMocker);
      if (!res.ok && res.problem) {
        showProblemAlert(res.problem);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [session, showProblemAlert]);

  const handleSelectTeacherClass = useCallback(
    async (classId: string) => {
      if (!session.assigned_classes.includes(classId)) {
        setIsSubmitting(true);
        try {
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
          setIsOfflineFallback(!res.fromLiveMocker);
          if (!res.ok && res.problem) {
            showProblemAlert(res.problem);
          }
        } finally {
          setIsSubmitting(false);
        }
        return;
      }
      setSelectedClassId(classId);
    },
    [session, showProblemAlert]
  );

  const handleUpdateStudentGrade = useCallback(
    async (
      studentCode: string,
      tx1: number,
      tx2: number,
      exemptTx2: boolean,
      midterm: number,
      finalExam: number
    ) => {
      const activeScores = exemptTx2 ? [tx1, midterm, finalExam] : [tx1, tx2, midterm, finalExam];
      const invalidScore = activeScores.find(
        (v) => Number.isNaN(v) || !Number.isFinite(v) || v < 0 || v > 10
      );
      if (invalidScore !== undefined) {
        showProblemAlert({
          type: 'https://authshield.edu.vn/errors/invalid_score_range',
          title: 'Điểm thành phần vượt ngoài miền hợp lệ [0.0, 10.0]',
          status: 400,
          detail: `Điểm nhập vào (${invalidScore}) không hợp lệ. Mọi cột điểm không miễn trừ bắt buộc nằm trong khoảng [0.0, 10.0].`,
          error_code: 'INVALID_SCORE_RANGE',
          traceId: 'tr-fe-score-range',
        });
        return;
      }

      const targetRow = students.find((s) => s.student_code === studentCode);
      if (targetRow && isStudentGradeRowLocked(targetRow, sheetLockedS3)) {
        showProblemAlert({
          type: 'https://authshield.edu.vn/errors/grade_sheet_locked_s3',
          title: 'Bảng điểm đã khóa cứng S3 hoặc hết hạn 24h',
          status: 403,
          detail: `Dòng điểm của học sinh ${studentCode} đang khóa S3 (hoặc đã hết cửa sổ mở khóa 24 giờ). Vui lòng lập đơn phúc khảo Maker-Checker.`,
          error_code: 'GRADE_SHEET_LOCKED_S3',
          traceId: 'tr-fe-locked-s3',
        });
        return;
      }

      const calc = calculateGradeLocal(tx1, tx2, exemptTx2, midterm, finalExam);
      setStudents((prev) =>
        prev.map((s) => {
          if (s.student_code !== studentCode) return s;
          return {
            ...s,
            tx1,
            tx2: exemptTx2 ? 0 : tx2,
            exempt_tx2: exemptTx2,
            midterm,
            final_exam: finalExam,
            average_score: calc.average_score,
            academic_rank: calc.academic_rank,
          };
        })
      );

      const res = await callMockerApi<{
        average_score?: number;
        academic_rank?: 'GIOI' | 'KHA' | 'TRUNG_BINH' | 'YEU';
      }>(`/api/v1/classes/${selectedClassId}/grades`, session, {
        method: 'PUT',
        body: JSON.stringify({
          student_code: studentCode,
          class_id: selectedClassId,
          tx1,
          tx2: exemptTx2 ? 0 : tx2,
          exempt_tx2: exemptTx2,
          midterm,
          final_exam: finalExam,
        }),
      });
      setIsOfflineFallback(!res.fromLiveMocker);

      if (!res.ok && res.problem) {
        showProblemAlert(res.problem);
        return;
      }
      if (res.ok && res.data && typeof res.data.average_score === 'number' && res.data.academic_rank) {
        const serverAvg = res.data.average_score;
        const serverRank = res.data.academic_rank;
        setStudents((prev) =>
          prev.map((s) =>
            s.student_code === studentCode
              ? { ...s, average_score: serverAvg, academic_rank: serverRank }
              : s
          )
        );
      }
    },
    [students, sheetLockedS3, selectedClassId, session, showProblemAlert]
  );

  const performLockGradeSheetS3 = useCallback(async () => {
    const res = await callMockerApi('/api/v1/grades/lock-s3', session, {
      method: 'POST',
      body: JSON.stringify({ class_id: selectedClassId }),
    });
    setIsOfflineFallback(!res.fromLiveMocker);
    if (!res.ok && res.problem) {
      showProblemAlert(res.problem);
      return;
    }
    setSheetLockedS3(true);
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'LOCKED_S3', unlock_expires_at: null })));
    setAppeals((prev) =>
      prev.map((a) => (a.status === 'APPROVED' ? { ...a, status: 'COMPLETED_EDIT' } : a))
    );
    notifySuccess(
      `Đã ký số S3 khóa cứng bảng điểm Lớp ${selectedClassId}`,
      'Mọi chỉnh sửa sau thời điểm này bắt buộc phải đi qua quy trình Phúc khảo Maker-Checker 24 giờ.'
    );
  }, [session, selectedClassId, showProblemAlert, notifySuccess]);

  const requestLockGradeSheetS3 = useCallback(() => {
    if (session.current_acr !== 'S3') {
      openStepUpModal('S3', 'GRADE_LOCK_S3 (SCR-TCH-02 / UC-TCH-07)', () => {
        openConfirmModal({
          title: `Xác nhận Ký số S3 khóa sổ điểm Lớp ${selectedClassId}`,
          description: `Bạn sắp thực hiện ký số điện tử Soft-HSM (ACR=S3) để khóa cứng toàn bộ bảng điểm Lớp ${selectedClassId} — Môn Toán học.`,
          consequenceNote:
            'Sau khi khóa S3, giáo viên không thể tự ý sửa điểm trực tiếp. Mọi điều chỉnh điểm bắt buộc tạo đơn phúc khảo Maker-Checker để Ban Giám hiệu duyệt mở khóa 24 giờ.',
          confirmLabel: 'Xác nhận Ký khóa S3',
          tone: 'warning',
          onConfirmAction: performLockGradeSheetS3,
        });
      });
      return;
    }

    openConfirmModal({
      title: `Xác nhận Ký số S3 khóa sổ điểm Lớp ${selectedClassId}`,
      description: `Bạn sắp thực hiện ký số điện tử Soft-HSM (ACR=S3) để khóa cứng toàn bộ bảng điểm Lớp ${selectedClassId} — Môn Toán học.`,
      consequenceNote:
        'Sau khi khóa S3, giáo viên không thể tự ý sửa điểm trực tiếp. Mọi điều chỉnh điểm bắt buộc tạo đơn phúc khảo Maker-Checker để Ban Giám hiệu duyệt mở khóa 24 giờ.',
      confirmLabel: 'Xác nhận Ký khóa S3',
      tone: 'warning',
      onConfirmAction: performLockGradeSheetS3,
    });
  }, [session.current_acr, selectedClassId, openStepUpModal, openConfirmModal, performLockGradeSheetS3]);

  const handleCreateMakerAppeal = useCallback(
    (studentCode: string, oldScore: number, newScore: number, reason: string) => {
      if (Number.isNaN(newScore) || newScore < 0 || newScore > 10) {
        showProblemAlert({
          type: 'https://authshield.edu.vn/errors/invalid_score_range',
          title: 'Điểm đề xuất không hợp lệ',
          status: 400,
          detail: 'Điểm mới đề xuất trong đơn mở khóa phải nằm trong khoảng [0.0, 10.0].',
          error_code: 'INVALID_SCORE_RANGE',
          traceId: 'tr-maker-score-range',
        });
        return;
      }
      const stu = students.find((s) => s.student_code === studentCode);
      const seq = String(100 + appeals.length + 1);
      const code = `GA-2026-${seq}`;
      const newAppeal: GradeAppealItem = {
        appeal_code: code,
        grade_sheet_id: `GS-2026-HK1-${selectedClassId}-MATH`,
        class_id: selectedClassId,
        student_code: studentCode,
        student_name: stu?.full_name || studentCode,
        score_component: 'FINAL_EXAM',
        old_score: oldScore,
        proposed_new_score: newScore,
        reason,
        evidence_file_uri: `s3://authshield-evidence/appeals/${code}.pdf`,
        maker_id: session.user_id,
        maker_username: session.username,
        maker_s3_sig: `SIG-MAKER-${session.current_acr}-${seq}`,
        checker_id: null,
        checker_s3_sig: null,
        status: 'PENDING_APPROVAL',
        unlock_window_hours: 24,
        unlock_expires_at: null,
        created_at: new Date().toISOString(),
      };
      setAppeals((prev) => [newAppeal, ...prev]);
      notifySuccess(
        `Đã gửi đơn đề nghị mở khóa sửa điểm ${code} (Maker)`,
        'Đơn đã chuyển sang hàng đợi Ban Giám hiệu (SCR-BRD-04) để Checker thẩm định mở khóa 24 giờ.'
      );
    },
    [students, appeals.length, selectedClassId, session, showProblemAlert, notifySuccess]
  );

  const performApproveAppealChecker = useCallback(
    async (appealCode: string, simulateSelfApprovalSod02: boolean) => {
      const targetAppeal = appeals.find((a) => a.appeal_code === appealCode);
      const checkerId = simulateSelfApprovalSod02
        ? targetAppeal?.maker_id || '8f14e45f-ceea-467a-a830-15b3a7490101'
        : session.user_id;

      const res = await callMockerApi<{
        appeal_code?: string;
        student_code?: string;
        checker_s3_sig?: string;
        unlock_expires_at?: string;
      }>('/api/v1/board/appeals/approve', session, {
        method: 'POST',
        body: JSON.stringify({
          appeal_id: appealCode,
          decision: 'APPROVED',
          checker_id: checkerId,
        }),
      });
      setIsOfflineFallback(!res.fromLiveMocker);

      if (!res.ok && res.problem) {
        showProblemAlert(res.problem);
        return;
      }

      const checkerSig = res.data?.checker_s3_sig || 'SIG-CHECKER-S3-VERIFIED';
      const unlockExpiresAt =
        res.data?.unlock_expires_at || new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      const targetStudentCode = res.data?.student_code || targetAppeal?.student_code;

      setAppeals((prev) =>
        prev.map((a) =>
          a.appeal_code === appealCode
            ? {
                ...a,
                status: 'APPROVED',
                checker_id: checkerId,
                checker_s3_sig: checkerSig,
                unlock_expires_at: unlockExpiresAt,
              }
            : a
        )
      );

      if (targetStudentCode) {
        setStudents((prev) =>
          prev.map((s) =>
            s.student_code === targetStudentCode
              ? { ...s, status: 'UNLOCKED_FOR_EDIT', unlock_expires_at: unlockExpiresAt }
              : s
          )
        );
      }

      notifySuccess(
        `Đã phê duyệt đơn ${appealCode} & Mở khóa 24 giờ cho ${targetStudentCode}`,
        'Chốt chặn SoD-02 (Maker ≠ Checker) hợp lệ. Chuỗi chữ ký kép đã ghi vào sổ cái WORM.'
      );
    },
    [appeals, session, showProblemAlert, notifySuccess]
  );

  const requestApproveAppealChecker = useCallback(
    (appealCode: string, simulateSelfApprovalSod02: boolean) => {
      if (session.current_acr !== 'S3') {
        openStepUpModal('S3', `APPEAL_APPROVE_S3 (${appealCode})`);
        return;
      }
      if (simulateSelfApprovalSod02) {
        void performApproveAppealChecker(appealCode, true);
        return;
      }
      const targetAppeal = appeals.find((a) => a.appeal_code === appealCode);
      openConfirmModal({
        title: `Phê duyệt mở khóa sửa điểm 24 giờ (${appealCode})`,
        description: `Xác nhận phê duyệt đơn phúc khảo của học sinh ${targetAppeal?.student_name || ''} (${targetAppeal?.student_code || ''}) từ điểm cũ ${targetAppeal?.old_score ?? ''} sang điểm đề xuất ${targetAppeal?.proposed_new_score ?? ''}.`,
        consequenceNote:
          'Chỉ duy nhất dòng điểm của học sinh trong đơn được mở khóa tạm thời trong đúng 24 giờ UTC. Hết 24 giờ hệ thống tự động khóa cứng trở lại.',
        confirmLabel: 'Ký duyệt & Mở khóa 24h',
        tone: 'primary',
        onConfirmAction: () => performApproveAppealChecker(appealCode, false),
      });
    },
    [session.current_acr, appeals, openStepUpModal, openConfirmModal, performApproveAppealChecker]
  );

  const handleVerifyWormChainLive = useCallback(async () => {
    setIsSubmitting(true);
    try {
      const res = await callMockerApi<{
        chain_valid?: boolean;
        total_entries?: number;
        entries?: WormAuditEntry[];
      }>('/api/v1/admin/audit-logs?verify=true', session);
      setIsOfflineFallback(!res.fromLiveMocker);

      if (res.ok && res.data) {
        const valid = res.data.chain_valid !== false;
        setWormChainValid(valid);
        if (Array.isArray(res.data.entries) && res.data.entries.length > 0) {
          setWormLogs(res.data.entries);
        }
        const count = res.data.total_entries ?? res.data.entries?.length ?? wormLogs.length;
        if (valid) {
          notifySuccess(
            'Kiểm chứng chuỗi băm WORM HMAC-SHA256 thành công',
            `Đã xác minh chữ ký mật mã Canonical JSON trên ${count} bản ghi từ máy chủ. Toàn vẹn 100%, không phát hiện chỉnh sửa.`
          );
        } else {
          showProblemAlert({
            type: 'https://authshield.edu.vn/errors/worm_chain_tampered',
            title: 'Phát hiện đứt gãy chuỗi băm WORM Audit!',
            status: 500,
            detail: 'Chuỗi liên kết prev_hmac_hash -> entry_hmac_hash không khớp chữ ký HMAC-SHA256.',
            error_code: 'WORM_CHAIN_TAMPERED',
            traceId: 'tr-worm-verify',
          });
        }
        return;
      }

      if (!res.ok && res.problem) {
        showProblemAlert(res.problem);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [session, wormLogs.length, notifySuccess, showProblemAlert]);

  const handleSubmitStudentAssignment = useCallback(async () => {
    if (attemptsUsed >= 3) {
      showProblemAlert({
        type: 'https://authshield.edu.vn/errors/max_attempts_exceeded',
        title: 'Vượt quá số lượt nộp bài tối đa (SCR-STU-04)',
        status: 400,
        detail: 'Đã hết số lượt nộp bài cho phép (3/3 lượt).',
        error_code: 'MAX_ATTEMPTS_EXCEEDED',
        traceId: 'tr-max-attempts',
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await callMockerApi('/api/v1/student/assignments/ASM-2026-45/submit', session, {
        method: 'POST',
        body: JSON.stringify({
          file_uri: 's3://authshield-lms/homework/HS001_TichPhan_45.pdf',
          sha256_checksum: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        }),
      });
      setIsOfflineFallback(!res.fromLiveMocker);
      if (!res.ok && res.problem) {
        showProblemAlert(res.problem);
        return;
      }
      const next = attemptsUsed + 1;
      setAttemptsUsed(next);
      notifySuccess(
        `Nộp bài lần ${next}/3 thành công (Trễ 30 phút, trừ 10% điểm)`,
        'Tệp bài làm đã lưu kèm mã băm SHA-256. Điểm gốc 9.0 → Sau trừ phạt: 8.1.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [attemptsUsed, session, showProblemAlert, notifySuccess]);

  const performPayTuitionVnpay = useCallback(() => {
    setTuitionPaid(true);
    notifySuccess(
      'Thanh toán học phí 1,500,000 VNĐ thành công qua VNPAY',
      'Đã đối soát chữ ký Webhook HMAC-SHA256 và phát hành Biên lai điện tử EREC-VNPAY-2026-8812.'
    );
  }, [notifySuccess]);

  const requestPayTuitionVnpay = useCallback(() => {
    const launchConfirm = () => {
      openConfirmModal({
        title: 'Xác nhận Thanh toán Học phí qua VNPAY',
        description:
          'Thanh toán khoản công nợ còn lại 1,500,000 VNĐ cho Hóa đơn INV-2026-HK1-HS001 (Học kỳ I · Năm học 2026–2027).',
        consequenceNote:
          'Giao dịch được xác thực ở mức ACR >= S2 và đối soát tự động qua chữ ký Webhook HMAC-SHA256 để gạch nợ tức thời.',
        confirmLabel: 'Thanh toán 1.500.000 VNĐ',
        tone: 'primary',
        onConfirmAction: performPayTuitionVnpay,
      });
    };

    if (session.current_acr === 'S1') {
      openStepUpModal('S2', 'TUITION_PAY_S2 (INV-2026-HK1-HS001)', launchConfirm);
      return;
    }
    launchConfirm();
  }, [session.current_acr, openStepUpModal, openConfirmModal, performPayTuitionVnpay]);

  const handleTestStudentIdorViolation = useCallback(async () => {
    setIsSubmitting(true);
    try {
      const res = await callMockerApi('/api/v1/student/portal?studentCode=HS002', session);
      setIsOfflineFallback(!res.fromLiveMocker);
      if (!res.ok && res.problem) {
        showProblemAlert(res.problem);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [session, showProblemAlert]);

  const value = useMemo<AuthShieldContextValue>(
    () => ({
      isAuthenticated,
      isOfflineFallback,
      isSubmitting,
      viewMode,
      pathname,
      session,
      academicContext,
      activeScreen,
      currentScreenDef,
      allowedWorkspaceScreens,
      allowedSelfServiceScreens,
      canSeeAkademiDashboard,
      isParentPortal,
      selectedClassId,
      students,
      sheetLockedS3,
      appeals,
      wormLogs,
      wormChainValid,
      attemptsUsed,
      tuitionPaid,
      alertBanner,
      stepUpModalOpen,
      stepUpTargetAcr,
      stepUpContext,
      confirmModal,
      setAcademicContext,
      dismissAlert,
      notifySuccess,
      showProblemAlert,
      handleLoginSuccess,
      handleLogout,
      handleSelectPresetAccount,
      handleSwitchWorkspace,
      navigateToScreen,
      openDashboardView,
      openProfileView,
      closeProfileView,
      openStepUpModal,
      closeStepUpModal,
      handleConfirmStepUp,
      openConfirmModal,
      closeConfirmModal,
      executeConfirmModal,
      handleTriggerLockoutDemo,
      handleSelectTeacherClass,
      handleUpdateStudentGrade,
      requestLockGradeSheetS3,
      handleCreateMakerAppeal,
      requestApproveAppealChecker,
      handleVerifyWormChainLive,
      handleSubmitStudentAssignment,
      requestPayTuitionVnpay,
      handleTestStudentIdorViolation,
    }),
    [
      isAuthenticated,
      isOfflineFallback,
      isSubmitting,
      viewMode,
      pathname,
      session,
      academicContext,
      activeScreen,
      currentScreenDef,
      allowedWorkspaceScreens,
      allowedSelfServiceScreens,
      canSeeAkademiDashboard,
      isParentPortal,
      selectedClassId,
      students,
      sheetLockedS3,
      appeals,
      wormLogs,
      wormChainValid,
      attemptsUsed,
      tuitionPaid,
      alertBanner,
      stepUpModalOpen,
      stepUpTargetAcr,
      stepUpContext,
      confirmModal,
      dismissAlert,
      notifySuccess,
      showProblemAlert,
      handleLoginSuccess,
      handleLogout,
      handleSelectPresetAccount,
      handleSwitchWorkspace,
      navigateToScreen,
      openDashboardView,
      openProfileView,
      closeProfileView,
      openStepUpModal,
      closeStepUpModal,
      handleConfirmStepUp,
      openConfirmModal,
      closeConfirmModal,
      executeConfirmModal,
      handleTriggerLockoutDemo,
      handleSelectTeacherClass,
      handleUpdateStudentGrade,
      requestLockGradeSheetS3,
      handleCreateMakerAppeal,
      requestApproveAppealChecker,
      handleVerifyWormChainLive,
      handleSubmitStudentAssignment,
      requestPayTuitionVnpay,
      handleTestStudentIdorViolation,
    ]
  );

  return <AuthShieldContext.Provider value={value}>{children}</AuthShieldContext.Provider>;
};

export function useAuthShield(): AuthShieldContextValue {
  const ctx = useContext(AuthShieldContext);
  if (!ctx) {
    throw new Error('useAuthShield must be used inside AuthShieldProvider');
  }
  return ctx;
}
