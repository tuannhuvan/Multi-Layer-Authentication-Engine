import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Lightbulb,
  Pin,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { UserSession } from '../../services/api';
import { StatusPill } from '../../components/common/StatusPill';

interface AiTutorViewProps {
  session: UserSession;
}

interface TutorExam {
  id: string;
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

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citation?: string;
  blocked?: boolean;
  isCorrect?: boolean;
}

interface StudentTopicStat {
  examId: string;
  subject: string;
  topic: string;
  questionType: 'ESSAY' | 'MULTIPLE_CHOICE';
  correctCount: number;
  wrongCount: number;
  studentMastery: number;
  status: 'YEU_CAN_LUYEN' | 'TRUNG_BINH' | 'VUNG_KIEN_THUC';
}

interface StudentAttemptRecord {
  id: string;
  studentCode: string;
  examId: string;
  subject: string;
  topic: string;
  questionType: string;
  problemStatement: string;
  studentAnswer: string;
  correctAnswer: string;
  correct: boolean;
  aiSuggestion: string;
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
  const tutorStorageKey = `authshield_tutor_state_${studentCode}`;

  const savedTutor = (() => {
    try {
      const raw = localStorage.getItem(tutorStorageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const [subject, setSubject] = useState('Toán 12');
  const [mode, setMode] = useState('Bạn học đồng hành & Luyện đề');
  const [prompt, setPrompt] = useState<string>(savedTutor?.prompt || '');
  const [loading, setLoading] = useState(false);

  const [activeExam, setActiveExam] = useState<TutorExam | null>(savedTutor?.activeExam || null);
  const [selectedOption, setSelectedOption] = useState<string | null>(savedTutor?.selectedOption || null);
  const [optionResult, setOptionResult] = useState<'correct' | 'wrong' | null>(savedTutor?.optionResult || null);
  const [trainedExamCount, setTrainedExamCount] = useState<number>(4);
  const [studentProfile, setStudentProfile] = useState<StudentWeaknessProfile | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMsg[]>(
    Array.isArray(savedTutor?.messages) && savedTutor.messages.length > 0
      ? savedTutor.messages
      : [
          {
            id: 'welcome',
            role: 'assistant',
            text: `Chào ${firstName}! Mình là bạn học Gia sư AI chạy Qwen3-8B nè 😊\nHôm nay bạn muốn ôn chủ đề nào? Cứ nhắn tên chủ đề (VD: "Tích phân từng phần", "Trắc nghiệm Oxyz", "Dao động điều hòa") hoặc bấm nhanh các gợi ý bên dưới. Đề bài đang làm & toàn bộ lịch sử đúng/sai của bạn đều được **tự động lưu lại (F5 không bị mất)** nhé!`,
            citation: `Kết nối kho đề Qwen3-8B (SCR-ADM-08) · Anti-IDOR Scope: ${studentCode}`,
          },
        ]
  );

  // Auto-save per-student state so F5 NEVER loses the active exam, draft answer, or chat!
  useEffect(() => {
    try {
      localStorage.setItem(
        tutorStorageKey,
        JSON.stringify({ activeExam, selectedOption, optionResult, messages, prompt })
      );
    } catch {
      // Ignore quota errors
    }
  }, [tutorStorageKey, activeExam, selectedOption, optionResult, messages, prompt]);

  useEffect(() => {
    fetch('/api/v1/ai/exams')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.items && Array.isArray(data.items)) {
          setTrainedExamCount(data.items.length);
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

  const callTutor = async (
    userDisplayText: string,
    payload: { prompt: string; active_exam_id?: string; action?: string },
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
          }
        }

        if (data.student_profile?.topics) {
          setStudentProfile(data.student_profile);
        }

        if (pickedLetter) {
          setSelectedOption(pickedLetter);
          setOptionResult(data.is_correct ? 'correct' : 'wrong');
        } else if (data.intent === 'CORRECT_ANSWER') {
          setOptionResult('correct');
        } else if (data.intent === 'WRONG_ANSWER') {
          setOptionResult('wrong');
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            citation: data.rag_citation,
            blocked: Boolean(data.blocked),
            isCorrect:
              data.intent === 'CORRECT_ANSWER'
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q) return;
    setPrompt('');
    callTutor(q, { prompt: q });
  };

  const handleSelectOption = (exam: TutorExam, optText: string) => {
    const letter = optText.trim().charAt(0).toUpperCase();
    callTutor(`Mình chọn đáp án ${optText}`, { prompt: letter, active_exam_id: exam.id }, letter);
  };

  return (
    <div className="space-y-5">
      {/* 1. PERSONALIZED WEAKNESS DIAGNOSIS (REAL DATA OF THIS STUDENT + PERSISTED ACROSS F5) */}
      <div className="edu-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
              <h3 className="text-sm font-bold text-slate-900">
                Phân tích Điểm yếu Thực tế của {studentProfile?.studentName || firstName} ({studentCode})
              </h3>
            </div>
            <p className="text-xs text-slate-600">
              Dữ liệu lấy trực tiếp từ <b>Bảng điểm thật</b>
              {studentProfile ? (
                <>
                  {' '}(TX1: <b>{studentProfile.tx1}</b> · TX2: <b>{studentProfile.tx2}</b> · GK: <b>{studentProfile.midterm}</b> · CK: <b>{studentProfile.finalExam}</b> · TB: <b>{studentProfile.averageScore}</b>)
                </>
              ) : null}{' '}
              và <b>lịch sử làm đúng/sai</b> của riêng bạn → tự động chọn đề từ <b>Kho đề chung ({trainedExamCount} đề)</b> để bù lỗ hổng.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="success" dot>Anti-IDOR: {studentCode}</StatusPill>
            {studentProfile?.weakestTopic && (
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  callTutor(`Cho mình luyện ngay chuyên đề đang yếu nhất: ${studentProfile.weakestTopic}`, {
                    prompt: studentProfile.weakestTopic || 'bài tập',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F26722] px-3 py-1.5 text-xs font-bold text-white hover:opacity-95 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Luyện ngay phần yếu nhất ({studentProfile.weakestMastery}%)
              </button>
            )}
          </div>
        </div>

        {/* Live Topic Weakness Bars */}
        {studentProfile?.topics && studentProfile.topics.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {studentProfile.topics.map((t) => {
              const barColor =
                t.status === 'YEU_CAN_LUYEN'
                  ? 'bg-rose-500'
                  : t.status === 'TRUNG_BINH'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
              return (
                <button
                  key={t.examId}
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    callTutor(`Cho mình luyện chuyên đề ${t.topic}`, { prompt: t.topic })
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-[#2563EB] hover:bg-[#F4F8FD] transition space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-slate-800 truncate">{t.topic}</span>
                    <span className="font-mono font-bold text-slate-900">{t.studentMastery}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${t.studentMastery}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                    <span>
                      {t.status === 'YEU_CAN_LUYEN'
                        ? 'Cần luyện thêm'
                        : t.status === 'TRUNG_BINH'
                        ? 'Đang cải thiện'
                        : 'Vững kiến thức'}
                    </span>
                    <span className="font-mono">
                      Đúng {t.correctCount} · Sai {t.wrongCount}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* AI Personalized Coaching Advice */}
        {studentProfile?.aiCoachAdvice && (
          <div className="rounded-xl border border-[#DCE7F5] bg-[#F4F8FD] px-4 py-3 text-xs text-slate-800 flex items-start gap-2.5">
            <Lightbulb className="h-4 w-4 shrink-0 text-[#F26722] mt-0.5" />
            <div>
              <b className="text-[#2563EB]">Gợi ý ôn tập cá nhân hóa từ Qwen3-8B:</b>{' '}
              {studentProfile.aiCoachAdvice}
            </div>
          </div>
        )}
      </div>

      {/* 2. SPLIT WORKSPACE: PINNED EXAM ON LEFT + CHAT ON RIGHT */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {activeExam && (
          <div className="lg:col-span-5 lg:sticky lg:top-20 edu-card p-5 space-y-4 border-[#DCE7F5] bg-[#F4F8FD]/60">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#2563EB]">
                <Pin className="h-3.5 w-3.5" />
                <span>Đề bài đang làm (Tự lưu · F5 không mất)</span>
              </div>
              <StatusPill
                tone={activeExam.questionType === 'MULTIPLE_CHOICE' ? 'primary' : 'warning'}
              >
                {activeExam.questionType === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : 'Tự luận giải viết'}
              </StatusPill>
            </div>

            <div className="space-y-1">
              <div className="font-mono text-[11px] font-semibold text-slate-500">
                {activeExam.id} · {activeExam.subject} · {activeExam.difficulty}
              </div>
              <h4 className="text-sm font-bold text-slate-900">{activeExam.topic}</h4>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs font-medium leading-relaxed text-slate-900 shadow-sm">
              {activeExam.problemStatement}
            </div>

            {activeExam.questionType === 'MULTIPLE_CHOICE' && activeExam.options?.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-600">
                  Chọn đáp án của bạn:
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {activeExam.options.map((opt) => {
                    const optLetter = opt.trim().charAt(0).toUpperCase();
                    const isPicked = selectedOption === optLetter;
                    let btnStyle =
                      'border-slate-300 bg-white text-slate-800 hover:border-[#2563EB] hover:bg-sky-50';
                    if (isPicked && optionResult === 'correct') {
                      btnStyle = 'border-emerald-500 bg-emerald-100 text-emerald-900 font-bold';
                    } else if (isPicked && optionResult === 'wrong') {
                      btnStyle = 'border-rose-400 bg-rose-100 text-rose-900 font-bold';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={loading}
                        onClick={() => handleSelectOption(activeExam, opt)}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs transition ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {isPicked && optionResult === 'correct' && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {isPicked && optionResult === 'wrong' && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeExam.questionType === 'ESSAY' && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11.5px] text-amber-900">
                Nhập đáp án hoặc bài giải của bạn vào khung chat bên phải để Gia sư AI chấm và chỉ lỗi sai nhé!
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  callTutor('Cho mình xin gợi ý bài này với!', {
                    prompt: 'gợi ý',
                    active_exam_id: activeExam.id,
                    action: 'HINT',
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                Xin gợi ý
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  callTutor('Xem cách giải chi tiết bài này giúp mình', {
                    prompt: 'lời giải',
                    active_exam_id: activeExam.id,
                    action: 'SOLUTION',
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Xem cách giải
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  callTutor('Cho mình đổi sang bài tập khác nhé!', {
                    prompt: 'bài tiếp',
                    active_exam_id: activeExam.id,
                    action: 'NEXT_EXAM',
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Đổi bài khác
              </button>
            </div>
          </div>
        )}

        <div className={`${activeExam ? 'lg:col-span-7' : 'lg:col-span-12'} edu-card p-5 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bot className="h-4 w-4 text-[#2563EB]" />
              Gia sư AI 24/7 (Đồng hành giải bài Trắc nghiệm &amp; Tự luận)
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700"
              >
                <option>Toán 12</option>
                <option>Vật Lý 12</option>
                <option>Hóa Học 12</option>
                <option>Tiếng Anh 12</option>
              </select>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700"
              >
                <option>Bạn học đồng hành &amp; Luyện đề</option>
                <option>Chỉ gợi ý từng bước</option>
                <option>Chấm đáp án &amp; chỉ lỗi sai</option>
              </select>
            </div>
          </div>

          <div className="h-[420px] space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 space-y-2 ${
                    m.role === 'user'
                      ? 'bg-[#2563EB] text-white'
                      : m.blocked
                      ? 'border border-rose-200 bg-rose-50 text-rose-800'
                      : m.isCorrect === true
                      ? 'border border-emerald-200 bg-emerald-50/90 text-slate-800'
                      : m.isCorrect === false
                      ? 'border border-amber-200 bg-amber-50/80 text-slate-800'
                      : 'border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  <div className="whitespace-pre-line leading-relaxed">
                    {m.role === 'user' ? m.text : renderRichText(m.text)}
                  </div>
                  {m.citation && (
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0284C7]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>{m.citation}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="flex flex-wrap gap-2 text-[11.5px]">
            {[
              'Cho mình bài tập Tích phân từng phần (Tự luận)',
              'Luyện Trắc nghiệm Hình học Oxyz',
              'Cho mình câu Trắc nghiệm Dao động điều hòa',
              'Tự luận khoảng cách Oxyz',
              'Cho mình xin gợi ý',
              'Xem điểm của HS002',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={loading}
                onClick={() => callTutor(chip, { prompt: chip })}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700 hover:border-[#2563EB] hover:bg-[#F4F8FD] hover:text-[#2563EB] transition"
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                activeExam
                  ? `Nhập đáp án cho ${activeExam.id} (VD: ${activeExam.questionType === 'MULTIPLE_CHOICE' ? 'A/B/C/D' : 'I = 1 hoặc 2/3'}), hoặc nhắn "gợi ý", "lời giải"...`
                  : 'Nhắn chủ đề muốn luyện (VD: Tích phân từng phần, Oxyz, Dao động điều hòa)...'
              }
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F26722] px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              Gửi
            </button>
          </form>
        </div>
      </div>

      {/* 3. PERSONALIZED ATTEMPT HISTORY FOR THIS STUDENT (PERSISTED ON SERVER + F5 SAFE) */}
      <div className="edu-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Lịch sử Các đề bạn đã làm ({studentProfile?.attemptHistory?.length || 0} lượt · Cá nhân hóa cho {studentCode})
            </h3>
            <p className="text-xs text-slate-500">
              Tự động lưu kết quả Đúng / Sai và gợi ý khắc phục của AI trên máy chủ (F5 hay đăng nhập lại vẫn giữ nguyên).
            </p>
          </div>
          <StatusPill tone="primary">Tự động lưu tiến độ</StatusPill>
        </div>

        {studentProfile?.attemptHistory && studentProfile.attemptHistory.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2 font-semibold">Đề / Chuyên đề</th>
                  <th className="px-3 py-2 font-semibold">Đáp án bạn gửi</th>
                  <th className="px-3 py-2 font-semibold">Đáp án chuẩn</th>
                  <th className="px-3 py-2 font-semibold">Kết quả</th>
                  <th className="px-3 py-2 font-semibold">Gợi ý của AI</th>
                  <th className="px-3 py-2 font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentProfile.attemptHistory.map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <div className="font-mono text-[11px] font-bold text-[#2563EB]">{att.examId} · {att.subject}</div>
                      <div className="font-medium text-slate-800">{att.topic}</div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-700">{att.studentAnswer}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-emerald-700">{att.correctAnswer}</td>
                    <td className="px-3 py-2.5">
                      <StatusPill tone={att.correct ? 'success' : 'danger'} dot>
                        {att.correct ? 'Đúng' : 'Sai'}
                      </StatusPill>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 max-w-xs">{att.aiSuggestion}</td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          callTutor(`Cho mình làm lại đề ${att.topic}`, { prompt: att.topic })
                        }
                        className="rounded-lg border border-[#2563EB] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-[#F4F8FD]"
                      >
                        Làm lại
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
            Bạn chưa nộp đáp án bài nào. Hãy chọn 1 đề ở trên và gửi đáp án để hệ thống tự động lưu lịch sử đúng/sai và cá nhân hóa lộ trình ôn tập cho riêng bạn!
          </div>
        )}
      </div>
    </div>
  );
};
