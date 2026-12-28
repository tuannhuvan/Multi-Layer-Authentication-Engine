import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Bot,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Layers,
  Lightbulb,
  Pin,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { UserSession } from '../../services/api';
import { StatusPill } from '../../components/common/StatusPill';

interface AiTutorViewProps {
  session: UserSession;
}

interface TutorExam {
  id: string;
  examSetId?: string;
  questionNumber?: number;
  subject: string;
  topic: string;
  difficulty: string;
  questionType: 'ESSAY' | 'MULTIPLE_CHOICE';
  options: string[];
  problemStatement: string;
  solvingHints: string;
  solvingMethod: string;
  detailedSolution: string;
  finalAnswer: string;
  commonMistake?: string;
  overallMastery: number;
}

interface ExamSetInfo {
  id: string;
  title: string;
  subject: string;
  sizeCategory: 'SMALL_10' | 'LARGE_40';
  targetQuestionCount: number;
  durationMinutes: number;
}

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citation?: string;
  blocked?: boolean;
  isCorrect?: boolean;
  warning?: boolean;
}

interface StudentTopicStat {
  examId: string;
  subject: string;
  topic: string;
  questionType: 'ESSAY' | 'MULTIPLE_CHOICE';
  correctCount: number;
  wrongCount: number;
  aiCorrectCount?: number;
  aiWrongCount?: number;
  teacherCorrectCount?: number;
  teacherWrongCount?: number;
  studentMastery: number;
  status: 'YEU_CAN_LUYEN' | 'TRUNG_BINH' | 'VUNG_KIEN_THUC';
}

interface TeacherAssessmentRecord {
  id: string;
  studentCode: string;
  assignmentTitle: string;
  subject: string;
  topic: string;
  correctCount: number;
  wrongCount: number;
  score: number;
  teacherName: string;
  teacherComment: string;
  submittedAt: string;
}

interface SubjectSummaryStat {
  subject: string;
  mastery: number;
  correctCount: number;
  wrongCount: number;
  topicCount: number;
  weakTopicCount: number;
  weakestTopic: string;
  status: 'YEU_CAN_LUYEN' | 'TRUNG_BINH' | 'THE_MANH';
}

interface ExamBlockRecommendation {
  blockCode: string;
  subjects: string;
  fitScore: number;
  estimatedTotal30: number;
  careerHint: string;
}

interface StudentAttemptRecord {
  id: string;
  examId: string;
  subject: string;
  topic: string;
  problemStatement: string;
  correct: boolean;
  examCorrectCount: number;
  examWrongCount: number;
  timestamp: string;
}

interface StudentWeaknessProfile {
  studentCode: string;
  studentName: string;
  averageScore: number;
  tx1?: number;
  tx2?: number;
  midterm?: number;
  finalExam?: number;
  academicRank: string;
  weakestTopic?: string;
  weakestExamId?: string;
  weakestMastery?: number;
  aiCoachAdvice?: string;
  latestTeacherComment?: string;
  teacherCorrectTotal?: number;
  teacherWrongTotal?: number;
  teacherAssessments?: TeacherAssessmentRecord[];
  subjectSummaries?: SubjectSummaryStat[];
  examBlockRecommendations?: ExamBlockRecommendation[];
  recommendedBlockCode?: string;
  recommendedBlockSummary?: string;
  topics: StudentTopicStat[];
  attemptHistory?: StudentAttemptRecord[];
}

interface SavedQuestionAnswer {
  selectedOption?: string;
  selectedOptionText?: string;
  writtenAnswer?: string;
  imageDataUrl?: string;
  imageFileName?: string;
  outcome?: 'correct' | 'wrong' | 'viewed_solution' | 'submitted';
  submittedAt: string;
}

function formatShortNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

function compressImageDataUrl(rawDataUrl: string, maxWidth = 880, quality = 0.72): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function classifyTopicGroup(subject: string, topic: string): string {
  const s = (subject || '').toLowerCase();
  const t = (topic || '').toLowerCase();

  if (s.includes('toán')) {
    if (t.includes('oxyz') || t.includes('hình học') || t.includes('mặt cầu') || t.includes('đường thẳng') || t.includes('thể tích') || t.includes('khối chóp') || t.includes('vectơ') || t.includes('tọa độ') || t.includes('trung điểm') || t.includes('tam giác') || t.includes('côsin') || t.includes('hệ thức lượng')) {
      return 'Hình học & Tọa độ (Oxyz / Hệ thức lượng)';
    }
    if (t.includes('xác suất') || t.includes('thống kê') || t.includes('phương sai') || t.includes('tổ hợp') || t.includes('bayes')) {
      return 'Xác suất & Thống kê';
    }
    if (t.includes('tích phân') || t.includes('nguyên hàm') || t.includes('hàm số') || t.includes('cực trị') || t.includes('tiệm cận') || t.includes('đơn điệu') || t.includes('gtln') || t.includes('giá trị lớn nhất') || t.includes('mũ') || t.includes('logarit') || t.includes('đạo hàm') || t.includes('tương giao') || t.includes('khảo sát') || t.includes('giới hạn') || t.includes('tiếp tuyến')) {
      return 'Giải tích (Hàm số, Mũ – Logarit, Nguyên hàm – Tích phân)';
    }
    return 'Đại số, Lượng giác & Dãy số';
  }

  if (s.includes('vật lý') || (s.includes('lý') && !s.includes('địa'))) {
    if (t.includes('dao động') || t.includes('con lắc') || t.includes('sóng') || t.includes('giao thoa') || t.includes('năng lượng dao động')) {
      return 'Dao động & Sóng cơ';
    }
    if (t.includes('nhiệt') || t.includes('boyle') || t.includes('kelvin') || t.includes('khí lý tưởng') || t.includes('nóng chảy')) {
      return 'Vật lý Nhiệt & Khí lý tưởng';
    }
    if (t.includes('từ trường') || t.includes('lực từ') || t.includes('từ thông') || t.includes('hạt nhân') || t.includes('phóng xạ') || t.includes('hụt khối')) {
      return 'Từ trường & Vật lý Hạt nhân';
    }
    if (t.includes('điện') || t.includes('coulomb') || t.includes('ohm') || t.includes('tụ điện') || t.includes('rlc') || t.includes('cảm kháng') || t.includes('công suất')) {
      return 'Điện xoay chiều & Điện trường';
    }
    return 'Cơ học, Động học & Bảo toàn';
  }

  if (s.includes('hóa')) {
    if (t.includes('este') || t.includes('lipit') || t.includes('xà phòng') || t.includes('glucozơ') || t.includes('saccarozơ') || t.includes('cacbohiđrat') || t.includes('amin') || t.includes('polime') || t.includes('anken') || t.includes('ankan') || t.includes('brom') || t.includes('markovnikov')) {
      return 'Hóa Hữu cơ (Este, Cacbohiđrat, Amin, Polime, Hiđrocacbon)';
    }
    if (t.includes('pin') || t.includes('điện phân') || t.includes('anot') || t.includes('catot') || t.includes('ăn mòn') || t.includes('điện hóa')) {
      return 'Điện hóa học & Pin điện';
    }
    if (t.includes('kim loại') || t.includes('phức chất') || t.includes('phối tử') || t.includes('fe') || t.includes('crom') || t.includes('đồng')) {
      return 'Kim loại chuyển tiếp & Phức chất';
    }
    return 'Hóa Đại cương, Cấu tạo Nguyên tử & Cân bằng';
  }

  if (s.includes('văn')) {
    if (t.includes('biện pháp') || t.includes('tu từ') || t.includes('phong cách') || t.includes('thao tác') || t.includes('phương thức')) {
      return 'Đọc hiểu & Tiếng Việt';
    }
    if (t.includes('nghị luận') || t.includes('thuyết phục') || t.includes('liên hệ')) {
      return 'Nghị luận Xã hội & Văn học';
    }
    if (t.includes('thơ') || t.includes('cấu tứ') || t.includes('trữ tình') || t.includes('tả cảnh') || t.includes('ước lệ') || t.includes('đường luật') || t.includes('nhân đạo')) {
      return 'Thơ ca (Hiện đại & Trung đại)';
    }
    return 'Truyện ngắn, Ký, Hài kịch & Văn học Dân gian';
  }

  if (s.includes('anh')) {
    if (t.includes('phát âm') || t.includes('trọng âm') || t.includes('giao tiếp')) {
      return 'Phát âm, Trọng âm & Giao tiếp';
    }
    if (t.includes('từ vựng') || t.includes('đồng nghĩa') || t.includes('cụm động từ') || t.includes('collocation') || t.includes('từ loại') || t.includes('green living')) {
      return 'Từ vựng, Collocations & Đọc hiểu';
    }
    if (t.includes('viết lại') || t.includes('lỗi sai') || t.includes('sắp xếp') || t.includes('chủ động')) {
      return 'Viết lại câu & Tìm lỗi sai';
    }
    return 'Ngữ pháp trọng tâm (Thì, Bị động, Điều kiện, MĐQH)';
  }

  if (s.includes('sinh')) {
    if (t.includes('dna') || t.includes('mã di truyền') || t.includes('đột biến') || t.includes('operon') || t.includes('nucleotit')) {
      return 'Di truyền Phân tử & Biến dị';
    }
    if (t.includes('phân li') || t.includes('liên kết') || t.includes('hardy') || t.includes('quần thể') || t.includes('menđen')) {
      return 'Quy luật Di truyền & Quần thể';
    }
    if (t.includes('tiến hóa') || t.includes('tương đồng') || t.includes('loài') || t.includes('bằng chứng')) {
      return 'Tiến hóa & Chọn lọc Tự nhiên';
    }
    if (t.includes('cộng sinh') || t.includes('thức ăn') || t.includes('sinh thái') || t.includes('diễn thế') || t.includes('đa dạng')) {
      return 'Sinh thái học & Hệ sinh thái';
    }
    return 'Sinh học Cơ thể (Quang hợp, Hô hấp, Tuần hoàn, Miễn dịch)';
  }

  if (s.includes('sử')) {
    if (t.includes('i-an-ta') || t.includes('asean') || t.includes('chiến tranh lạnh') || t.includes('liên hợp quốc')) {
      return 'Lịch sử Thế giới & Quan hệ Quốc tế';
    }
    if (t.includes('tháng tám') || t.includes('cmt8') || t.includes('điện biên phủ') || t.includes('giơ-ne-vơ')) {
      return 'Cách mạng tháng Tám & Kháng chiến chống Pháp (1945–1954)';
    }
    if (t.includes('đồng khởi') || t.includes('trên không') || t.includes('hồ chí minh') || t.includes('pa-ri') || t.includes('1975')) {
      return 'Kháng chiến chống Mỹ cứu nước (1954–1975)';
    }
    return 'Công cuộc Đổi mới & Lịch sử Bảo vệ Tổ quốc';
  }

  if (s.includes('địa')) {
    if (t.includes('vị trí') || t.includes('nhiệt đới') || t.includes('gió mùa') || t.includes('đất') || t.includes('biển đông')) {
      return 'Địa lý Tự nhiên & Biển Đông';
    }
    if (t.includes('dân số') || t.includes('dân cư') || t.includes('lao động') || t.includes('đô thị') || t.includes('việc làm')) {
      return 'Địa lý Dân cư & Đô thị hóa';
    }
    if (t.includes('biểu đồ') || t.includes('mật độ') || t.includes('cán cân') || t.includes('năng suất') || t.includes('atlat')) {
      return 'Kỹ năng Atlat, Bảng số liệu & Biểu đồ';
    }
    return 'Địa lý Kinh tế Ngành & Các Vùng Kinh tế';
  }

  if (s.includes('gdkt')) {
    if (t.includes('gdp') || t.includes('hdi') || t.includes('bền vững') || t.includes('hội nhập') || t.includes('cung') || t.includes('lạm phát') || t.includes('cạnh tranh') || t.includes('thất nghiệp') || t.includes('tài chính')) {
      return 'Kinh tế học & Phát triển Kinh tế';
    }
    if (t.includes('bảo hiểm') || t.includes('an sinh') || t.includes('kế hoạch kinh doanh') || t.includes('csr')) {
      return 'Bảo hiểm, An sinh Xã hội & Kinh doanh';
    }
    if (t.includes('unclos') || t.includes('biển') || t.includes('chủ quyền') || t.includes('quốc tế')) {
      return 'Pháp luật Quốc tế & Chủ quyền Biển đảo';
    }
    return 'Pháp luật Công dân, Thuế & Quyền sở hữu';
  }

  if (s.includes('tin')) {
    if (t.includes('html') || t.includes('css') || t.includes('box model') || t.includes('form') || t.includes('thẻ')) {
      return 'Thiết kế Web (HTML5 & CSS3)';
    }
    if (t.includes('sql') || t.includes('khóa chính') || t.includes('khóa ngoại') || t.includes('select') || t.includes('group by') || t.includes('tổng hợp')) {
      return 'Cơ sở Dữ liệu Quan hệ & SQL';
    }
    if (t.includes('python') || t.includes('tìm kiếm') || t.includes('list') || t.includes('đệ quy') || t.includes('range') || t.includes('số chẵn')) {
      return 'Lập trình Python & Thuật toán';
    }
    return 'Trí tuệ Nhân tạo (AI), Mạng & An toàn Thông tin';
  }

  if (s.includes('công nghệ')) {
    if (t.includes('3 pha') || t.includes('điện áp') || t.includes('an toàn điện') || t.includes('truyền tải')) {
      return 'Kỹ thuật Điện & Hệ thống Điện 3 pha';
    }
    if (t.includes('điốt') || t.includes('logic') || t.includes('transistor') || t.includes('vi điều khiển') || t.includes('cảm biến') || t.includes('chấp hành') || t.includes('analog') || t.includes('tưới cây')) {
      return 'Điện tử, Mạch Logic & Vi điều khiển IoT';
    }
    return 'Thiết kế Kỹ thuật, Cơ khí CNC, In 3D & Động cơ';
  }

  return 'Chuyên đề Trọng tâm';
}

function renderRichText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const AiTutorView: React.FC<AiTutorViewProps> = ({ session }) => {
  const firstName = session.full_name.split('(')[0].trim();
  const studentCode = session.linked_student_code || 'HS001';
  const tutorStorageKey = `authshield_tutor_state_v2_${studentCode}`;

  const savedTutor = (() => {
    try {
      const raw = localStorage.getItem(tutorStorageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const initialTutorUrl = (() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return {
        view: p.get('view'),
        subject: p.get('subject'),
        setId: p.get('set'),
      };
    } catch {
      return { view: null, subject: null, setId: null };
    }
  })();

  const pushTutorUrl = (opts: { view?: 'overview' | 'analysis' | 'study'; subject?: string | null; setId?: string | null }) => {
    try {
      const params = new URLSearchParams(window.location.search);
      params.set('screen', 'SCR-STU-07');
      if (!opts.view || opts.view === 'overview') {
        params.delete('view');
        params.delete('subject');
        params.delete('set');
      } else {
        params.set('view', opts.view);
        if (opts.subject) params.set('subject', opts.subject);
        else params.delete('subject');
        if (opts.setId) params.set('set', opts.setId);
        else params.delete('set');
      }
      const nextSearch = `?${params.toString()}`;
      if (window.location.search !== nextSearch) {
        window.history.pushState(
          { screen: 'SCR-STU-07', ...opts },
          '',
          `${window.location.pathname}${nextSearch}`
        );
      }
    } catch {
      // Ignore history errors
    }
  };

  // Tách 3 trang có hỗ trợ đầy đủ nút Back (←) / Forward (→) của trình duyệt:
  // Trang 1 (overview): Tổng quan & Chọn Môn | Trang 2 (analysis): Phân tích chi tiết | Trang 3 (study): Luyện đề & Gia sư AI
  const [activeStudySubject, setActiveStudySubject] = useState<string | null>(
    initialTutorUrl.view === 'study' && initialTutorUrl.subject
      ? initialTutorUrl.subject
      : initialTutorUrl.view === 'analysis'
      ? null
      : savedTutor?.activeStudySubject || null
  );

  // Chế độ học: SINGLE (từng bài lẻ 1 câu) | EXAM_SET (làm theo Bộ Đề)
  const [studyMode, setStudyMode] = useState<'SINGLE' | 'EXAM_SET'>(savedTutor?.studyMode || 'EXAM_SET');
  const [examSets, setExamSets] = useState<ExamSetInfo[]>([]);
  const [allBankQuestions, setAllBankQuestions] = useState<TutorExam[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<string>(initialTutorUrl.setId || savedTutor?.selectedSetId || '');
  const [inExamSetSession, setInExamSetSession] = useState<boolean>(
    initialTutorUrl.setId ? true : Boolean(savedTutor?.inExamSetSession)
  );
  const [setLastQuestionMap, setSetLastQuestionMap] = useState<Record<string, string>>(
    savedTutor?.setLastQuestionMap || {}
  );
  const [resumePromptSetId, setResumePromptSetId] = useState<string | null>(null);

  // Bộ lọc nâng cao & Phân trang cho Danh sách Bộ Đề (ảnh 2)
  const [setSearchQuery, setSetSearchQuery] = useState('');
  const [setSubjectFilter, setSetSubjectFilter] = useState('ALL');
  const [setSizeFilter, setSetSizeFilter] = useState<'ALL' | 'SMALL_10' | 'LARGE_40'>('ALL');
  const [setStatusFilter, setSetStatusFilter] = useState<'ALL' | 'IN_PROGRESS' | 'NOT_STARTED' | 'COMPLETED'>('ALL');
  const [setPage, setSetPage] = useState(1);
  const [setPageSize, setSetPageSize] = useState(6);

  // Trạng thái từng câu hỏi (đúng / sai / đã xem cách giải trước khi đúng) — tự lưu F5 không mất
  const [solutionViewedMap, setSolutionViewedMap] = useState<Record<string, boolean>>(
    savedTutor?.solutionViewedMap || {}
  );
  const [examOutcomeMap, setExamOutcomeMap] = useState<Record<string, 'correct' | 'wrong' | 'viewed_solution'>>(
    savedTutor?.examOutcomeMap || {}
  );
  // Lưu đáp án (Trắc nghiệm, Tự luận văn bản, Ảnh bài giải viết tay) cho từng câu — chỉ xóa khi bấm Làm lại!
  const [savedAnswersMap, setSavedAnswersMap] = useState<Record<string, SavedQuestionAnswer>>(
    savedTutor?.savedAnswersMap || {}
  );
  const [pendingSolutionConfirm, setPendingSolutionConfirm] = useState(false);

  const [subject, setSubject] = useState('Toán 12');
  const [mode, setMode] = useState('Bạn học đồng hành & Luyện đề');
  const [prompt, setPrompt] = useState<string>(savedTutor?.prompt || '');
  const [loading, setLoading] = useState(false);

  const [activeExam, setActiveExam] = useState<TutorExam | null>(savedTutor?.activeExam || null);
  const [selectedOption, setSelectedOption] = useState<string | null>(savedTutor?.selectedOption || null);
  const [optionResult, setOptionResult] = useState<'correct' | 'wrong' | null>(savedTutor?.optionResult || null);
  const [studentProfile, setStudentProfile] = useState<StudentWeaknessProfile | null>(null);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(
    initialTutorUrl.view === 'analysis' && initialTutorUrl.subject ? initialTutorUrl.subject : null
  );
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Lắng nghe nút Back (←) / Forward (→) của trình duyệt để chuyển mượt giữa 3 trang & Bộ Đề
  useEffect(() => {
    const onPopState = () => {
      try {
        const p = new URLSearchParams(window.location.search);
        const view = p.get('view');
        const subj = p.get('subject');
        const setId = p.get('set');
        if (view === 'study' && subj) {
          setExpandedSubject(null);
          setActiveStudySubject(subj);
          setSubject(subj);
          setSetSubjectFilter(subj);
          if (setId) {
            setSelectedSetId(setId);
            setInExamSetSession(true);
            setStudyMode('EXAM_SET');
          } else {
            setInExamSetSession(false);
          }
        } else if (view === 'analysis' && subj) {
          setActiveStudySubject(null);
          setInExamSetSession(false);
          setExpandedSubject(subj);
          setSubject(subj);
        } else {
          setActiveStudySubject(null);
          setExpandedSubject(null);
          setInExamSetSession(false);
          setResumePromptSetId(null);
        }
      } catch {
        // Ignore URL errors
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const handwritingInputRef = useRef<HTMLInputElement | null>(null);

  const [messages, setMessages] = useState<ChatMsg[]>(
    Array.isArray(savedTutor?.messages) && savedTutor.messages.length > 0
      ? savedTutor.messages
      : [
          {
            id: 'welcome',
            role: 'assistant',
            text: `Chào ${firstName}! Mình là bạn học Gia sư AI chạy Qwen3-8B nè 😊\nBạn có thể chọn **Luyện từng bài lẻ** hoặc **Làm theo Bộ Đề (10 / 40+ câu)** ngay ở thanh phía trên. Tiến trình của bạn luôn được đồng bộ với **Hồ sơ điểm & Đánh giá của Giáo viên**, và tự động lưu lại (F5 không bị mất) nhé!`,
            citation: `Kết nối kho đề MySQL (SCR-ADM-08) · Anti-IDOR Scope: ${studentCode}`,
          },
        ]
  );

  // Auto-save per-student state so F5 NEVER loses mode, active exam, viewed-solution flags, or chat!
  useEffect(() => {
    try {
      localStorage.setItem(
        tutorStorageKey,
        JSON.stringify({
          activeStudySubject,
          studyMode,
          selectedSetId,
          inExamSetSession,
          setLastQuestionMap,
          activeExam,
          selectedOption,
          optionResult,
          solutionViewedMap,
          examOutcomeMap,
          savedAnswersMap,
          messages,
          prompt,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    tutorStorageKey,
    activeStudySubject,
    studyMode,
    selectedSetId,
    inExamSetSession,
    setLastQuestionMap,
    activeExam,
    selectedOption,
    optionResult,
    solutionViewedMap,
    examOutcomeMap,
    savedAnswersMap,
    messages,
    prompt,
  ]);

  // Tải Bộ Đề + Câu hỏi thật từ MySQL & Hồ sơ điểm yếu + Đánh giá giáo viên
  useEffect(() => {
    fetch('/api/v1/ai/exam-sets')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.exam_sets)) {
          setExamSets(data.exam_sets);
          if (!selectedSetId && data.exam_sets[0]) {
            setSelectedSetId(data.exam_sets[0].id);
          }
        }
        if (Array.isArray(data?.questions)) {
          setAllBankQuestions(data.questions);
        }
      })
      .catch(() => {});

    fetch(`/api/v1/ai/tutor/profile?studentCode=${encodeURIComponent(studentCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.topics) setStudentProfile(data);
      })
      .catch(() => {});
  }, [studentCode]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages]);

  // Tự động đồng bộ môn đang học cho thanh Gợi ý nhanh & dropdown khi đổi bài / đổi bộ đề
  useEffect(() => {
    if (activeStudySubject) {
      setSubject(activeStudySubject);
      setSetSubjectFilter(activeStudySubject);
    } else if (activeExam?.subject) {
      setSubject(activeExam.subject);
    }
  }, [activeStudySubject, activeExam?.subject]);

  const enterSubjectWorkspace = (chosenSubject: string, initialMode: 'EXAM_SET' | 'SINGLE' = 'EXAM_SET') => {
    setExpandedSubject(null);
    setActiveStudySubject(chosenSubject);
    setSubject(chosenSubject);
    setSetSubjectFilter(chosenSubject);
    setSetPage(1);
    setStudyMode(initialMode);
    setInExamSetSession(false);
    setResumePromptSetId(null);
    setPendingSolutionConfirm(false);
    // Nếu đang có activeExam thuộc môn khác -> bỏ ghim để học sinh tập trung đúng môn vừa chọn
    if (activeExam && activeExam.subject !== chosenSubject) {
      setActiveExam(null);
      setSelectedOption(null);
      setOptionResult(null);
    }
    pushTutorUrl({ view: 'study', subject: chosenSubject, setId: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSubjectAnalysisPage = (chosenSubject: string) => {
    setActiveStudySubject(null);
    setInExamSetSession(false);
    setResumePromptSetId(null);
    setExpandedSubject(chosenSubject);
    setSubject(chosenSubject);
    pushTutorUrl({ view: 'analysis', subject: chosenSubject, setId: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const returnToOverviewPage = () => {
    setActiveStudySubject(null);
    setExpandedSubject(null);
    setInExamSetSession(false);
    setResumePromptSetId(null);
    pushTutorUrl({ view: 'overview' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentSetQuestions = allBankQuestions
    .filter((q) => q.examSetId === selectedSetId)
    .sort((a, b) => (a.questionNumber || 0) - (b.questionNumber || 0));

  const currentSetIndex = activeExam
    ? currentSetQuestions.findIndex((q) => q.id === activeExam.id)
    : -1;

  const isCurrentSolutionViewedBeforeCorrect = Boolean(activeExam && solutionViewedMap[activeExam.id]);

  const selectQuestionDirectly = (q: TutorExam, announceInChat = false) => {
    setActiveExam(q);
    if (q.examSetId) {
      setSetLastQuestionMap((prev) => ({ ...prev, [q.examSetId!]: q.id }));
    }
    const savedAns = savedAnswersMap[q.id];
    setSelectedOption(savedAns?.selectedOption || null);
    setOptionResult(examOutcomeMap[q.id] === 'correct' ? 'correct' : examOutcomeMap[q.id] === 'wrong' ? 'wrong' : null);
    setPendingSolutionConfirm(false);
    if (announceInChat) {
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          role: 'assistant',
          text: `Đã mở **Câu ${q.questionNumber || ''} (${q.id}) — ${q.topic}** ở khung bên trái. Bạn thử tự giải trước nhé, nếu bí có thể bấm **Xin gợi ý**!`,
          citation: `Kho đề MySQL (${q.id})`,
        },
      ]);
    }
  };

  const handleResetSingleQuestion = (examId: string) => {
    setSavedAnswersMap((prev) => {
      const next = { ...prev };
      delete next[examId];
      return next;
    });
    setExamOutcomeMap((prev) => {
      const next = { ...prev };
      delete next[examId];
      return next;
    });
    setSolutionViewedMap((prev) => {
      const next = { ...prev };
      delete next[examId];
      return next;
    });
    if (activeExam?.id === examId) {
      setSelectedOption(null);
      setOptionResult(null);
      setPendingSolutionConfirm(false);
    }
  };

  const getSetProgressInfo = (setId: string) => {
    const qs = allBankQuestions
      .filter((q) => q.examSetId === setId)
      .sort((a, b) => (a.questionNumber || 0) - (b.questionNumber || 0));
    const answeredCount = qs.filter((q) => Boolean(examOutcomeMap[q.id])).length;
    const correctCount = qs.filter((q) => examOutcomeMap[q.id] === 'correct').length;
    const hasProgress = answeredCount > 0 || Boolean(setLastQuestionMap[setId]);
    const isCompleted = qs.length > 0 && answeredCount >= qs.length;
    return { qs, total: qs.length, answeredCount, correctCount, hasProgress, isCompleted };
  };

  const handleSwitchMode = (nextMode: 'SINGLE' | 'EXAM_SET') => {
    setStudyMode(nextMode);
    setPendingSolutionConfirm(false);
    setResumePromptSetId(null);
    if (nextMode === 'EXAM_SET') {
      setInExamSetSession(false);
    }
  };

  const startExamSetSession = (setId: string, modeChoice: 'CONTINUE' | 'RESTART') => {
    const { qs } = getSetProgressInfo(setId);
    setSelectedSetId(setId);
    setResumePromptSetId(null);
    setInExamSetSession(true);
    setPendingSolutionConfirm(false);
    pushTutorUrl({ view: 'study', subject: activeStudySubject || subject, setId });

    if (modeChoice === 'RESTART') {
      // Xóa tiến trình phiên của riêng bộ đề này để làm lại từ đầu
      setExamOutcomeMap((prev) => {
        const next = { ...prev };
        qs.forEach((q) => delete next[q.id]);
        return next;
      });
      setSolutionViewedMap((prev) => {
        const next = { ...prev };
        qs.forEach((q) => delete next[q.id]);
        return next;
      });
      setSavedAnswersMap((prev) => {
        const next = { ...prev };
        qs.forEach((q) => delete next[q.id]);
        return next;
      });
      if (qs.length > 0) {
        setSetLastQuestionMap((prev) => ({ ...prev, [setId]: qs[0].id }));
        setActiveExam(qs[0]);
        setSelectedOption(null);
        setOptionResult(null);
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-${Date.now()}`,
            role: 'assistant',
            text: `🔄 Đã đặt lại tiến trình bộ đề và bắt đầu **làm lại từ Câu 1 (${qs[0].id})**. Chúc bạn đạt điểm tối đa nhé!`,
            citation: `Kho đề MySQL (${setId})`,
          },
        ]);
      } else {
        setActiveExam(null);
      }
      return;
    }

    // CONTINUE: mở đúng câu đang làm dở hoặc câu chưa làm đầu tiên
    const lastId = setLastQuestionMap[setId];
    const targetQ =
      qs.find((q) => q.id === lastId) ||
      qs.find((q) => !examOutcomeMap[q.id]) ||
      qs[0] ||
      null;
    if (targetQ) {
      selectQuestionDirectly(targetQ, true);
    } else {
      setActiveExam(null);
    }
  };

  const handleClickExamSetCard = (setId: string) => {
    const info = getSetProgressInfo(setId);
    if (info.total === 0) {
      setSelectedSetId(setId);
      setInExamSetSession(false);
      setResumePromptSetId(null);
      return;
    }
    if (info.hasProgress) {
      // Đã có tiến trình giải -> hiện 2 lựa chọn: Làm tiếp hoặc Làm lại từ đầu
      setResumePromptSetId(setId);
    } else {
      startExamSetSession(setId, 'CONTINUE');
    }
  };

  // Lọc nâng cao + Phân trang cho Danh sách Bộ Đề
  const tutorSubjectOptions = Array.from(
    new Set([
      'Toán 12',
      'Ngữ Văn 12',
      'Tiếng Anh 12',
      'Vật Lý 12',
      'Hóa Học 12',
      'Sinh Học 12',
      'Lịch Sử 12',
      'Địa Lý 12',
      'GDKT&PL 12',
      'Tin học 12',
      'Công nghệ 12',
      ...examSets.map((s) => s.subject),
    ])
  );

  const filteredTutorSets = examSets.filter((s) => {
    if (setSubjectFilter !== 'ALL' && s.subject !== setSubjectFilter) return false;
    if (setSizeFilter !== 'ALL' && s.sizeCategory !== setSizeFilter) return false;
    if (setSearchQuery.trim()) {
      const q = setSearchQuery.trim().toLowerCase();
      if (!s.title.toLowerCase().includes(q) && !s.id.toLowerCase().includes(q) && !s.subject.toLowerCase().includes(q)) {
        return false;
      }
    }
    const prog = getSetProgressInfo(s.id);
    if (setStatusFilter === 'IN_PROGRESS' && (!prog.hasProgress || prog.isCompleted)) return false;
    if (setStatusFilter === 'NOT_STARTED' && prog.hasProgress) return false;
    if (setStatusFilter === 'COMPLETED' && !prog.isCompleted) return false;
    return true;
  });

  const totalSetPages = Math.max(1, Math.ceil(filteredTutorSets.length / setPageSize));
  const safeSetPage = Math.min(setPage, totalSetPages);
  const paginatedTutorSets = filteredTutorSets.slice(
    (safeSetPage - 1) * setPageSize,
    safeSetPage * setPageSize
  );

  // Gợi ý nhanh theo đúng Môn học đang chọn trên khung chat (ảnh 1)
  const subjectQuickChips = (() => {
    const dynamicTopics = Array.from(
      new Set(allBankQuestions.filter((q) => q.subject === subject).map((q) => q.topic))
    ).slice(0, 3);

    const presetBySubject: Record<string, Array<{ label: string; text: string }>> = {
      'Toán 12': [
        { label: 'Luyện Tích phân từng phần (Tự luận)', text: 'Cho mình bài tập Tích phân từng phần' },
        { label: 'Luyện Trắc nghiệm Oxyz', text: 'Cho mình bài trắc nghiệm Hình học Oxyz' },
        { label: 'Tự luận khoảng cách Oxyz', text: 'Cho mình bài tự luận Hình học Oxyz' },
      ],
      'Vật Lý 12': [
        { label: 'Trắc nghiệm Dao động điều hòa', text: 'Cho mình câu trắc nghiệm Dao động điều hòa' },
        { label: 'Luyện Sóng cơ & Giao thoa', text: 'Cho mình bài tập Vật Lý 12 Dao động điều hòa' },
      ],
      'Hóa Học 12': [
        { label: 'Luyện Este – Lipit (Hóa 12)', text: 'Cho mình bài tập Hóa Học 12 Este Lipit' },
        { label: 'Luyện Đại cương Kim loại', text: 'Cho mình bài tập Hóa Học 12 Kim loại' },
      ],
      'Tiếng Anh 12': [
        { label: 'Luyện Ngữ pháp & Thì (Anh 12)', text: 'Cho mình bài tập Tiếng Anh 12 ngữ pháp' },
        { label: 'Luyện Đọc hiểu THPT QG', text: 'Cho mình bài tập đọc hiểu Tiếng Anh 12' },
      ],
      'Ngữ Văn 12': [
        { label: 'Luyện Nghị luận xã hội (Văn 12)', text: 'Cho mình đề nghị luận xã hội Ngữ Văn 12' },
        { label: 'Phân tích tác phẩm văn học', text: 'Cho mình gợi ý phân tích tác phẩm Ngữ Văn 12' },
      ],
      'Sinh Học 12': [
        { label: 'Luyện Di truyền học (Sinh 12)', text: 'Cho mình bài tập Sinh Học 12 quy luật di truyền' },
      ],
    };

    const base =
      dynamicTopics.length > 0
        ? dynamicTopics.map((tp) => ({ label: `Luyện ${tp}`, text: `Cho mình bài tập ${tp}` }))
        : presetBySubject[subject] || [{ label: `Luyện bài tập ${subject}`, text: `Cho mình bài tập ${subject}` }];

    return [
      ...base,
      { label: 'Xin gợi ý', text: 'Cho mình xin gợi ý' },
      { label: 'Hỏi lộ trình ôn thi', text: 'Thầy ơi em nên ôn thi từ đâu cho hiệu quả?' },
    ];
  })();

  const callTutor = async (
    userDisplayText: string,
    payload: { prompt: string; active_exam_id?: string; action?: string; solution_viewed_before_correct?: boolean },
    pickedLetter?: string,
    pickedOptionText?: string
  ) => {
    if (loading) return;
    if (userDisplayText) {
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', text: userDisplayText },
      ]);
    }
    setLoading(true);

    const viewedFlag =
      payload.solution_viewed_before_correct ??
      Boolean((payload.active_exam_id || activeExam?.id) && solutionViewedMap[payload.active_exam_id || activeExam?.id || '']);

    try {
      const res = await fetch('/api/v1/ai/tutor/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: payload.prompt,
          active_exam_id: payload.active_exam_id ?? activeExam?.id ?? '',
          action: payload.action ?? '',
          username: session.username,
          student_code: studentCode,
          solution_viewed_before_correct: viewedFlag,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const returnedExam: TutorExam | undefined = data.exam;
        if (returnedExam) {
          if (data.intent === 'ASSIGN_EXAM' || returnedExam.id !== activeExam?.id) {
            setActiveExam(returnedExam);
            setSelectedOption(null);
            setOptionResult(null);
            setPendingSolutionConfirm(false);
          }
        }

        if (data.student_profile?.topics) {
          setStudentProfile(data.student_profile);
        }

        const examKey = returnedExam?.id || activeExam?.id;
        if (pickedLetter) {
          const outcomeVal: 'correct' | 'wrong' | 'viewed_solution' = viewedFlag
            ? 'viewed_solution'
            : data.is_correct
            ? 'correct'
            : 'wrong';
          setSelectedOption(pickedLetter);
          setOptionResult(data.is_correct ? 'correct' : 'wrong');
          if (examKey) {
            setExamOutcomeMap((prev) => ({
              ...prev,
              [examKey]: outcomeVal,
            }));
            setSavedAnswersMap((prev) => ({
              ...prev,
              [examKey]: {
                ...prev[examKey],
                selectedOption: pickedLetter,
                selectedOptionText: pickedOptionText || `Đáp án ${pickedLetter}`,
                outcome: outcomeVal,
                submittedAt: formatShortNow(),
              },
            }));
          }
        } else if (data.intent === 'CORRECT_ANSWER') {
          const outcomeVal: 'correct' | 'viewed_solution' = viewedFlag ? 'viewed_solution' : 'correct';
          setOptionResult('correct');
          if (examKey) {
            setExamOutcomeMap((prev) => ({
              ...prev,
              [examKey]: outcomeVal,
            }));
            setSavedAnswersMap((prev) => ({
              ...prev,
              [examKey]: {
                ...prev[examKey],
                writtenAnswer: payload.prompt,
                outcome: outcomeVal,
                submittedAt: formatShortNow(),
              },
            }));
          }
        } else if (data.intent === 'WRONG_ANSWER') {
          const outcomeVal: 'wrong' | 'viewed_solution' = viewedFlag ? 'viewed_solution' : 'wrong';
          setOptionResult('wrong');
          if (examKey) {
            setExamOutcomeMap((prev) => ({
              ...prev,
              [examKey]: outcomeVal,
            }));
            setSavedAnswersMap((prev) => ({
              ...prev,
              [examKey]: {
                ...prev[examKey],
                writtenAnswer: payload.prompt,
                outcome: outcomeVal,
                submittedAt: formatShortNow(),
              },
            }));
          }
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            citation: data.rag_citation,
            blocked: Boolean(data.blocked),
            warning: data.saved_to_progress === false,
            isCorrect:
              data.saved_to_progress === false
                ? undefined
                : data.intent === 'CORRECT_ANSWER'
                ? true
                : data.intent === 'WRONG_ANSWER'
                ? false
                : undefined,
          },
        ]);
        setLoading(false);
        return;
      }
    } catch {
      // Offline fallback
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: 'Mình chưa kết nối được tới máy chủ Spring Boot (cổng 18080). Bạn kiểm tra lại server rồi nhắn mình nha!',
      },
    ]);
    setLoading(false);
  };

  // Quy tắc: Bấm "Xem cách giải" khi chưa chọn đúng đáp án -> hiện thông báo cảnh báo kết quả không được lưu vào tiến trình!
  const handleRequestSolution = () => {
    if (!activeExam) return;
    if (optionResult === 'correct' || solutionViewedMap[activeExam.id]) {
      callTutor('Cho mình xem lời giải chi tiết bài này nhé', {
        prompt: 'lời giải',
        active_exam_id: activeExam.id,
        action: 'SOLUTION',
      });
      return;
    }
    setPendingSolutionConfirm(true);
  };

  const confirmViewSolutionWithoutProgress = () => {
    if (!activeExam) return;
    setPendingSolutionConfirm(false);
    setSolutionViewedMap((prev) => ({ ...prev, [activeExam.id]: true }));
    setExamOutcomeMap((prev) => ({ ...prev, [activeExam.id]: 'viewed_solution' }));
    setMessages((prev) => [
      ...prev,
      {
        id: `warn-${Date.now()}`,
        role: 'assistant',
        warning: true,
        text: `⚠️ **Thông báo:** Bạn đã xem cách giải câu **${activeExam.id}** trước khi chọn đúng đáp án, nên **kết quả câu này sẽ không được lưu vào tiến trình cá nhân hóa** của bạn nhé.`,
        citation: 'Quy tắc trung thực tiến trình học tập (AuthShield-LMS)',
      },
    ]);
    callTutor('Mình xác nhận xem cách giải chi tiết (không lưu tiến trình câu này)', {
      prompt: 'lời giải',
      active_exam_id: activeExam.id,
      action: 'SOLUTION',
      solution_viewed_before_correct: true,
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    const lower = text.toLowerCase();
    // Nếu học sinh gõ "lời giải" / "cách giải" khi chưa trả lời đúng -> kích hoạt luôn cảnh báo!
    if (
      activeExam &&
      optionResult !== 'correct' &&
      !solutionViewedMap[activeExam.id] &&
      (lower.includes('lời giải') || lower.includes('loi giai') || lower.includes('cách giải') || lower.includes('cach giai'))
    ) {
      setPrompt('');
      setPendingSolutionConfirm(true);
      return;
    }
    setPrompt('');
    callTutor(text, { prompt: text, active_exam_id: activeExam?.id });
  };

  const handleSelectOption = (optionText: string) => {
    if (!activeExam) return;
    const letter = optionText.trim().charAt(0).toUpperCase();
    callTutor(
      `Mình chọn đáp án ${optionText}`,
      {
        prompt: letter,
        active_exam_id: activeExam.id,
        solution_viewed_before_correct: Boolean(solutionViewedMap[activeExam.id]),
      },
      letter,
      optionText
    );
  };

  // Cải tiến 5: Gửi ảnh bài giải viết tay cho Qwen2.5-VL Vision OCR chấm từng dòng & LƯU LẠI ẢNH cho câu đang làm
  const handleUploadHandwriting = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const currentExamId = activeExam?.id || '';
    const noteSnapshot = prompt.trim();
    const reader = new FileReader();
    reader.onload = async () => {
      const rawBase64 = typeof reader.result === 'string' ? reader.result : '';
      const compressedDataUrl = rawBase64 ? await compressImageDataUrl(rawBase64) : '';

      // Lưu ngay ảnh bài giải (và ghi chú nếu có) vào câu hỏi đang làm — chỉ xóa khi bấm Làm lại
      if (currentExamId && compressedDataUrl) {
        setSavedAnswersMap((prev) => ({
          ...prev,
          [currentExamId]: {
            ...prev[currentExamId],
            imageDataUrl: compressedDataUrl,
            imageFileName: file.name,
            writtenAnswer: noteSnapshot || prev[currentExamId]?.writtenAnswer,
            outcome: prev[currentExamId]?.outcome || 'submitted',
            submittedAt: formatShortNow(),
          },
        }));
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `u-img-${Date.now()}`,
          role: 'user',
          text: `📷 Đã gửi ảnh bài giải viết tay: **${file.name}**${currentExamId ? ` (Bài ${currentExamId})` : ''}`,
        },
      ]);
      setLoading(true);
      try {
        const res = await fetch('/api/v1/ai/tutor/grade-handwriting', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            active_exam_id: currentExamId,
            file_name: file.name,
            image_base64: rawBase64.slice(0, 60000),
            student_note: noteSnapshot,
            username: session.username,
            student_code: studentCode,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (currentExamId) {
            setExamOutcomeMap((prev) => ({
              ...prev,
              [currentExamId]: prev[currentExamId] || 'correct',
            }));
            setSavedAnswersMap((prev) => ({
              ...prev,
              [currentExamId]: {
                ...prev[currentExamId],
                imageDataUrl: compressedDataUrl || prev[currentExamId]?.imageDataUrl,
                imageFileName: file.name,
                outcome: prev[currentExamId]?.outcome === 'viewed_solution' ? 'viewed_solution' : 'correct',
                submittedAt: formatShortNow(),
              },
            }));
          }
          setMessages((prev) => [
            ...prev,
            {
              id: `a-img-${Date.now()}`,
              role: 'assistant',
              text: data.reply,
              citation: data.rag_citation,
            },
          ]);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          { id: `a-err-${Date.now()}`, role: 'assistant', text: 'Không gửi được ảnh tới Qwen2.5-VL. Kiểm tra lại Backend (cổng 18080) nhé!' },
        ]);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* =====================================================================
          TRANG 1: TỔNG QUAN TIẾN TRÌNH CÁ NHÂN HÓA & CHỌN MÔN HỌC
          ===================================================================== */}
      {!activeStudySubject && !expandedSubject && (
        <>
      {/* 1. Thẻ Tiến trình Cá nhân hóa — Đồng bộ Hồ sơ Học sinh + Bài thi Giáo viên giao + Luyện AI */}
      {studentProfile && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <BookOpen className="h-4 w-4 text-[#2563EB]" />
                Tiến trình Cá nhân hóa của {studentProfile.studentName} ({studentProfile.studentCode})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Tự động đồng bộ từ{' '}
                <strong className="text-slate-700">
                  Hồ sơ điểm (TX1: {studentProfile.tx1 ?? 8.5} · TX2: {studentProfile.tx2 ?? 8.0} · GK: {studentProfile.midterm ?? 8.5} · CK: {studentProfile.finalExam ?? 9.0} · TB: {studentProfile.averageScore})
                </strong>
                , <strong className="text-slate-700">Bài thi Giáo viên giao ({studentProfile.teacherCorrectTotal ?? 0} đúng / {studentProfile.teacherWrongTotal ?? 0} sai)</strong> và{' '}
                <strong className="text-slate-700">Luyện tập Gia sư AI</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="success">Đồng bộ Hồ sơ &amp; GV · {studentProfile.studentCode}</StatusPill>
              {studentProfile.weakestTopic && (
                <button
                  type="button"
                  onClick={() => {
                    const weakTopicObj = studentProfile.topics.find((t) => t.topic === studentProfile.weakestTopic);
                    const targetSubj = weakTopicObj?.subject || 'Toán 12';
                    enterSubjectWorkspace(targetSubj, 'SINGLE');
                    callTutor(`Cho mình luyện ngay phần yếu nhất: ${studentProfile.weakestTopic}`, {
                      prompt: `Cho mình luyện ${studentProfile.weakestTopic}`,
                      action: 'NEXT_EXAM',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#EA580C]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Luyện ngay phần yếu nhất ({studentProfile.weakestMastery}%)
                </button>
              )}
            </div>
          </div>

          {/* Tổng kết Tư vấn Khối thi Đại học (A01, D01, A00, B00) */}
          {studentProfile.examBlockRecommendations && studentProfile.examBlockRecommendations.length > 0 && (
            <div className="mt-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                  <Award className="h-4 w-4 text-[#2563EB]" />
                  Tổng kết Định hướng Khối thi Đại học (Qwen3-8B phân tích từ hồ sơ năng lực)
                </div>
                {studentProfile.recommendedBlockCode && (
                  <StatusPill tone="primary">
                    Khuyên chọn: Khối {studentProfile.recommendedBlockCode}
                  </StatusPill>
                )}
              </div>
              {studentProfile.recommendedBlockSummary && (
                <p className="mt-1 text-xs text-slate-700">{studentProfile.recommendedBlockSummary}</p>
              )}
              <div className="mt-2.5 grid grid-cols-2 gap-2 md:grid-cols-4">
                {studentProfile.examBlockRecommendations.map((blk, idx) => (
                  <div
                    key={blk.blockCode}
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      idx === 0
                        ? 'border-[#2563EB] bg-white ring-1 ring-[#2563EB]/40'
                        : 'border-slate-200/80 bg-white/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">Khối {blk.blockCode}</span>
                      <span
                        className={`font-mono text-xs font-bold ${
                          idx === 0 ? 'text-[#2563EB]' : 'text-slate-700'
                        }`}
                      >
                        {blk.fitScore}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600">{blk.subjects}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                      Ước tính: ~{blk.estimatedTotal30}/30đ
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lưới Thống nhất 11 Môn học: Gộp Tiến trình + Chọn Đề Làm + Phân tích Chi tiết */}
          <div className="mt-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Layers className="h-4 w-4 text-[#2563EB]" />
                  Danh mục {tutorSubjectOptions.length} Môn THPT · Chọn đề làm hoặc xem Phân tích chi tiết
                </h4>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Mỗi môn tích hợp sẵn mức nắm vững, số bộ đề trong Kho ({examSets.length} bộ đề) và 2 thao tác nhanh ngay bên dưới.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {tutorSubjectOptions.map((subjName) => {
                const subjStat = studentProfile.subjectSummaries?.find((st) => st.subject === subjName);
                const mastery = subjStat?.mastery ?? 85;
                const weakTopicCount = subjStat?.weakTopicCount ?? 0;
                const subjSets = examSets.filter((s) => s.subject === subjName);
                const subjQuestions = allBankQuestions.filter((q) => q.subject === subjName);
                const answeredInSubj = subjQuestions.filter((q) => Boolean(examOutcomeMap[q.id])).length;
                const isOpen = expandedSubject === subjName;

                return (
                  <div
                    key={subjName}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                      isOpen
                        ? 'border-[#2563EB] bg-blue-50/40 ring-1 ring-[#2563EB]'
                        : 'border-slate-200/90 bg-slate-50/40 hover:border-[#2563EB]/60 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-slate-900">{subjName}</span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-bold ${
                            mastery < 70
                              ? 'bg-rose-50 text-rose-700'
                              : mastery < 82
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {mastery}%
                        </span>
                      </div>

                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${
                            mastery < 70
                              ? 'bg-rose-500'
                              : mastery < 82
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${mastery}%` }}
                        />
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-600">
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-[#2563EB]">
                          {subjSets.length} bộ đề
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 border border-slate-200/80">
                          {subjQuestions.length} câu hỏi
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-semibold ${
                            weakTopicCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {weakTopicCount > 0 ? `${weakTopicCount} phần yếu` : 'Ổn định'}
                        </span>
                      </div>
                      {answeredInSubj > 0 && (
                        <p className="mt-1.5 font-mono text-[10px] text-slate-500">
                          Đã làm {answeredInSubj}/{subjQuestions.length} câu trong phiên
                        </p>
                      )}
                    </div>

                    {/* 2 nút chọn ở dưới mỗi thẻ môn: Chọn đề làm & Phân tích chi tiết */}
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200/70 pt-2.5">
                      <button
                        type="button"
                        onClick={() => enterSubjectWorkspace(subjName, 'EXAM_SET')}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
                      >
                        <Play className="h-3 w-3" />
                        Chọn đề làm
                      </button>
                      <button
                        type="button"
                        onClick={() => openSubjectAnalysisPage(subjName)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-[#2563EB]/60 hover:text-[#2563EB]"
                      >
                        <span>Phân tích chi tiết</span>
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* =====================================================================
          TRANG 2: TRANG PHÂN TÍCH CHI TIẾT RIÊNG CỦA MÔN HỌC (NHÓM THEO MẢNG KIẾN THỨC)
          ===================================================================== */}
      {!activeStudySubject && expandedSubject && studentProfile && (
        <div className="space-y-4">
          {/* Thanh điều hướng đầu trang Phân tích chi tiết */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200/80 bg-gradient-to-r from-blue-50/80 to-white px-4 py-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={returnToOverviewPage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:border-[#2563EB] hover:text-[#2563EB]"
              >
                <ChevronLeft className="h-4 w-4" />
                Quay lại Tổng quan &amp; Chọn Môn
              </button>
              <div className="h-5 w-px bg-slate-200" />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900">
                  Phân tích chi tiết môn {expandedSubject}
                </span>
                {(() => {
                  const stat = studentProfile.subjectSummaries?.find((st) => st.subject === expandedSubject);
                  const pct = stat?.mastery ?? 85;
                  return (
                    <StatusPill tone={pct < 70 ? 'danger' : pct < 82 ? 'warning' : 'success'}>
                      Mức nắm vững: {pct}%
                    </StatusPill>
                  );
                })()}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={expandedSubject}
                onChange={(e) => openSubjectAnalysisPage(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#2563EB] focus:outline-none"
              >
                {tutorSubjectOptions.map((s) => (
                  <option key={s} value={s}>
                    Xem phân tích: {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const target = expandedSubject;
                  setExpandedSubject(null);
                  enterSubjectWorkspace(target, 'EXAM_SET');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#1D4ED8]"
              >
                <Play className="h-3.5 w-3.5" />
                Chọn đề làm môn {expandedSubject}
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Bản đồ chuyên đề theo Nhóm kiến thức &amp; Nhận xét Giáo viên — {expandedSubject}
              </h4>
              <p className="mt-0.5 text-xs text-slate-500">
                Các chuyên đề được gom theo từng mảng kiến thức chuẩn GDPT 2018. Bấm vào bất kỳ chuyên đề nào bên dưới để vào luyện ngay với Gia sư AI!
              </p>
            </div>

              {/* Đánh giá của Giáo viên thuộc đúng môn đang chọn */}
              {(studentProfile.teacherAssessments || [])
                .filter((ta) => ta.subject === expandedSubject)
                .map((ta) => (
                  <div key={ta.id} className="rounded-lg border border-blue-200/80 bg-blue-50/30 px-4 py-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-bold text-[#2563EB]">
                        <UserCheck className="h-4 w-4" />
                        {ta.assignmentTitle} · {ta.teacherName}
                      </span>
                      <span className="font-mono font-bold text-slate-800">
                        {ta.score}đ ({ta.correctCount}Đ/{ta.wrongCount}S)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700">&ldquo;{ta.teacherComment}&rdquo;</p>
                  </div>
                ))}

              {/* Nhóm các chuyên đề theo mảng kiến thức (VD Toán: Giải tích, Hình học, Xác suất...) */}
              {(() => {
                const subTopics = studentProfile.topics.filter((t) => t.subject === expandedSubject);
                if (subTopics.length === 0) {
                  return (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600">
                      Chưa có chuyên đề nào trong Kho Đề của môn <strong>{expandedSubject}</strong>.
                    </div>
                  );
                }

                const groupedMap = new Map<string, StudentTopicStat[]>();
                subTopics.forEach((t) => {
                  const grp = classifyTopicGroup(expandedSubject, t.topic);
                  const arr = groupedMap.get(grp) || [];
                  arr.push(t);
                  groupedMap.set(grp, arr);
                });

                const groupedList = Array.from(groupedMap.entries()).map(([groupName, items]) => {
                  const avgMastery = Math.round(
                    items.reduce((acc, it) => acc + it.studentMastery, 0) / items.length
                  );
                  const weakCount = items.filter((it) => it.studentMastery < 70).length;
                  return { groupName, items, avgMastery, weakCount };
                });

                return (
                  <div className="space-y-3">
                    {groupedList.map(({ groupName, items, avgMastery, weakCount }) => {
                      const groupKey = `${expandedSubject}::${groupName}`;
                      const isCollapsed = Boolean(collapsedGroups[groupKey]);
                      return (
                        <div
                          key={groupKey}
                          className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedGroups((prev) => ({
                                ...prev,
                                [groupKey]: !prev[groupKey],
                              }))
                            }
                            className="flex w-full flex-wrap items-center justify-between gap-2 bg-slate-50/80 px-4 py-3 text-left transition-colors hover:bg-slate-100/70"
                          >
                            <div className="flex items-center gap-2">
                              <ChevronDown
                                className={`h-4 w-4 text-slate-500 transition-transform ${
                                  isCollapsed ? '-rotate-90' : ''
                                }`}
                              />
                              <span className="text-xs font-bold text-slate-900">{groupName}</span>
                              <span className="rounded-full bg-slate-200/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                                {items.length} chuyên đề
                              </span>
                              {weakCount > 0 && (
                                <span className="rounded-full bg-rose-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-700">
                                  {weakCount} cần luyện
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 sm:block">
                                <div
                                  className={`h-full rounded-full ${
                                    avgMastery < 70
                                      ? 'bg-rose-500'
                                      : avgMastery < 85
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${avgMastery}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs font-bold text-slate-800">
                                TB {avgMastery}%
                              </span>
                            </div>
                          </button>

                          {!isCollapsed && (
                            <div className="grid grid-cols-1 gap-2.5 border-t border-slate-100 p-3.5 md:grid-cols-3">
                              {items.map((t) => (
                                <button
                                  key={`${t.examId}-${t.topic}`}
                                  type="button"
                                  onClick={() => {
                                    setExpandedSubject(null);
                                    enterSubjectWorkspace(t.subject, 'SINGLE');
                                    callTutor(`Cho mình luyện chuyên đề ${t.topic}`, {
                                      prompt: `luyện ${t.topic}`,
                                      action: 'NEXT_EXAM',
                                    });
                                  }}
                                  className="rounded-lg border border-slate-200/90 bg-slate-50/40 p-3 text-left transition-colors hover:border-[#2563EB] hover:bg-blue-50/30"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="truncate text-xs font-bold text-slate-900">{t.topic}</span>
                                    <span className="font-mono text-xs font-bold text-slate-900">
                                      {t.studentMastery}%
                                    </span>
                                  </div>
                                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                    <div
                                      className={`h-full rounded-full ${
                                        t.studentMastery < 70
                                          ? 'bg-rose-500'
                                          : t.studentMastery < 85
                                          ? 'bg-amber-500'
                                          : 'bg-emerald-500'
                                      }`}
                                      style={{ width: `${t.studentMastery}%` }}
                                    />
                                  </div>
                                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                                    <span>
                                      {t.studentMastery < 70
                                        ? 'Yếu — Cần luyện'
                                        : t.studentMastery < 85
                                        ? 'Khá ổn'
                                        : 'Vững kiến thức'}
                                    </span>
                                    <span className="font-mono">
                                      GV: {t.teacherCorrectCount ?? 0}Đ/{t.teacherWrongCount ?? 0}S · AI:{' '}
                                      {t.aiCorrectCount ?? 0}Đ/{t.aiWrongCount ?? 0}S
                                    </span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
          </div>
        </div>
      )}

      {/* =====================================================================
          TRANG 2: KHÔNG GIAN LUYỆN TẬP & GIA SƯ AI (CHỈ HIỆN SAU KHI CHỌN MÔN)
          ===================================================================== */}
      {activeStudySubject && (
        <>
      {/* Thanh điều hướng quay lại Chọn Môn + Chuyển nhanh Môn học */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200/80 bg-gradient-to-r from-blue-50/80 to-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={returnToOverviewPage}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:border-[#2563EB] hover:text-[#2563EB]"
          >
            <ChevronLeft className="h-4 w-4" />
            Quay lại chọn Môn học
          </button>
          <div className="h-5 w-px bg-slate-200" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Không gian học môn {activeStudySubject}</span>
              <StatusPill tone="primary">
                {examSets.filter((s) => s.subject === activeStudySubject).length} bộ đề ·{' '}
                {allBankQuestions.filter((q) => q.subject === activeStudySubject).length} câu
              </StatusPill>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openSubjectAnalysisPage(activeStudySubject)}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
          >
            Phân tích chi tiết môn này
          </button>
          <span className="text-[11px] font-semibold text-slate-500">Đổi nhanh môn:</span>
          <select
            value={activeStudySubject}
            onChange={(e) => enterSubjectWorkspace(e.target.value, studyMode)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#2563EB] focus:outline-none"
          >
            {tutorSubjectOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Thanh chọn 2 chế độ học: Luyện từng bài lẻ HOẶC Làm theo Bộ Đề */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Chế độ học tập:</span>
            <button
              type="button"
              onClick={() => handleSwitchMode('SINGLE')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                studyMode === 'SINGLE'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Luyện từng bài lẻ (1 câu)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('EXAM_SET')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                studyMode === 'EXAM_SET'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Làm theo Bộ Đề ({examSets.length} bộ đề trong Kho)
            </button>
          </div>
          <span className="text-[11px] text-slate-500">
            * Xem cách giải trước khi chọn đúng đáp án sẽ <strong className="text-amber-700">không lưu</strong> vào tiến trình cá nhân hóa.
          </span>
        </div>

        {/* Chế độ Làm theo Bộ Đề: Chỉ hiển thị Danh sách Bộ Đề có Phân trang & Bộ lọc nâng cao; bấm vào bộ đề đang làm dở -> chọn Làm tiếp / Làm lại từ đầu */}
        {studyMode === 'EXAM_SET' && (
          <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
            {!inExamSetSession ? (
              <>
                {/* Bộ lọc nâng cao cho Danh sách Bộ Đề */}
                <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
                  <div className="relative md:col-span-4">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={setSearchQuery}
                      onChange={(e) => {
                        setSetSearchQuery(e.target.value);
                        setSetPage(1);
                      }}
                      placeholder="Tìm theo tên bộ đề, mã SET-..."
                      className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <select
                      value={setSubjectFilter}
                      onChange={(e) => {
                        setSetSubjectFilter(e.target.value);
                        if (e.target.value !== 'ALL') setSubject(e.target.value);
                        setSetPage(1);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
                    >
                      <option value="ALL">Tất cả môn học</option>
                      {tutorSubjectOptions.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <select
                      value={setSizeFilter}
                      onChange={(e) => {
                        setSetSizeFilter(e.target.value as 'ALL' | 'SMALL_10' | 'LARGE_40');
                        setSetPage(1);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
                    >
                      <option value="ALL">Mọi quy mô</option>
                      <option value="SMALL_10">Đề nhỏ (10–15 câu)</option>
                      <option value="LARGE_40">Đề lớn (40–50 câu)</option>
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <select
                      value={setStatusFilter}
                      onChange={(e) => {
                        setSetStatusFilter(e.target.value as 'ALL' | 'IN_PROGRESS' | 'NOT_STARTED' | 'COMPLETED');
                        setSetPage(1);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
                    >
                      <option value="ALL">Mọi trạng thái</option>
                      <option value="IN_PROGRESS">Đang làm dở</option>
                      <option value="NOT_STARTED">Chưa làm</option>
                      <option value="COMPLETED">Đã hoàn thành</option>
                    </select>
                  </div>
                </div>

                {/* Hộp 2 lựa chọn khi học sinh bấm vào Bộ Đề đã có tiến trình giải */}
                {resumePromptSetId && (() => {
                  const targetSet = examSets.find((s) => s.id === resumePromptSetId);
                  const prog = getSetProgressInfo(resumePromptSetId);
                  if (!targetSet) return null;
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2563EB]/40 bg-blue-50/70 p-3.5">
                      <div className="text-xs text-slate-800">
                        <p className="font-bold text-[#2563EB]">
                          Bộ đề &ldquo;{targetSet.title}&rdquo; đã có tiến trình lưu sẵn ({prog.answeredCount}/{prog.total} câu đã làm · {prog.correctCount} câu đúng).
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          Bạn muốn làm tiếp từ chỗ đang dừng hay làm lại từ đầu (Câu 1)?
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setResumePromptSetId(null)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Đóng
                        </button>
                        <button
                          type="button"
                          onClick={() => startExamSetSession(resumePromptSetId, 'RESTART')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Làm lại từ đầu
                        </button>
                        <button
                          type="button"
                          onClick={() => startExamSetSession(resumePromptSetId, 'CONTINUE')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Làm tiếp
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Lưới Danh sách Bộ Đề đã phân trang */}
                {paginatedTutorSets.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-5 text-center text-xs text-slate-500">
                    Không tìm thấy Bộ Đề nào khớp với bộ lọc hiện tại.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                    {paginatedTutorSets.map((s) => {
                      const prog = getSetProgressInfo(s.id);
                      const pct = prog.total > 0 ? Math.round((prog.answeredCount / prog.total) * 100) : 0;
                      const isPrompted = resumePromptSetId === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleClickExamSetCard(s.id)}
                          className={`rounded-xl border p-3.5 text-left transition-all ${
                            isPrompted
                              ? 'border-[#2563EB] bg-blue-50/50 ring-1 ring-[#2563EB]'
                              : 'border-slate-200/80 bg-white hover:border-[#2563EB]/60 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#2563EB]">{s.subject}</span>
                            <StatusPill
                              tone={
                                prog.isCompleted
                                  ? 'success'
                                  : prog.hasProgress
                                  ? 'warning'
                                  : 'primary'
                              }
                            >
                              {prog.isCompleted
                                ? 'Đã hoàn thành'
                                : prog.hasProgress
                                ? `Đang làm (${prog.answeredCount}/${prog.total})`
                                : 'Chưa làm'}
                            </StatusPill>
                          </div>
                          <p className="mt-1.5 text-xs font-bold text-slate-900">{s.title}</p>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${prog.isCompleted ? 'bg-emerald-500' : 'bg-[#2563EB]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-500">
                            <span>
                              {prog.total}/{s.targetQuestionCount} câu · {s.durationMinutes} phút
                            </span>
                            <span>{prog.hasProgress ? 'Bấm để Làm tiếp / Làm lại' : 'Bấm để bắt đầu'}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Thanh Phân trang Danh sách Bộ Đề */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                  <span>
                    Hiển thị <strong>{paginatedTutorSets.length}</strong> / <strong>{filteredTutorSets.length}</strong> bộ đề (Trang {safeSetPage}/{totalSetPages})
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={setPageSize}
                      onChange={(e) => {
                        setSetPageSize(Number(e.target.value));
                        setSetPage(1);
                      }}
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value={3}>3 bộ/trang</option>
                      <option value={6}>6 bộ/trang</option>
                      <option value={9}>9 bộ/trang</option>
                    </select>
                    <button
                      type="button"
                      disabled={safeSetPage <= 1}
                      onClick={() => setSetPage((p) => Math.max(1, p - 1))}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={safeSetPage >= totalSetPages}
                      onClick={() => setSetPage((p) => Math.min(totalSetPages, p + 1))}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* Khi đã vào làm 1 Bộ Đề -> hiện thanh điều hướng câu gọn + nút Quay lại danh sách Bộ Đề */
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setInExamSetSession(false);
                        pushTutorUrl({ view: 'study', subject: activeStudySubject || subject, setId: null });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Quay lại danh sách Bộ Đề
                    </button>
                    <span className="text-xs font-bold text-slate-900">
                      {examSets.find((s) => s.id === selectedSetId)?.title || selectedSetId}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => startExamSetSession(selectedSetId, 'RESTART')}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Làm lại từ đầu
                  </button>
                </div>

                {currentSetQuestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold text-slate-600">
                      Câu hỏi ({currentSetQuestions.length} câu):
                    </span>
                    {currentSetQuestions.map((q, idx) => {
                      const isActive = activeExam?.id === q.id;
                      const outcome = examOutcomeMap[q.id];
                      const cls =
                        outcome === 'correct'
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : outcome === 'wrong'
                          ? 'border-rose-300 bg-rose-50 text-rose-800'
                          : outcome === 'viewed_solution'
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-white text-slate-700';
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => selectQuestionDirectly(q)}
                          className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition-all ${cls} ${
                            isActive ? 'ring-2 ring-[#2563EB] ring-offset-1' : 'hover:bg-slate-50'
                          }`}
                        >
                          C{q.questionNumber || idx + 1}
                        </button>
                      );
                    })}
                    <span className="ml-auto text-[10px] text-slate-500">
                      <span className="font-semibold text-emerald-700">Xanh: Đúng</span> ·{' '}
                      <span className="font-semibold text-rose-700">Đỏ: Sai</span> ·{' '}
                      <span className="font-semibold text-amber-700">Vàng: Đã xem giải (0 lưu)</span>
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Không gian làm bài: Đề ghim bên trái (F5 không mất) + Hội thoại Gia sư AI bên phải */}
      <div className={`grid grid-cols-1 gap-4 ${activeExam ? 'lg:grid-cols-12' : ''}`}>
        {activeExam && (
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#2563EB]">
                <Pin className="h-3.5 w-3.5" />
                {studyMode === 'EXAM_SET'
                  ? `Đang làm Bộ Đề · Câu ${currentSetIndex >= 0 ? currentSetIndex + 1 : 1}/${Math.max(1, currentSetQuestions.length)}`
                  : 'Đề bài đang làm (Tự lưu · F5 không mất)'}
              </div>
              <StatusPill tone={activeExam.questionType === 'MULTIPLE_CHOICE' ? 'primary' : 'warning'}>
                {activeExam.questionType === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : 'Tự luận'}
              </StatusPill>
            </div>

            {isCurrentSolutionViewedBeforeCorrect && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  <strong>Đã xem cách giải trước khi chọn đúng:</strong> Kết quả câu này sẽ <strong>không được lưu</strong> vào tiến trình cá nhân hóa.
                </span>
              </div>
            )}

            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500">
                <span className="font-bold text-slate-800">{activeExam.id}</span>
                <span>·</span>
                <span>{activeExam.subject}</span>
                <span>·</span>
                <span>{activeExam.difficulty}</span>
              </div>
              <h4 className="mt-1 text-sm font-bold text-slate-900">{activeExam.topic}</h4>
              <div className="mt-2.5 rounded-lg border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs font-medium leading-relaxed text-slate-900">
                {activeExam.problemStatement}
              </div>
            </div>

            {activeExam.questionType === 'MULTIPLE_CHOICE' && activeExam.options?.length > 0 ? (
              <div className="mt-3 space-y-2">
                <p className="text-[11px] font-semibold text-slate-600">Chọn đáp án của bạn:</p>
                {activeExam.options.map((opt) => {
                  const letter = opt.trim().charAt(0).toUpperCase();
                  const isChosen = selectedOption === letter;
                  const cls = isChosen
                    ? optionResult === 'correct'
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-900 font-bold'
                      : 'border-rose-400 bg-rose-50 text-rose-900 font-bold'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-[#2563EB] hover:bg-blue-50/40';
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={loading}
                      onClick={() => handleSelectOption(opt)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition-all ${cls}`}
                    >
                      <span>{opt}</span>
                      {isChosen && optionResult === 'correct' && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                      {isChosen && optionResult === 'wrong' && (
                        <XCircle className="h-4 w-4 text-rose-600" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50/40 p-3 text-xs text-slate-700">
                Đây là bài <strong>Tự luận giải viết</strong>. Bạn nhập đáp số hoặc lời giải vào ô chat bên phải để Gia sư AI chấm điểm và chỉ lỗi sai nếu có nhé!
              </div>
            )}

            {/* Hộp cảnh báo khi học sinh bấm Xem cách giải lúc CHƯA chọn đúng đáp án */}
            {pendingSolutionConfirm && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5">
                <div className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold">Cảnh báo: Bạn chưa chọn đúng đáp án!</p>
                    <p className="mt-0.5 leading-relaxed">
                      Nếu xem cách giải ngay bây giờ, <strong>kết quả câu này sẽ KHÔNG được lưu vào tiến trình cá nhân hóa</strong> của bạn. Bạn có chắc muốn xem luôn không?
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingSolutionConfirm(false)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Quay lại tự làm tiếp
                  </button>
                  <button
                    type="button"
                    onClick={confirmViewSolutionWithoutProgress}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    Vẫn xem cách giải (Không lưu tiến trình)
                  </button>
                </div>
              </div>
            )}

            {/* Đáp án & Ảnh bài làm đã lưu của câu hiện tại — hiển thị ngay trên hàng nút thao tác, chỉ xóa khi bấm Làm lại */}
            {savedAnswersMap[activeExam.id] && (() => {
              const saved = savedAnswersMap[activeExam.id];
              const outcomeTone =
                saved.outcome === 'correct'
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : saved.outcome === 'wrong'
                  ? 'border-rose-200 bg-rose-50/60'
                  : saved.outcome === 'viewed_solution'
                  ? 'border-amber-200 bg-amber-50/60'
                  : 'border-blue-200 bg-blue-50/50';
              const badgeLabel =
                saved.outcome === 'correct'
                  ? 'Đạt / Đúng'
                  : saved.outcome === 'wrong'
                  ? 'Cần sửa lại'
                  : saved.outcome === 'viewed_solution'
                  ? 'Đã xem giải (0 lưu)'
                  : 'Đã lưu bài nộp';
              return (
                <div className={`mt-3 rounded-xl border p-3 ${outcomeTone}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-900">
                      <ClipboardCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                      <span>Đáp án đã hoàn thành của bạn</span>
                      <StatusPill
                        tone={
                          saved.outcome === 'correct'
                            ? 'success'
                            : saved.outcome === 'wrong'
                            ? 'danger'
                            : saved.outcome === 'viewed_solution'
                            ? 'warning'
                            : 'primary'
                        }
                      >
                        {badgeLabel}
                      </StatusPill>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-500">{saved.submittedAt}</span>
                      <button
                        type="button"
                        onClick={() => handleResetSingleQuestion(activeExam.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                        title="Xóa đáp án và ảnh đã lưu của câu này để làm lại"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Làm lại câu này
                      </button>
                    </div>
                  </div>

                  {saved.selectedOptionText && (
                    <p className="mt-2 rounded-lg border border-white/80 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-slate-800">
                      Đáp án đã chọn: <span className="text-[#2563EB]">{saved.selectedOptionText}</span>
                    </p>
                  )}

                  {saved.writtenAnswer && (
                    <div className="mt-2 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/80 bg-white/90 p-2.5 text-xs leading-relaxed text-slate-800">
                      {saved.writtenAnswer}
                    </div>
                  )}

                  {saved.imageDataUrl && (
                    <div className="mt-2 rounded-lg border border-white/80 bg-white/90 p-2">
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Camera className="h-3 w-3 text-[#2563EB]" />
                          Ảnh bài giải đã lưu: {saved.imageFileName || 'bai-giai.jpg'}
                        </span>
                        <a
                          href={saved.imageDataUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-[#2563EB] hover:underline"
                        >
                          Xem ảnh gốc
                        </a>
                      </div>
                      <img
                        src={saved.imageDataUrl}
                        alt={saved.imageFileName || 'Ảnh bài giải học sinh'}
                        className="max-h-48 w-full rounded-md border border-slate-200 object-contain bg-slate-50"
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Các nút thao tác dưới đề bài */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    callTutor('Cho mình xin gợi ý bài này với', {
                      prompt: 'gợi ý',
                      active_exam_id: activeExam.id,
                      action: 'HINT',
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  Xin gợi ý
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleRequestSolution}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Xem cách giải
                </button>
              </div>

              {studyMode === 'EXAM_SET' && currentSetQuestions.length > 1 ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentSetIndex <= 0}
                    onClick={() => selectQuestionDirectly(currentSetQuestions[currentSetIndex - 1])}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Câu trước
                  </button>
                  <button
                    type="button"
                    disabled={currentSetIndex < 0 || currentSetIndex >= currentSetQuestions.length - 1}
                    onClick={() => selectQuestionDirectly(currentSetQuestions[currentSetIndex + 1])}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40"
                  >
                    Câu tiếp
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    callTutor('Cho mình đổi sang bài khác nhé', {
                      prompt: 'bài tiếp',
                      active_exam_id: activeExam.id,
                      action: 'NEXT_EXAM',
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Đổi bài khác
                </button>
              )}
            </div>
          </div>
        )}

        {/* Khung Chat Gia sư AI bên phải */}
        <div
          className={`flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm ${
            activeExam ? 'lg:col-span-7' : ''
          }`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bot className="h-4 w-4 text-[#2563EB]" />
              Gia sư AI 24/7 (Đồng hành giải bài Trắc nghiệm &amp; Tự luận)
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option>Toán 12</option>
                <option>Ngữ Văn 12</option>
                <option>Tiếng Anh 12</option>
                <option>Vật Lý 12</option>
                <option>Hóa Học 12</option>
                <option>Sinh Học 12</option>
                <option>Lịch Sử 12</option>
                <option>Địa Lý 12</option>
                <option>GDKT&amp;PL 12</option>
                <option>Tin học 12</option>
                <option>Công nghệ 12</option>
              </select>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option>Bạn học đồng hành &amp; Luyện đề</option>
                <option>Gợi ý từng bước (chưa lộ đáp án)</option>
                <option>Chấm bài tự luận &amp; Chỉ lỗi sai</option>
              </select>
            </div>
          </div>

          <div className="h-[400px] space-y-3 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#2563EB] text-white'
                      : m.blocked
                      ? 'border border-rose-200 bg-rose-50 text-rose-800'
                      : m.warning
                      ? 'border border-amber-300 bg-amber-50/80 text-amber-950'
                      : m.isCorrect === true
                      ? 'border border-emerald-200 bg-emerald-50/70 text-slate-800'
                      : m.isCorrect === false
                      ? 'border border-amber-200 bg-amber-50/70 text-slate-800'
                      : 'border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  <p className="whitespace-pre-line">{renderRichText(m.text)}</p>
                  {m.citation && (
                    <p
                      className={`mt-2 flex items-center gap-1 text-[11px] font-medium ${
                        m.blocked ? 'text-rose-600' : m.warning ? 'text-amber-700' : 'text-[#2563EB]'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {m.citation}
                    </p>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs italic text-slate-500">Gia sư AI Qwen3-8B đang chấm và phản hồi...</div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
              Gợi ý {subject}:
            </span>
            {subjectQuickChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => callTutor(chip.text, { prompt: chip.text, active_exam_id: activeExam?.id })}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="mt-3 flex gap-2">
            <input
              ref={handwritingInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadHandwriting}
              className="hidden"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => handwritingInputRef.current?.click()}
              title="Tải ảnh bài giải viết tay để Qwen2.5-VL đọc và chỉ lỗi sai từng dòng"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5" />
              Ảnh bài giải (VL)
            </button>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                activeExam
                  ? activeExam.questionType === 'ESSAY'
                    ? 'Nhập đáp án bài tự luận (VD: 1 hoặc 2/3) hoặc nhắn "gợi ý"...'
                    : 'Chọn A/B/C/D ở bên trái hoặc nhắn "gợi ý", "bài tiếp"...'
                  : 'Nhắn chủ đề muốn luyện (VD: Tích phân từng phần, Oxyz, Dao động điều hòa)...'
              }
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#EA580C] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              Gửi
            </button>
          </form>
        </div>
      </div>

      {/* 4. Lịch sử 10 bài làm gần nhất (Gọn: Chỉ hiển thị Đề + Số lần Đúng / Sai) */}
      {studentProfile && studentProfile.attemptHistory && studentProfile.attemptHistory.length > 0 && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              Lịch sử 10 lượt làm bài gần nhất (Lưu MySQL)
            </h3>
            <StatusPill tone="primary">Chỉ lưu các câu tự làm (không xem giải trước)</StatusPill>
          </div>
          <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200/80">
            {studentProfile.attemptHistory.slice(0, 10).map((att) => (
              <div
                key={att.id}
                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-slate-50/70"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#2563EB]">{att.examId}</span>
                    <span className="font-semibold text-slate-800">{att.subject}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600">{att.topic}</span>
                  </div>
                  <p className="mt-0.5 truncate text-slate-700">{att.problemStatement}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                    Đúng: {att.examCorrectCount ?? (att.correct ? 1 : 0)} lần
                  </span>
                  <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
                    Sai: {att.examWrongCount ?? (att.correct ? 0 : 1)} lần
                  </span>
                  <StatusPill tone={att.correct ? 'success' : 'danger'}>
                    {att.correct ? 'Lần cuối: Đúng' : 'Lần cuối: Sai'}
                  </StatusPill>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
