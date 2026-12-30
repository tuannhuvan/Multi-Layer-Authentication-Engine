/**
 * CLEAN-07: Centralized Frontend Domain Constants, Academic Tokens & Design System Tokens.
 * Synchronized 1:1 with Backend DomainConstants.java and api/openapi.yaml.
 */

export const ACADEMIC_CONTEXT_OPTIONS = [
  { value: '2026-2027-HK1', label: '2026–2027 · Học kỳ I (Mở sổ)' },
  { value: '2026-2027-HK2', label: '2026–2027 · Học kỳ II (Sắp tới)' },
  { value: '2025-2026-ALL', label: '2025–2026 · Cả năm (Đã khóa)' },
] as const;

export const DEFAULT_ACADEMIC_CONTEXT = '2026-2027-HK1';
export const DEFAULT_CLASS_ID = '12A1';
export const DEFAULT_STUDENT_CODE = 'HS001';
export const FORMULA_VERSION_BR031 = 'BR-031-SPEC-003';
export const MAX_ASSIGNMENT_ATTEMPTS = 3;
export const UNLOCK_WINDOW_HOURS = 24;
export const DEFAULT_PAGE_SIZE = 10;
export const SEARCH_DEBOUNCE_MS = 200;

export const ERROR_CODES = {
  ACCOUNT_PROGRESSIVE_LOCKED: 'ACCOUNT_PROGRESSIVE_LOCKED',
  SOD_01_ADMIN_ISOLATION: 'SOD_01_ADMIN_ISOLATION',
  SOD_02_MAKER_EQUALS_CHECKER: 'SOD_02_MAKER_EQUALS_CHECKER',
  UNIT_SCOPE_FORBIDDEN: 'UNIT_SCOPE_FORBIDDEN',
  STUDENT_IDOR_FORBIDDEN: 'STUDENT_IDOR_FORBIDDEN',
  STEP_UP_S2_REQUIRED: 'STEP_UP_S2_REQUIRED',
  STEP_UP_S3_REQUIRED: 'STEP_UP_S3_REQUIRED',
  GRADE_SHEET_LOCKED_S3: 'GRADE_SHEET_LOCKED_S3',
  INVALID_SCORE_RANGE: 'INVALID_SCORE_RANGE',
  APPEAL_ALREADY_PROCESSED: 'APPEAL_ALREADY_PROCESSED',
  PARENT_PORTAL_ACTION_FORBIDDEN: 'PARENT_PORTAL_ACTION_FORBIDDEN',
} as const;

export const LIGHT_THEME_TOKENS = {
  canvas: '#F8FAFC',
  surface: '#FFFFFF',
  ink: '#0F172A',
  body: '#1E293B',
  muted: '#64748B',
  border: '#E2E8F0',
  primary: '#2563EB',
  primaryHover: '#1D4ED8',
  teal: '#0D9488',
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
} as const;
