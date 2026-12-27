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

  // Chế độ học: SINGLE (từng bài lẻ 1 câu) | EXAM_SET (làm theo Bộ Đề)
  const [studyMode, setStudyMode] = useState<'SINGLE' | 'EXAM_SET'>(savedTutor?.studyMode || 'SINGLE');
  const [examSets, setExamSets] = useState<ExamSetInfo[]>([]);
  const [allBankQuestions, setAllBankQuestions] = useState<TutorExam[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<string>(savedTutor?.selectedSetId || '');
  const [inExamSetSession, setInExamSetSession] = useState<boolean>(Boolean(savedTutor?.inExamSetSession));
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
  const [pendingSolutionConfirm, setPendingSolutionConfirm] = useState(false);

  const [subject, setSubject] = useState('Toán 12');
  const [mode, setMode] = useState('Bạn học đồng hành & Luyện đề');
  const [prompt, setPrompt] = useState<string>(savedTutor?.prompt || '');
  const [loading, setLoading] = useState(false);

  const [activeExam, setActiveExam] = useState<TutorExam | null>(savedTutor?.activeExam || null);
  const [selectedOption, setSelectedOption] = useState<string | null>(savedTutor?.selectedOption || null);
  const [optionResult, setOptionResult] = useState<'correct' | 'wrong' | null>(savedTutor?.optionResult || null);
  const [studentProfile, setStudentProfile] = useState<StudentWeaknessProfile | null>(null);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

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
          studyMode,
          selectedSetId,
          inExamSetSession,
          setLastQuestionMap,
          activeExam,
          selectedOption,
          optionResult,
          solutionViewedMap,
          examOutcomeMap,
          messages,
          prompt,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    tutorStorageKey,
    studyMode,
    selectedSetId,
    inExamSetSession,
    setLastQuestionMap,
    activeExam,
    selectedOption,
    optionResult,
    solutionViewedMap,
    examOutcomeMap,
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
    if (activeExam?.subject) {
      setSubject(activeExam.subject);
    }
  }, [activeExam?.subject]);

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
    setSelectedOption(null);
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
    pickedLetter?: string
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
          setSelectedOption(pickedLetter);
          setOptionResult(data.is_correct ? 'correct' : 'wrong');
          if (examKey) {
            setExamOutcomeMap((prev) => ({
              ...prev,
              [examKey]: viewedFlag ? 'viewed_solution' : data.is_correct ? 'correct' : 'wrong',
            }));
          }
        } else if (data.intent === 'CORRECT_ANSWER') {
          setOptionResult('correct');
          if (examKey) {
            setExamOutcomeMap((prev) => ({
              ...prev,
              [examKey]: viewedFlag ? 'viewed_solution' : 'correct',
            }));
          }
        } else if (data.intent === 'WRONG_ANSWER') {
          setOptionResult('wrong');
          if (examKey) {
            setExamOutcomeMap((prev) => ({
              ...prev,
              [examKey]: viewedFlag ? 'viewed_solution' : 'wrong',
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
      letter
    );
  };

  // Cải tiến 5: Gửi ảnh bài giải viết tay cho Qwen2.5-VL Vision OCR chấm từng dòng
  const handleUploadHandwriting = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = typeof reader.result === 'string' ? reader.result : '';
      setMessages((prev) => [
        ...prev,
        {
          id: `u-img-${Date.now()}`,
          role: 'user',
          text: `📷 Đã gửi ảnh bài giải viết tay: **${file.name}**${activeExam ? ` (Bài ${activeExam.id})` : ''}`,
        },
      ]);
      setLoading(true);
      try {
        const res = await fetch('/api/v1/ai/tutor/grade-handwriting', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            active_exam_id: activeExam?.id || '',
            file_name: file.name,
            image_base64: base64.slice(0, 60000),
            student_note: prompt.trim(),
            username: session.username,
            student_code: studentCode,
          }),
        });
        if (res.ok) {
          const data = await res.json();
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
                    setStudyMode('SINGLE');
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

          {/* TẦNG 1: Các Môn học — Bấm vào từng Môn mới mở Tầng 2 (Chuyên đề yếu & Nhận xét GV môn đó) */}
          <div className="mt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Phân tích theo Môn học (Bấm vào 1 môn để xem chi tiết phần yếu bên trong):
              </span>
              {expandedSubject && (
                <button
                  type="button"
                  onClick={() => setExpandedSubject(null)}
                  className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                >
                  Thu gọn chi tiết môn {expandedSubject}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-6">
              {(studentProfile.subjectSummaries || []).map((subj) => {
                const isOpen = expandedSubject === subj.subject;
                return (
                  <button
                    key={subj.subject}
                    type="button"
                    onClick={() => {
                      const next = isOpen ? null : subj.subject;
                      setExpandedSubject(next);
                      if (next) setSubject(next);
                    }}
                    className={`rounded-lg border p-3 text-left transition-all ${
                      isOpen
                        ? 'border-[#2563EB] bg-blue-50/60 ring-1 ring-[#2563EB]'
                        : 'border-slate-200/80 bg-slate-50/60 hover:border-[#2563EB]/60 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-bold text-slate-900">{subj.subject}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
                          isOpen ? 'rotate-180 text-[#2563EB]' : ''
                        }`}
                      />
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="font-mono text-sm font-bold text-slate-900">{subj.mastery}%</span>
                      <span
                        className={`text-[10px] font-semibold ${
                          subj.mastery < 70
                            ? 'text-rose-600'
                            : subj.mastery < 82
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        {subj.mastery < 70 ? 'Cần cải thiện' : subj.mastery < 82 ? 'Khá' : 'Thế mạnh'}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${
                          subj.mastery < 70
                            ? 'bg-rose-500'
                            : subj.mastery < 82
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${subj.mastery}%` }}
                      />
                    </div>
                    <div className="mt-1.5 truncate text-[10px] text-slate-500">
                      {subj.weakTopicCount > 0 ? `${subj.weakTopicCount} phần yếu` : 'Ổn định'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TẦNG 2: Chỉ hiển thị khi học sinh bấm chọn 1 Môn học */}
          {expandedSubject && (
            <div className="mt-3 space-y-3 rounded-xl border border-blue-200 bg-blue-50/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-[#2563EB]">
                  Chi tiết điểm yếu &amp; đánh giá Giáo viên — Môn {expandedSubject}
                </h4>
                <span className="text-[11px] text-slate-500">
                  Bấm vào bất kỳ chuyên đề nào bên dưới để Gia sư AI ra bài luyện ngay
                </span>
              </div>

              {/* Đánh giá của Giáo viên thuộc đúng môn đang chọn */}
              {(studentProfile.teacherAssessments || [])
                .filter((ta) => ta.subject === expandedSubject)
                .map((ta) => (
                  <div key={ta.id} className="rounded-lg border border-blue-200/80 bg-white px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="flex items-center gap-1.5 font-bold text-[#2563EB]">
                        <UserCheck className="h-3.5 w-3.5" />
                        {ta.assignmentTitle} · {ta.teacherName}
                      </span>
                      <span className="font-mono font-bold text-slate-800">
                        {ta.score}đ ({ta.correctCount}Đ/{ta.wrongCount}S)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700">&ldquo;{ta.teacherComment}&rdquo;</p>
                  </div>
                ))}

              {/* Các chuyên đề thuộc đúng môn đang chọn */}
              {(() => {
                const subTopics = studentProfile.topics.filter((t) => t.subject === expandedSubject);
                if (subTopics.length === 0) {
                  return (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-600">
                      Chưa có chuyên đề nào trong Kho Đề của môn <strong>{expandedSubject}</strong>. Ban Giám hiệu có thể thêm bộ đề môn này ở trang <code className="font-mono">SCR-ADM-08</code>!
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                    {subTopics.map((t) => (
                      <button
                        key={t.topic}
                        type="button"
                        onClick={() => {
                          setStudyMode('SINGLE');
                          callTutor(`Cho mình luyện chuyên đề ${t.topic}`, {
                            prompt: `luyện ${t.topic}`,
                            action: 'NEXT_EXAM',
                          });
                        }}
                        className="rounded-lg border border-slate-200 bg-white p-3 text-left transition-colors hover:border-[#2563EB] hover:bg-blue-50/30"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-bold text-slate-900">{t.topic}</span>
                          <span className="font-mono text-xs font-bold text-slate-900">{t.studentMastery}%</span>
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
                          <span>{t.studentMastery < 70 ? 'Yếu — Cần luyện' : t.studentMastery < 85 ? 'Khá ổn' : 'Vững kiến thức'}</span>
                          <span className="font-mono">
                            GV: {t.teacherCorrectCount ?? 0}Đ/{t.teacherWrongCount ?? 0}S · AI: {t.aiCorrectCount ?? 0}Đ/{t.aiWrongCount ?? 0}S
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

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
                      onClick={() => setInExamSetSession(false)}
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
    </div>
  );
};
