import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  GraduationCap,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { UserSession } from '../../services/api';
import { StatusPill } from '../../components/common/StatusPill';

interface AiLearningProgressInsightsViewProps {
  session: UserSession;
  viewerRole: 'PARENT' | 'TEACHER' | 'BOARD';
  onOpenStudyWithChild?: () => void;
}

interface SubjectSummary {
  subject: string;
  mastery: number;
  weakTopicCount: number;
}

interface AttemptRow {
  id: string;
  examId: string;
  subject: string;
  topic: string;
  problemStatement: string;
  correct: boolean;
  examCorrectCount?: number;
  examWrongCount?: number;
}

interface StudentOverviewRow {
  studentCode: string;
  studentName: string;
  classId: string;
  averageScore: number;
  academicRank: string;
  weakestTopic: string;
  weakestMastery: number;
  recommendedBlockCode: string;
  aiCorrectCount: number;
  aiWrongCount: number;
  totalAttempts: number;
  teacherCorrectTotal: number;
  teacherWrongTotal: number;
  latestTeacherComment: string;
  subjectSummaries: SubjectSummary[];
  attemptHistory: AttemptRow[];
}

interface ClassOverview {
  classId: string;
  studentCount: number;
  studentsNeedSupport: number;
  avgWeakestMastery: number;
  topWeakTopic: string;
  students: StudentOverviewRow[];
}

interface AdvisorMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citation?: string;
  blocked?: boolean;
}

function renderBoldText(text: string): React.ReactNode {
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

export const AiLearningProgressInsightsView: React.FC<AiLearningProgressInsightsViewProps> = ({
  session,
  viewerRole,
  onOpenStudyWithChild,
}) => {
  const isParent = viewerRole === 'PARENT';
  const childCode = session.linked_student_code || 'HS001';
  const assignedClasses = session.assigned_classes && session.assigned_classes.length > 0 ? session.assigned_classes : ['12A1'];

  const [classes, setClasses] = useState<ClassOverview[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>(assignedClasses[0] || '12A1');
  const [selectedStudentCode, setSelectedStudentCode] = useState<string>(childCode);
  const [studentSearch, setStudentSearch] = useState('');
  const [parentProfile, setParentProfile] = useState<StudentOverviewRow | null>(null);

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<AdvisorMsg[]>([
    {
      id: 'welcome-advisor',
      role: 'assistant',
      text: isParent
        ? `Chào Phụ huynh! Mình là **Trợ lý AI Qwen3-8B** đồng hành cùng gia đình. Phụ huynh có thể xem chi tiết kết quả học tập qua Gia sư AI của con (**${childCode}**) bên cạnh và hỏi mình bất cứ điều gì về tình hình học gần đây, phần con còn yếu hay định hướng khối thi nhé!`
        : viewerRole === 'BOARD'
        ? `Chào Ban Giám hiệu / Phó Hiệu trưởng! Mình là **Trợ lý Phân tích Học tập AI (Qwen3-8B)**. Thầy/Cô có thể theo dõi kết quả tự luyện Gia sư AI của toàn trường theo từng lớp và đặt câu hỏi phân tích nhanh ngay tại đây.`
        : `Chào Thầy/Cô! Mình là **Trợ lý Giảng dạy AI (Qwen3-8B)**. Thầy/Cô có thể xem kết quả học tập qua Gia sư AI của tất cả các lớp mình đang giảng dạy (**${assignedClasses.join(', ')}**) và hỏi mình phân tích từng lớp hoặc từng học sinh nhé!`,
      citation: isParent
        ? `Anti-IDOR Phụ huynh · Scope: ${childCode}`
        : viewerRole === 'BOARD'
        ? 'Phạm vi Ban Giám hiệu / Phó Hiệu trưởng · Toàn trường'
        : `Phạm vi Giáo viên · Các lớp được phân công: ${assignedClasses.join(', ')}`,
    },
  ]);

  useEffect(() => {
    if (isParent) {
      fetch(`/api/v1/ai/tutor/profile?studentCode=${encodeURIComponent(childCode)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data) return;
          const hist: AttemptRow[] = Array.isArray(data.attemptHistory) ? data.attemptHistory : [];
          setParentProfile({
            studentCode: data.studentCode || childCode,
            studentName: data.studentName || 'Nguyễn Hải An',
            classId: '12A1',
            averageScore: data.averageScore ?? 8.6,
            academicRank: data.academicRank || 'GIOI',
            weakestTopic: data.weakestTopic || 'Dao động điều hòa',
            weakestMastery: data.weakestMastery ?? 65,
            recommendedBlockCode: data.recommendedBlockCode || 'A01',
            aiCorrectCount: hist.filter((h) => h.correct).length,
            aiWrongCount: hist.filter((h) => !h.correct).length,
            totalAttempts: hist.length,
            teacherCorrectTotal: data.teacherCorrectTotal ?? 0,
            teacherWrongTotal: data.teacherWrongTotal ?? 0,
            latestTeacherComment: data.latestTeacherComment || '',
            subjectSummaries: Array.isArray(data.subjectSummaries) ? data.subjectSummaries : [],
            attemptHistory: hist,
          });
        })
        .catch(() => {});
    } else {
      const classesParam = viewerRole === 'BOARD' ? '' : assignedClasses.join(',');
      fetch(`/api/v1/ai/tutor/class-overview?role=${viewerRole}&classes=${encodeURIComponent(classesParam)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (Array.isArray(data?.classes) && data.classes.length > 0) {
            setClasses(data.classes);
            setSelectedClassId((prev) =>
              data.classes.some((c: ClassOverview) => c.classId === prev) ? prev : data.classes[0].classId
            );
            const firstStudent = data.classes[0]?.students?.[0];
            if (firstStudent) setSelectedStudentCode(firstStudent.studentCode);
          }
        })
        .catch(() => {});
    }
  }, [isParent, childCode, viewerRole]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages]);

  const activeClass = classes.find((c) => c.classId === selectedClassId) || classes[0] || null;
  const filteredStudents = (activeClass?.students || []).filter((s) => {
    if (!studentSearch.trim()) return true;
    const kw = studentSearch.trim().toLowerCase();
    return s.studentName.toLowerCase().includes(kw) || s.studentCode.toLowerCase().includes(kw);
  });
  const activeStudent: StudentOverviewRow | null = isParent
    ? parentProfile
    : filteredStudents.find((s) => s.studentCode === selectedStudentCode) || filteredStudents[0] || null;

  const askAdvisor = async (textToAsk: string) => {
    const q = textToAsk.trim();
    if (!q || asking) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: q }]);
    setAsking(true);
    try {
      const res = await fetch('/api/v1/ai/tutor/advisor-ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: viewerRole,
          question: q,
          student_code: isParent ? childCode : activeStudent?.studentCode || '',
          class_id: activeClass?.classId || '12A1',
          allowed_classes: viewerRole === 'BOARD' ? [] : assignedClasses,
          username: session.username,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            citation: data.citation,
            blocked: Boolean(data.blocked),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', text: 'Không kết nối được tới Spring Boot (18080). Vui lòng kiểm tra server!' },
      ]);
    } finally {
      setAsking(false);
    }
  };

  const handleSubmitAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question;
    setQuestion('');
    askAdvisor(q);
  };

  const quickPrompts = isParent
    ? [
        `Dạo này con ${activeStudent?.studentName || 'Nguyễn Hải An'} học trên Gia sư AI thế nào?`,
        'Con mình đang yếu phần nào nhất và cần ôn gì?',
        'Con nên thi đại học khối nào phù hợp nhất?',
        'Cho tôi xem kết quả của HS002 (Test Anti-IDOR)',
      ]
    : [
        `Tổng hợp kết quả Gia sư AI gần đây của lớp ${activeClass?.classId || '12A1'}`,
        `Những học sinh nào lớp ${activeClass?.classId || '12A1'} cần phụ đạo gấp?`,
        activeStudent ? `Phân tích chi tiết em ${activeStudent.studentName} (${activeStudent.studentCode})` : 'Phân tích học sinh yếu nhất lớp',
      ];

  return (
    <div className="space-y-4">
      {/* Header Role Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500">
            <span className="font-bold text-[#2563EB]">
              {isParent ? 'Phụ huynh' : viewerRole === 'BOARD' ? 'Ban Giám hiệu / Phó Hiệu trưởng' : 'Giáo viên Bộ môn / Chủ nhiệm'}
            </span>
            <span>·</span>
            <span>Kết quả Học tập qua Gia sư AI (Qwen3-8B · MySQL Live)</span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            {isParent
              ? `Theo dõi Kết quả Gia sư AI của con: ${activeStudent?.studentName || 'Nguyễn Hải An'} (${childCode})`
              : viewerRole === 'BOARD'
              ? 'Báo cáo Kết quả Học tập Gia sư AI Toàn trường theo Lớp'
              : `Kết quả Học tập Gia sư AI — Các lớp đang giảng dạy (${assignedClasses.join(', ')})`}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone="success">
            {isParent ? `Anti-IDOR: Chỉ xem ${childCode}` : viewerRole === 'BOARD' ? 'Phạm vi: Toàn trường' : `Phạm vi: ${assignedClasses.length} lớp`}
          </StatusPill>
          {isParent && onOpenStudyWithChild && (
            <button
              type="button"
              onClick={onOpenStudyWithChild}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Học cùng con (Gia sư AI 24/7)
            </button>
          )}
        </div>
      </div>

      {/* Bộ chọn Lớp & Danh sách Học sinh (Chỉ hiện cho Giáo viên & Phó Hiệu trưởng / Board) */}
      {!isParent && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Users className="h-4 w-4 text-[#2563EB]" />
                Chọn lớp:
              </span>
              {classes.map((c) => (
                <button
                  key={c.classId}
                  type="button"
                  onClick={() => {
                    setSelectedClassId(c.classId);
                    if (c.students[0]) setSelectedStudentCode(c.students[0].studentCode);
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    activeClass?.classId === c.classId
                      ? 'bg-[#2563EB] text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Lớp {c.classId} ({c.studentCount} HS)
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Tìm mã HS hoặc họ tên..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          {activeClass && (
            <>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="text-[11px] text-slate-500">Chuyên đề yếu phổ biến nhất lớp {activeClass.classId}</div>
                  <div className="mt-1 text-sm font-bold text-rose-700">{activeClass.topWeakTopic}</div>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="text-[11px] text-slate-500">Học sinh cần phụ đạo (&lt;70%)</div>
                  <div className="mt-1 font-mono text-sm font-bold text-amber-700">
                    {activeClass.studentsNeedSupport} / {activeClass.studentCount} học sinh
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="text-[11px] text-slate-500">Mức thành thạo phần yếu trung bình</div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#2563EB]">{activeClass.avgWeakestMastery}%</div>
                </div>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                      <th className="py-2 pr-3">Mã HS</th>
                      <th className="py-2 pr-3">Họ và tên</th>
                      <th className="py-2 pr-3">Điểm TB</th>
                      <th className="py-2 pr-3">Tự luyện Gia sư AI</th>
                      <th className="py-2 pr-3">Phần yếu nhất</th>
                      <th className="py-2 text-right">Khối gợi ý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((st) => {
                      const selected = activeStudent?.studentCode === st.studentCode;
                      return (
                        <tr
                          key={st.studentCode}
                          onClick={() => setSelectedStudentCode(st.studentCode)}
                          className={`cursor-pointer transition-colors ${
                            selected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 pr-3 font-mono font-bold text-[#2563EB]">{st.studentCode}</td>
                          <td className="py-2.5 pr-3 font-semibold text-slate-900">{st.studentName}</td>
                          <td className="py-2.5 pr-3 font-mono font-bold text-slate-800">{st.averageScore}</td>
                          <td className="py-2.5 pr-3 font-mono text-[11px]">
                            <span className="font-semibold text-emerald-700">{st.aiCorrectCount}Đ</span> /{' '}
                            <span className="font-semibold text-rose-700">{st.aiWrongCount}S</span>{' '}
                            <span className="text-slate-400">({st.totalAttempts} lượt)</span>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span className="font-medium text-slate-800">{st.weakestTopic}</span>{' '}
                            <span className="font-mono text-[11px] font-bold text-rose-600">({st.weakestMastery}%)</span>
                          </td>
                          <td className="py-2.5 text-right">
                            <StatusPill tone="primary">Khối {st.recommendedBlockCode}</StatusPill>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* 2 cột: Trái = Chi tiết kết quả Gia sư AI của học sinh/con; Phải = Hỏi trực tiếp AI Qwen3-8B */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Trái: Hồ sơ năng lực & 10 lượt làm bài gần nhất */}
        <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-6">
          {activeStudent ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <GraduationCap className="h-4 w-4 text-[#2563EB]" />
                    {activeStudent.studentName} ({activeStudent.studentCode} · Lớp {activeStudent.classId})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Điểm TB: <strong className="font-mono text-slate-800">{activeStudent.averageScore}</strong> · Tự luyện AI:{' '}
                    <strong className="text-emerald-700">{activeStudent.aiCorrectCount} đúng</strong> /{' '}
                    <strong className="text-rose-700">{activeStudent.aiWrongCount} sai</strong>
                  </p>
                </div>
                <StatusPill tone="primary">
                  <Award className="mr-1 inline h-3 w-3" />
                  Khối {activeStudent.recommendedBlockCode}
                </StatusPill>
              </div>

              {activeStudent.latestTeacherComment && (
                <div className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3 text-xs text-slate-700">
                  <div className="flex items-center gap-1.5 font-bold text-[#2563EB]">
                    <UserCheck className="h-3.5 w-3.5" />
                    Đánh giá gần nhất từ Giáo viên:
                  </div>
                  <p className="mt-1">{activeStudent.latestTeacherComment}</p>
                </div>
              )}

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" />
                  Năng lực từng môn học:
                </h4>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {activeStudent.subjectSummaries.map((s) => (
                    <div key={s.subject} className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">{s.subject}</span>
                        <span className="font-mono font-bold text-slate-900">{s.mastery}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${
                            s.mastery < 70 ? 'bg-rose-500' : s.mastery < 82 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${s.mastery}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold text-slate-800">
                  Lịch sử 10 lượt làm bài Gia sư AI gần nhất:
                </h4>
                {activeStudent.attemptHistory.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                    Học sinh chưa có lượt tự luyện nào trên Gia sư AI.
                  </p>
                ) : (
                  <div className="max-h-[240px] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200/80">
                    {activeStudent.attemptHistory.slice(0, 10).map((att) => (
                      <div key={att.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="font-mono text-[11px] font-bold text-[#2563EB]">
                            {att.examId} · {att.subject} · {att.topic}
                          </div>
                          <p className="truncate text-[11px] text-slate-600">{att.problemStatement}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="font-mono text-[10px] font-semibold text-emerald-700">
                            {att.examCorrectCount ?? (att.correct ? 1 : 0)}Đ
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-rose-700">
                            {att.examWrongCount ?? (att.correct ? 0 : 1)}S
                          </span>
                          <StatusPill tone={att.correct ? 'success' : 'danger'}>
                            {att.correct ? 'Đúng' : 'Sai'}
                          </StatusPill>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">Đang tải dữ liệu học sinh từ MySQL...</p>
          )}
        </div>

        {/* Phải: Khung Chat hỏi trực tiếp AI Qwen3-8B về tình hình học gần đây */}
        <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bot className="h-4 w-4 text-[#2563EB]" />
              {isParent
                ? 'Hỏi AI Qwen3-8B về kết quả học gần đây của con'
                : 'Hỏi AI Qwen3-8B phân tích kết quả học của Lớp / Học sinh'}
            </h3>
          </div>

          <div className="h-[340px] space-y-3 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#2563EB] text-white'
                      : m.blocked
                      ? 'border border-rose-200 bg-rose-50 text-rose-800'
                      : 'border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  <p className="whitespace-pre-line">{renderBoldText(m.text)}</p>
                  {m.citation && (
                    <p className={`mt-1.5 flex items-center gap-1 text-[10px] font-medium ${m.blocked ? 'text-rose-600' : 'text-[#2563EB]'}`}>
                      <ShieldCheck className="h-3 w-3" />
                      {m.citation}
                    </p>
                  )}
                </div>
              </div>
            ))}
            {asking && <div className="text-xs italic text-slate-500">Qwen3-8B đang phân tích dữ liệu học tập...</div>}
            <div ref={chatEndRef} />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => askAdvisor(p)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]"
              >
                {p}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmitAsk} className="mt-3 flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                isParent
                  ? 'Hỏi AI về điểm số, phần yếu hoặc lịch sử học gần đây của con...'
                  : 'Hỏi AI về lớp đang dạy hoặc 1 học sinh cụ thể...'
              }
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none"
            />
            <button
              type="submit"
              disabled={asking}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-semibold text-white hover:bg-[#EA580C] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              Hỏi AI
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
