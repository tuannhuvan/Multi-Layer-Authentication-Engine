import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Brain,
  CheckCircle2,
  Database,
  Download,
  FilePlus2,
  FolderPlus,
  Layers,
  Lightbulb,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { UserSession } from '../../services/api';
import { StatusPill } from '../../components/common/StatusPill';

interface ExamBankPageViewProps {
  session: UserSession;
  onNotify: (title: string, detail: string) => void;
}

export interface ExamQuestionItem {
  id: string;
  examSetId: string;
  questionNumber: number;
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
  understandingScore: number;
  methodScore: number;
  answerAccuracyScore: number;
  overallMastery: number;
  masteryLevel: 'THANH_THAO' | 'KHA' | 'CAN_TRAIN_THEM';
  aiDiagnosis: string;
}

interface ExamSet {
  id: string;
  title: string;
  subject: string;
  sizeCategory: 'SMALL_10' | 'LARGE_40';
  targetQuestionCount: number;
  durationMinutes: number;
  createdBy: string;
  createdAt?: string;
}

const AI_MASTERY_THRESHOLD = 80;

const SUBJECT_LIST = [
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
];

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseBulkContent(rawText: string, defaultSubject: string, fileName?: string): Array<Record<string, unknown>> {
  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) return [];

  // 1. JSON array
  if (trimmed.startsWith('[') || fileName?.toLowerCase().endsWith('.json')) {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed.map((row: Record<string, unknown>) => {
        const opts = Array.isArray(row.options)
          ? row.options.map(String)
          : typeof row.options === 'string' && row.options.trim()
          ? row.options.split(';').map((s) => s.trim()).filter(Boolean)
          : [];
        return {
          subject: String(row.subject || defaultSubject),
          topic: String(row.topic || defaultSubject),
          difficulty: String(row.difficulty || 'Vận dụng'),
          question_type: String(row.question_type || (opts.length > 0 ? 'MULTIPLE_CHOICE' : 'ESSAY')),
          options: opts,
          problem_statement: String(row.problem_statement || row.question || ''),
          solving_hints: String(row.solving_hints || row.hints || 'Đọc kỹ giả thiết và áp dụng công thức chuẩn.'),
          solving_method: String(row.solving_method || row.method || 'Phân tích đề → Biến đổi → Kết luận.'),
          detailed_solution: String(row.detailed_solution || row.solution || ''),
          final_answer: String(row.final_answer || row.answer || 'A'),
          common_mistake: String(row.common_mistake || 'Kiểm tra kỹ dấu và điều kiện bài toán.'),
        };
      });
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (lines.length === 0) return [];

  // 2. CSV file (has header or .csv extension)
  const isCsv =
    Boolean(fileName?.toLowerCase().endsWith('.csv')) ||
    (lines[0].includes(',') && !lines[0].includes('|'));

  if (isCsv) {
    const firstCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
    const hasHeader =
      firstCols.some((c) => c.includes('problem') || c.includes('đề') || c.includes('answer') || c.includes('đáp án'));
    const dataLines = hasHeader ? lines.slice(1) : lines;
    return dataLines
      .map((line) => {
        const cols = parseCsvLine(line);
        const statement = cols[0] || '';
        if (!statement) return null;
        const answer = cols[1] || 'A';
        const topic = cols[2] || defaultSubject;
        const hints = cols[3] || 'Đọc kỹ đề và áp dụng công thức chuẩn.';
        const solution = cols[4] || `Đáp án chuẩn: ${answer}`;
        const optsRaw = cols[5]
          ? cols[5]
              .split(';')
              .map((o) => o.trim())
              .filter(Boolean)
          : [];
        const diff = cols[6] || 'Vận dụng';
        return {
          subject: defaultSubject,
          topic,
          difficulty: diff,
          question_type: optsRaw.length > 0 ? 'MULTIPLE_CHOICE' : 'ESSAY',
          options: optsRaw,
          problem_statement: statement,
          solving_hints: hints,
          solving_method: 'Phân tích giả thiết → Áp dụng công thức → Đối chiếu đáp án.',
          detailed_solution: solution,
          final_answer: answer,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }

  // 3. Pipe-delimited TXT (Đề bài | Đáp án | Chuyên đề | Gợi ý | Lời giải | A; B; C; D)
  return lines.map((line) => {
    const parts = line.split('|').map((p) => p.trim());
    const statement = parts[0] || '';
    const answer = parts[1] || 'A';
    const topic = parts[2] || defaultSubject;
    const hints = parts[3] || 'Đọc kỹ đề và áp dụng công thức chuẩn.';
    const solution = parts[4] || `Đáp án chuẩn: ${answer}`;
    const optsRaw = parts[5]
      ? parts[5]
          .split(';')
          .map((o) => o.trim())
          .filter(Boolean)
      : [];
    return {
      subject: defaultSubject,
      topic,
      difficulty: 'Vận dụng',
      question_type: optsRaw.length > 0 ? 'MULTIPLE_CHOICE' : 'ESSAY',
      options: optsRaw,
      problem_statement: statement,
      solving_hints: hints,
      solving_method: 'Phân tích giả thiết → Áp dụng công thức → Đối chiếu đáp án.',
      detailed_solution: solution,
      final_answer: answer,
    };
  });
}

const ScoreBar: React.FC<{ label: string; score: number }> = ({ label, score }) => {
  const color = score >= 90 ? 'bg-emerald-500' : score >= 75 ? 'bg-[#2563EB]' : 'bg-amber-500';
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-600">{label}</span>
        <span className="font-mono font-bold text-slate-900">{score}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
};

export const ExamBankPageView: React.FC<ExamBankPageViewProps> = ({ session, onNotify }) => {
  const [examSets, setExamSets] = useState<ExamSet[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [setSearch, setSetSearch] = useState<string>('');
  const [sizeFilter, setSizeFilter] = useState<'ALL' | 'SMALL_10' | 'LARGE_40'>('ALL');
  const [questionStatusFilter, setQuestionStatusFilter] = useState<'ALL' | 'HAS_QUESTIONS' | 'EMPTY'>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'MOST_QUESTIONS' | 'TITLE_ASC'>('NEWEST');
  const [setPage, setSetPage] = useState<number>(1);
  const [setPageSize, setSetPageSize] = useState<number>(6);
  const [selectedSetId, setSelectedSetId] = useState<string>('');
  const [questions, setQuestions] = useState<ExamQuestionItem[]>([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('');
  const [masteryFilter, setMasteryFilter] = useState<'ALL' | 'THANH_THAO' | 'KHA' | 'CAN_TRAIN_THEM'>('ALL');
  const [dbConnected, setDbConnected] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Form tạo Bộ Đề mới (nhập tay)
  const [showNewSetForm, setShowNewSetForm] = useState(false);
  const [newSetTitle, setNewSetTitle] = useState('');
  const [newSetSubject, setNewSetSubject] = useState('Toán 12');
  const [newSetSize, setNewSetSize] = useState<'SMALL_10' | 'LARGE_40'>('SMALL_10');
  const [newSetTargetCount, setNewSetTargetCount] = useState<number>(10);
  const [newSetDuration, setNewSetDuration] = useState<number>(15);

  // Form thêm 1 câu hỏi chi tiết (nhập tay)
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [qTopic, setQTopic] = useState('');
  const [qType, setQType] = useState<'MULTIPLE_CHOICE' | 'ESSAY'>('MULTIPLE_CHOICE');
  const [qDiff, setQDiff] = useState('Vận dụng');
  const [qStatement, setQStatement] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qHints, setQHints] = useState('');
  const [qMethod, setQMethod] = useState('');
  const [qSolution, setQSolution] = useState('');
  const [qAnswer, setQAnswer] = useState('');
  const [qMistake, setQMistake] = useState('');

  // Form nhập nhiều câu (đọc file .csv/.json/.txt hoặc dán danh sách)
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [parsedPreviewCount, setParsedPreviewCount] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Chế độ chỉnh sửa trực tiếp ở bảng bên phải
  const [isEditingSelected, setIsEditingSelected] = useState(false);
  const [editTopic, setEditTopic] = useState('');
  const [editDiff, setEditDiff] = useState('Vận dụng');
  const [editType, setEditType] = useState<'MULTIPLE_CHOICE' | 'ESSAY'>('MULTIPLE_CHOICE');
  const [editStatement, setEditStatement] = useState('');
  const [editOptA, setEditOptA] = useState('');
  const [editOptB, setEditOptB] = useState('');
  const [editOptC, setEditOptC] = useState('');
  const [editOptD, setEditOptD] = useState('');
  const [editHints, setEditHints] = useState('');
  const [editMethod, setEditMethod] = useState('');
  const [editSolution, setEditSolution] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [editMistake, setEditMistake] = useState('');

  const loadFromBackend = useCallback(
    async (keepSelectedSetId?: string) => {
      setLoading(true);
      try {
        const res = await fetch('/api/v1/ai/exam-sets');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const loadedSets: ExamSet[] = Array.isArray(data.exam_sets) ? data.exam_sets : [];
        const loadedQuestions: ExamQuestionItem[] = Array.isArray(data.questions) ? data.questions : [];
        setExamSets(loadedSets);
        setQuestions(loadedQuestions);
        setDbConnected(Boolean(data.db_connected));

        setSelectedSetId((prev) => {
          const target = keepSelectedSetId || prev;
          if (target && loadedSets.some((s) => s.id === target)) return target;
          return loadedSets[0]?.id || '';
        });
      } catch (err) {
        onNotify(
          'Không tải được Kho Đề từ Backend',
          `Vui lòng kiểm tra Java Spring Boot (port 18080) & Laragon MySQL. (${String(err)})`
        );
      } finally {
        setLoading(false);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    loadFromBackend();
  }, [loadFromBackend]);

  const visibleExamSets = examSets
    .filter((s) => {
      if (subjectFilter !== 'ALL' && s.subject !== subjectFilter) return false;
      if (sizeFilter !== 'ALL' && s.sizeCategory !== sizeFilter) return false;
      if (setSearch.trim()) {
        const kw = setSearch.trim().toLowerCase();
        if (!s.title.toLowerCase().includes(kw) && !s.id.toLowerCase().includes(kw) && !s.subject.toLowerCase().includes(kw)) {
          return false;
        }
      }
      const qCount = questions.filter((q) => q.examSetId === s.id).length;
      if (questionStatusFilter === 'HAS_QUESTIONS' && qCount === 0) return false;
      if (questionStatusFilter === 'EMPTY' && qCount > 0) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'MOST_QUESTIONS') {
        const ca = questions.filter((q) => q.examSetId === a.id).length;
        const cb = questions.filter((q) => q.examSetId === b.id).length;
        return cb - ca;
      }
      if (sortBy === 'TITLE_ASC') {
        return a.title.localeCompare(b.title, 'vi');
      }
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

  const totalSetPages = Math.max(1, Math.ceil(visibleExamSets.length / setPageSize));
  const safeSetPage = Math.min(setPage, totalSetPages);
  const paginatedExamSets = visibleExamSets.slice(
    (safeSetPage - 1) * setPageSize,
    safeSetPage * setPageSize
  );
  const activeSet = visibleExamSets.find((s) => s.id === selectedSetId) || paginatedExamSets[0] || visibleExamSets[0] || null;
  const currentSetQuestions = activeSet
    ? questions
        .filter((q) => q.examSetId === activeSet.id)
        .sort((a, b) => (a.questionNumber || 0) - (b.questionNumber || 0))
    : [];
  const filteredQuestions =
    masteryFilter === 'ALL'
      ? currentSetQuestions
      : currentSetQuestions.filter((q) => q.masteryLevel === masteryFilter);
  const selectedQ =
    filteredQuestions.find((q) => q.id === selectedQuestionId) ||
    filteredQuestions[0] ||
    currentSetQuestions[0] ||
    null;

  // Khi chuyển câu hỏi đang chọn -> đồng bộ form sửa
  useEffect(() => {
    setIsEditingSelected(false);
    if (!selectedQ) return;
    setEditTopic(selectedQ.topic || '');
    setEditDiff(selectedQ.difficulty || 'Vận dụng');
    setEditType(selectedQ.questionType || 'ESSAY');
    setEditStatement(selectedQ.problemStatement || '');
    const opts = selectedQ.options || [];
    setEditOptA((opts[0] || '').replace(/^A\.\s*/i, ''));
    setEditOptB((opts[1] || '').replace(/^B\.\s*/i, ''));
    setEditOptC((opts[2] || '').replace(/^C\.\s*/i, ''));
    setEditOptD((opts[3] || '').replace(/^D\.\s*/i, ''));
    setEditHints(selectedQ.solvingHints || '');
    setEditMethod(selectedQ.solvingMethod || '');
    setEditSolution(selectedQ.detailedSolution || '');
    setEditAnswer(selectedQ.finalAnswer || '');
    setEditMistake(selectedQ.commonMistake || '');
  }, [selectedQ?.id]);

  // Tính số câu preview mỗi khi bulkText thay đổi
  useEffect(() => {
    if (!bulkText.trim() || !activeSet) {
      setParsedPreviewCount(0);
      return;
    }
    try {
      const items = parseBulkContent(bulkText, activeSet.subject, uploadedFileName);
      setParsedPreviewCount(items.length);
    } catch {
      setParsedPreviewCount(0);
    }
  }, [bulkText, activeSet, uploadedFileName]);

  const avgU = currentSetQuestions.length
    ? Math.round(currentSetQuestions.reduce((s, q) => s + q.understandingScore, 0) / currentSetQuestions.length)
    : 0;
  const avgM = currentSetQuestions.length
    ? Math.round(currentSetQuestions.reduce((s, q) => s + q.methodScore, 0) / currentSetQuestions.length)
    : 0;
  const avgA = currentSetQuestions.length
    ? Math.round(currentSetQuestions.reduce((s, q) => s + q.answerAccuracyScore, 0) / currentSetQuestions.length)
    : 0;

  const handleCreateExamSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSetTitle.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/ai/exam-sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newSetTitle.trim(),
          subject: newSetSubject,
          size_category: newSetSize,
          target_question_count: newSetTargetCount,
          duration_minutes: newSetDuration,
          created_by: session.username,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created: ExamSet = await res.json();
      setExamSets((prev) => [created, ...prev]);
      setSelectedSetId(created.id);
      setShowNewSetForm(false);
      setNewSetTitle('');
      onNotify(
        `Đã lưu Bộ Đề "${created.title}" vào MySQL`,
        `Mã bộ đề: ${created.id} · Quy mô ${created.targetQuestionCount} câu (${created.durationMinutes} phút).`
      );
    } catch (err) {
      onNotify('Lỗi tạo Bộ Đề mới', String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddSingleQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSet || !qStatement.trim() || !qAnswer.trim()) return;
    setSubmitting(true);
    const opts =
      qType === 'MULTIPLE_CHOICE'
        ? [
            `A. ${qOptA.trim() || 'Phương án A'}`,
            `B. ${qOptB.trim() || 'Phương án B'}`,
            `C. ${qOptC.trim() || 'Phương án C'}`,
            `D. ${qOptD.trim() || 'Phương án D'}`,
          ]
        : [];
    try {
      const res = await fetch('/api/v1/ai/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam_set_id: activeSet.id,
          subject: activeSet.subject,
          topic: qTopic.trim() || activeSet.subject,
          difficulty: qDiff,
          question_type: qType,
          options: opts,
          problem_statement: qStatement.trim(),
          solving_hints: qHints.trim() || 'Đọc kỹ giả thiết và áp dụng công thức nền tảng.',
          solving_method: qMethod.trim() || 'Phân tích đề → Biến đổi → Kết luận.',
          detailed_solution: qSolution.trim() || `Đáp án chuẩn: ${qAnswer.trim()}`,
          final_answer: qAnswer.trim(),
          common_mistake: qMistake.trim() || 'Cần kiểm tra kỹ dấu và điều kiện bài toán.',
          actor: session.username,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const saved: ExamQuestionItem = await res.json();
      setQuestions((prev) => [...prev, saved]);
      setSelectedQuestionId(saved.id);
      setShowAddQuestion(false);
      setQTopic('');
      setQStatement('');
      setQOptA('');
      setQOptB('');
      setQOptC('');
      setQOptD('');
      setQHints('');
      setQMethod('');
      setQSolution('');
      setQAnswer('');
      setQMistake('');
      onNotify(
        `Đã thêm Câu ${saved.questionNumber} (${saved.id}) vào MySQL`,
        `Lưu thành công vào bảng ai_exam_knowledge_items của bộ đề "${activeSet.title}".`
      );
    } catch (err) {
      onNotify('Lỗi lưu câu hỏi vào Backend', String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setBulkText(text);
      try {
        const parsed = parseBulkContent(text, activeSet?.subject || 'Toán 12', file.name);
        onNotify(
          `Đã đọc file "${file.name}"`,
          `Nhận diện được ${parsed.length} câu hỏi. Bạn có thể kiểm tra lại nội dung rồi bấm "Lưu tất cả vào Ngân hàng Đề (MySQL)".`
        );
      } catch (err) {
        onNotify(`Không phân tích được file "${file.name}"`, String(err));
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleDownloadSampleFile = (format: 'csv' | 'json') => {
    const content =
      format === 'csv'
        ? [
            'problem_statement,final_answer,topic,solving_hints,detailed_solution,options,difficulty',
            '"Tính đạo hàm của hàm số y = x^3 + 2x",A,"Đạo hàm","Áp dụng công thức (x^n)\' = n*x^(n-1)","Ta có y\' = 3x^2 + 2. Chọn A.","A. 3x^2 + 2; B. 3x^2; C. x^2 + 2; D. 3x + 2","Nhận biết"',
            '"Giải phương trình 2^x = 8",3,"Hàm số mũ","Đưa số 8 về lũy thừa cơ số 2","2^x = 2^3 => x = 3","","Thông hiểu"',
          ].join('\n')
        : JSON.stringify(
            [
              {
                topic: 'Đạo hàm',
                difficulty: 'Nhận biết',
                question_type: 'MULTIPLE_CHOICE',
                problem_statement: 'Tính đạo hàm của hàm số y = x^3 + 2x.',
                options: ['A. 3x^2 + 2', 'B. 3x^2', 'C. x^2 + 2', 'D. 3x + 2'],
                solving_hints: "Áp dụng công thức (x^n)' = n·x^(n-1).",
                solving_method: 'Lấy đạo hàm từng hạng tử đa thức.',
                detailed_solution: "y' = 3x^2 + 2. Chọn đáp án A.",
                final_answer: 'A',
              },
              {
                topic: 'Hàm số mũ',
                difficulty: 'Thông hiểu',
                question_type: 'ESSAY',
                problem_statement: 'Giải phương trình 2^x = 8.',
                options: [],
                solving_hints: 'Đưa vế phải 8 về lũy thừa cơ số 2.',
                solving_method: '2^x = 2^3 => x = 3.',
                detailed_solution: 'Ta có 8 = 2^3 nên 2^x = 2^3 <=> x = 3.',
                final_answer: '3',
              },
            ],
            null,
            2
          );
    const blob = new Blob(['\uFEFF' + content], {
      type: format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = format === 'csv' ? 'mau-ngan-hang-de.csv' : 'mau-ngan-hang-de.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkManualImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSet || !bulkText.trim()) return;
    setSubmitting(true);
    try {
      const parsedItems = parseBulkContent(bulkText, activeSet.subject, uploadedFileName);
      if (parsedItems.length === 0) {
        onNotify('Chưa có câu hỏi hợp lệ', 'Vui lòng chọn file (.csv/.json/.txt) hoặc dán ít nhất 1 dòng hợp lệ.');
        return;
      }

      const res = await fetch('/api/v1/ai/exams/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam_set_id: activeSet.id,
          subject: activeSet.subject,
          actor: session.username,
          items: parsedItems,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const created: ExamQuestionItem[] = Array.isArray(data.items) ? data.items : [];
      setQuestions((prev) => [...prev, ...created]);
      if (created[0]) setSelectedQuestionId(created[0].id);
      setShowBulkModal(false);
      setBulkText('');
      setUploadedFileName('');
      onNotify(
        `Đã nhập +${created.length} câu vào MySQL`,
        `Tất cả câu hỏi đã lưu vào bộ đề "${activeSet.title}" và sẵn sàng cho Gia sư AI & Train QLoRA.`
      );
    } catch (err) {
      onNotify('Lỗi nhập nhiều câu hỏi', `Kiểm tra lại định dạng file/văn bản: ${String(err)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const persistEditedQuestion = async (q: ExamQuestionItem): Promise<ExamQuestionItem | null> => {
    const opts =
      editType === 'MULTIPLE_CHOICE'
        ? [
            `A. ${editOptA.trim() || 'Phương án A'}`,
            `B. ${editOptB.trim() || 'Phương án B'}`,
            `C. ${editOptC.trim() || 'Phương án C'}`,
            `D. ${editOptD.trim() || 'Phương án D'}`,
          ]
        : [];
    const res = await fetch(`/api/v1/ai/exams/${encodeURIComponent(q.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: editTopic.trim() || q.topic,
        difficulty: editDiff,
        question_type: editType,
        options: opts,
        problem_statement: editStatement.trim() || q.problemStatement,
        solving_hints: editHints.trim(),
        solving_method: editMethod.trim(),
        detailed_solution: editSolution.trim(),
        final_answer: editAnswer.trim() || q.finalAnswer,
        common_mistake: editMistake.trim(),
        actor: session.username,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const updated: ExamQuestionItem = await res.json();
    setQuestions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    return updated;
  };

  // Nút "Cho Qwen3-8B học lại & Đánh giá %" ở dưới cùng: nếu đang sửa thì tự động đồng bộ nội dung sửa trước rồi cho AI học lại!
  const handleRetrainAndEvaluate = async (q: ExamQuestionItem) => {
    setSubmitting(true);
    try {
      if (isEditingSelected) {
        await persistEditedQuestion(q);
      }
      const res = await fetch(`/api/v1/ai/exams/${encodeURIComponent(q.id)}/evaluate`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const evaluated: ExamQuestionItem = await res.json();
      setQuestions((prev) => prev.map((item) => (item.id === evaluated.id ? evaluated : item)));
      onNotify(
        `Qwen3-8B đã học lại Câu ${evaluated.questionNumber} (${evaluated.overallMastery}%)`,
        `Hiểu đề ${evaluated.understandingScore}% · Cách giải ${evaluated.methodScore}% · Đáp án ${evaluated.answerAccuracyScore}%. ${
          evaluated.overallMastery >= AI_MASTERY_THRESHOLD
            ? 'Đã đạt ngưỡng chuẩn — bạn có thể bấm Lưu & Xác nhận!'
            : 'Vẫn dưới 80%, bạn có thể bấm Cho Qwen3-8B học lại thêm 1 lượt.'
        }`
      );
    } catch (err) {
      onNotify('Lỗi khi cho Qwen3-8B học lại', String(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Nút "Lưu & Xác nhận vào Kho Đề (MySQL)" ở dưới cùng
  const handleSaveSelectedQuestion = async (q: ExamQuestionItem) => {
    setSubmitting(true);
    try {
      let latest = q;
      if (isEditingSelected) {
        const saved = await persistEditedQuestion(q);
        if (saved) latest = saved;
        setIsEditingSelected(false);
      }
      onNotify(
        `Đã lưu Câu ${latest.questionNumber} (${latest.id}) vào MySQL`,
        `Mức hiểu Qwen3-8B hiện tại: ${latest.overallMastery}% (Hiểu đề ${latest.understandingScore}%, Cách giải ${latest.methodScore}%, Đáp án ${latest.answerAccuracyScore}%). Đã đồng bộ sang Gia sư AI!`
      );
    } catch (err) {
      onNotify('Lỗi lưu câu hỏi vào MySQL', String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuestion = async (q: ExamQuestionItem) => {
    try {
      const res = await fetch(`/api/v1/ai/exams/${encodeURIComponent(q.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setQuestions((prev) => prev.filter((item) => item.id !== q.id));
      setIsEditingSelected(false);
      onNotify(`Đã xóa câu hỏi ${q.id} khỏi MySQL`, `Câu ${q.questionNumber} đã được gỡ khỏi bộ đề.`);
    } catch (err) {
      onNotify('Lỗi xóa câu hỏi', String(err));
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
              <span className="font-semibold text-[#2563EB]">Ban Giám hiệu</span>
              <span>/</span>
              <span>SCR-ADM-08</span>
              <span>·</span>
              <span>UC-23, UC-ADM-17</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  dbConnected
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                <Database className="h-3 w-3" />
                {dbConnected ? 'MySQL Live: authshield_lms_ai' : 'Đang kết nối Backend...'}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              Kho Đề Thi Chung (Nhập tay · Đọc File · Sửa trực tiếp) — Qwen3-8B
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadFromBackend(selectedSetId)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Tải lại từ DB
            </button>
            <button
              type="button"
              onClick={() => {
                if (subjectFilter !== 'ALL') setNewSetSubject(subjectFilter);
                setShowNewSetForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              {subjectFilter === 'ALL' ? 'Tạo Bộ Đề mới' : `Tạo Bộ Đề môn ${subjectFilter}`}
            </button>
          </div>
        </div>
      </div>

      {/* Section 1: Danh mục Bộ Đề từ MySQL */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Layers className="h-4 w-4 text-[#2563EB]" />
              Danh mục Bộ Đề Chung của Nhà trường ({examSets.length} bộ đề · {questions.length} câu hỏi trong MySQL)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Mọi bộ đề &amp; câu hỏi được lưu trực tiếp vào <code className="font-mono text-[11px]">ai_exam_sets</code> và{' '}
              <code className="font-mono text-[11px]">ai_exam_knowledge_items</code>, đồng bộ ngay sang Gia sư AI (<code className="font-mono text-[11px]">SCR-STU-07</code>).
            </p>
          </div>
        </div>

        {/* Thanh lọc & quản lý theo từng Môn học */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setSubjectFilter('ALL')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              subjectFilter === 'ALL'
                ? 'bg-[#2563EB] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Tất cả môn ({examSets.length})
          </button>
          {SUBJECT_LIST.map((subj) => {
            const cnt = examSets.filter((s) => s.subject === subj).length;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => {
                  setSubjectFilter(subj);
                  setNewSetSubject(subj);
                  setSetPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  subjectFilter === subj
                    ? 'bg-[#2563EB] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {subj} ({cnt})
              </button>
            );
          })}
        </div>

        {/* Bộ lọc nâng cao cho Danh mục Bộ Đề */}
        <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={setSearch}
              onChange={(e) => {
                setSetSearch(e.target.value);
                setSetPage(1);
              }}
              placeholder="Tìm tên bộ đề, mã SET-..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={sizeFilter}
              onChange={(e) => {
                setSizeFilter(e.target.value as 'ALL' | 'SMALL_10' | 'LARGE_40');
                setSetPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
            >
              <option value="ALL">Mọi quy mô đề</option>
              <option value="SMALL_10">Đề nhỏ (10–15 câu)</option>
              <option value="LARGE_40">Đề lớn (40–50 câu)</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={questionStatusFilter}
              onChange={(e) => {
                setQuestionStatusFilter(e.target.value as 'ALL' | 'HAS_QUESTIONS' | 'EMPTY');
                setSetPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
            >
              <option value="ALL">Mọi tình trạng</option>
              <option value="HAS_QUESTIONS">Đã có câu hỏi</option>
              <option value="EMPTY">Chưa có câu hỏi</option>
            </select>
          </div>
          <div className="md:col-span-3 flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as 'NEWEST' | 'MOST_QUESTIONS' | 'TITLE_ASC');
                setSetPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
            >
              <option value="NEWEST">Sắp xếp: Mới nhất</option>
              <option value="MOST_QUESTIONS">Nhiều câu hỏi nhất</option>
              <option value="TITLE_ASC">Tên A → Z</option>
            </select>
            {(setSearch || sizeFilter !== 'ALL' || questionStatusFilter !== 'ALL' || subjectFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSetSearch('');
                  setSizeFilter('ALL');
                  setQuestionStatusFilter('ALL');
                  setSubjectFilter('ALL');
                  setSortBy('NEWEST');
                  setSetPage(1);
                }}
                className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
              >
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        {/* Form tạo Bộ Đề mới */}
        {showNewSetForm && (
          <form onSubmit={handleCreateExamSet} className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4 md:grid-cols-12">
            <div className="md:col-span-5">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tên Bộ Đề mới *</label>
              <input
                type="text"
                required
                value={newSetTitle}
                onChange={(e) => setNewSetTitle(e.target.value)}
                placeholder="VD: Đề Thi Thử Tốt Nghiệp Toán 12 — Lần 2 (50 câu)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Môn học</label>
              <select
                value={newSetSubject}
                onChange={(e) => setNewSetSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                {SUBJECT_LIST.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Quy mô đề</label>
              <select
                value={newSetSize}
                onChange={(e) => {
                  const val = e.target.value as 'SMALL_10' | 'LARGE_40';
                  setNewSetSize(val);
                  setNewSetTargetCount(val === 'SMALL_10' ? 10 : 40);
                  setNewSetDuration(val === 'SMALL_10' ? 15 : 90);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                <option value="SMALL_10">Đề nhỏ (10–15 câu)</option>
                <option value="LARGE_40">Đề lớn (40–50 câu)</option>
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Số câu</label>
              <input
                type="number"
                min={1}
                max={100}
                value={newSetTargetCount}
                onChange={(e) => setNewSetTargetCount(Number(e.target.value) || 10)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-mono text-slate-900"
              />
            </div>
            <div className="flex items-end gap-2 md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {submitting ? 'Đang lưu...' : 'Lưu vào MySQL'}
              </button>
            </div>
          </form>
        )}

        {/* Cards Bộ Đề theo Môn đang lọc */}
        {visibleExamSets.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
            <p className="text-xs font-semibold text-slate-800">
              Chưa có Bộ Đề nào cho môn <strong>{subjectFilter}</strong> trong MySQL.
            </p>
            <button
              type="button"
              onClick={() => {
                setNewSetSubject(subjectFilter);
                setShowNewSetForm(true);
              }}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Tạo Bộ Đề đầu tiên cho môn {subjectFilter}
            </button>
          </div>
        ) : (
        <>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {paginatedExamSets.map((set) => {
            const qCount = questions.filter((q) => q.examSetId === set.id).length;
            const isSelected = activeSet && set.id === activeSet.id;
            return (
              <button
                key={set.id}
                type="button"
                onClick={() => {
                  setSelectedSetId(set.id);
                  setMasteryFilter('ALL');
                }}
                className={`rounded-xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#2563EB] bg-blue-50/40 ring-1 ring-[#2563EB]'
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#2563EB]">{set.subject}</span>
                  <StatusPill tone={set.sizeCategory === 'LARGE_40' ? 'primary' : 'warning'}>
                    {set.sizeCategory === 'LARGE_40' ? `Đề lớn (${set.targetQuestionCount} câu)` : `Đề nhỏ (${set.targetQuestionCount} câu)`}
                  </StatusPill>
                </div>
                <p className="mt-1.5 text-xs font-bold text-slate-900">{set.title}</p>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-mono font-semibold text-slate-700">
                    {qCount}/{set.targetQuestionCount} câu đã lưu DB
                  </span>
                  <span>{set.durationMinutes} phút</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Thanh Phân trang Danh mục Bộ Đề */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <span>
            Hiển thị <strong>{paginatedExamSets.length}</strong> / <strong>{visibleExamSets.length}</strong> bộ đề (Trang {safeSetPage}/{totalSetPages})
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
              <option value={12}>12 bộ/trang</option>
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
        )}
      </div>

      {/* Section 2: Chi tiết Bộ Đề đang chọn + Nút Nhập File / Nhập tay */}
      {activeSet && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
                <span className="font-semibold text-[#2563EB]">{activeSet.id}</span>
                <span>·</span>
                <span>{activeSet.subject}</span>
                <span>·</span>
                <span>
                  {currentSetQuestions.length}/{activeSet.targetQuestionCount} câu hỏi trong MySQL
                </span>
              </div>
              <h3 className="mt-1 text-base font-bold text-slate-900">{activeSet.title}</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowBulkModal((v) => !v);
                  setShowAddQuestion(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB]/30 bg-blue-50/60 px-3 py-2 text-xs font-semibold text-[#2563EB] hover:bg-blue-100/70"
              >
                <Upload className="h-3.5 w-3.5" />
                Nhập từ File (.csv / .json / .txt) hoặc Dán danh sách
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddQuestion((v) => !v);
                  setShowBulkModal(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#EA580C]"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm 1 câu (Nhập tay)
              </button>
            </div>
          </div>

          {/* Tổng quan mức độ hiểu Qwen3-8B của Bộ đề */}
          <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 md:grid-cols-3">
            <ScoreBar label="AI hiểu đề bài (Trung bình của bộ đề)" score={avgU} />
            <ScoreBar label="AI nắm cách giải & gợi ý" score={avgM} />
            <ScoreBar label="Độ chính xác Đáp án chuẩn" score={avgA} />
          </div>

          {/* Form nhập tay 1 câu hỏi chi tiết */}
          {showAddQuestion && (
            <form onSubmit={handleAddSingleQuestion} className="mt-4 space-y-3 rounded-xl border border-orange-200 bg-orange-50/40 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Nhập tay Câu hỏi mới (Câu #{currentSetQuestions.length + 1}) vào Bộ Đề &ldquo;{activeSet.title}&rdquo; → Lưu trực tiếp MySQL
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddQuestion(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Đóng
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Chuyên đề / Dạng bài</label>
                  <input
                    type="text"
                    value={qTopic}
                    onChange={(e) => setQTopic(e.target.value)}
                    placeholder="VD: Tích phân từng phần"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Dạng câu hỏi</label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as 'MULTIPLE_CHOICE' | 'ESSAY')}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <option value="MULTIPLE_CHOICE">Trắc nghiệm (A / B / C / D)</option>
                    <option value="ESSAY">Tự luận (Giải viết)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Mức độ</label>
                  <select
                    value={qDiff}
                    onChange={(e) => setQDiff(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <option value="Nhận biết">Nhận biết</option>
                    <option value="Thông hiểu">Thông hiểu</option>
                    <option value="Vận dụng">Vận dụng</option>
                    <option value="Vận dụng cao">Vận dụng cao</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Đề bài chi tiết *</label>
                <textarea
                  rows={2}
                  required
                  value={qStatement}
                  onChange={(e) => setQStatement(e.target.value)}
                  placeholder="Nhập nội dung đề bài..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>
              {qType === 'MULTIPLE_CHOICE' && (
                <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                  <input value={qOptA} onChange={(e) => setQOptA(e.target.value)} placeholder="Phương án A..." className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs" />
                  <input value={qOptB} onChange={(e) => setQOptB(e.target.value)} placeholder="Phương án B..." className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs" />
                  <input value={qOptC} onChange={(e) => setQOptC(e.target.value)} placeholder="Phương án C..." className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs" />
                  <input value={qOptD} onChange={(e) => setQOptD(e.target.value)} placeholder="Phương án D..." className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs" />
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Gợi ý cách giải (cho Gia sư AI)</label>
                  <textarea rows={2} value={qHints} onChange={(e) => setQHints(e.target.value)} placeholder="Gợi ý 1..., Gợi ý 2..." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Phương pháp / Cách giải từng bước</label>
                  <textarea rows={2} value={qMethod} onChange={(e) => setQMethod(e.target.value)} placeholder="Bước 1 → Bước 2 → Bước 3..." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Lời giải chi tiết</label>
                  <textarea rows={2} value={qSolution} onChange={(e) => setQSolution(e.target.value)} placeholder="Lời giải hoàn chỉnh..." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
                </div>
                <div className="space-y-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">Đáp án chuẩn (Ground Truth) *</label>
                    <input
                      type="text"
                      required
                      value={qAnswer}
                      onChange={(e) => setQAnswer(e.target.value)}
                      placeholder={qType === 'MULTIPLE_CHOICE' ? 'VD: A' : 'VD: 2/3 hoặc 1'}
                      className="w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 font-mono text-xs font-bold text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">Lỗi sai học sinh hay gặp</label>
                    <input
                      type="text"
                      value={qMistake}
                      onChange={(e) => setQMistake(e.target.value)}
                      placeholder="VD: Quên đổi dấu cận dưới..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddQuestion(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  <Database className="h-3.5 w-3.5" />
                  {submitting ? 'Đang lưu MySQL...' : 'Lưu Câu hỏi vào Ngân hàng Đề (MySQL)'}
                </button>
              </div>
            </form>
          )}

          {/* Form nhập nhiều câu: Đọc từ File (.csv / .json / .txt) hoặc dán danh sách */}
          {showBulkModal && (
            <form onSubmit={handleBulkManualImport} className="mt-4 space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <FilePlus2 className="h-4 w-4 text-[#2563EB]" />
                  Nhập danh sách câu hỏi từ File (.csv, .json, .txt) hoặc dán trực tiếp → Lưu thẳng vào MySQL
                </span>
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Đóng
                </button>
              </div>

              {/* Khu vực chọn file đọc đề có sẵn */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[#2563EB]/50 bg-white p-3.5">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.json,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Chọn File đề có sẵn (.csv / .json / .txt)
                  </button>
                  <div className="text-xs text-slate-600">
                    {uploadedFileName ? (
                      <span>
                        Đã nạp file: <strong className="font-mono text-slate-900">{uploadedFileName}</strong> ·{' '}
                        <strong className="text-emerald-700">{parsedPreviewCount} câu hỏi hợp lệ</strong>
                      </span>
                    ) : (
                      <span>Hỗ trợ đọc tự động file CSV (Excel xuất UTF-8), JSON hoặc TXT có sẵn trên máy.</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadSampleFile('csv')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="h-3 w-3" />
                    Tải file mẫu .CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSampleFile('json')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="h-3 w-3" />
                    Tải file mẫu .JSON
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-600">
                Hoặc dán trực tiếp mỗi dòng theo mẫu: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px]">Đề bài | Đáp án | Chuyên đề | Gợi ý | Lời giải | A. ...; B. ...; C. ...; D. ...</code>
              </p>
              <textarea
                rows={6}
                required
                value={bulkText}
                onChange={(e) => {
                  setBulkText(e.target.value);
                  if (!e.target.value.trim()) setUploadedFileName('');
                }}
                placeholder={
                  'Chọn file ở nút trên để tự động điền vào đây, hoặc dán danh sách câu hỏi...\nVí dụ TXT:\nTính đạo hàm của y = x^3 + 2x | A | Đạo hàm | Dùng (x^n)\' = n·x^(n-1) | y\' = 3x^2 + 2 | A. 3x^2 + 2; B. 3x^2; C. x^2 + 2; D. 3x + 2'
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  Số câu sẵn sàng nhập vào MySQL:{' '}
                  <span className="font-mono text-[#2563EB]">{parsedPreviewCount} câu</span>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkModal(false)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || parsedPreviewCount === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    <Database className="h-3.5 w-3.5" />
                    {submitting ? 'Đang lưu...' : `Lưu ${parsedPreviewCount} câu vào Ngân hàng Đề (MySQL)`}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Bộ lọc mức độ hiểu */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: `Tất cả (${currentSetQuestions.length})` },
                  {
                    id: 'THANH_THAO',
                    label: `Thành thạo ≥90% (${currentSetQuestions.filter((q) => q.masteryLevel === 'THANH_THAO').length})`,
                  },
                  {
                    id: 'KHA',
                    label: `Khá 75–89% (${currentSetQuestions.filter((q) => q.masteryLevel === 'KHA').length})`,
                  },
                  {
                    id: 'CAN_TRAIN_THEM',
                    label: `Cần train thêm <75% (${currentSetQuestions.filter((q) => q.masteryLevel === 'CAN_TRAIN_THEM').length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMasteryFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    masteryFilter === tab.id
                      ? 'bg-[#2563EB] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="text-[11px] text-slate-500">
              Màu ô số câu: <span className="font-semibold text-emerald-600">Xanh ≥90%</span> ·{' '}
              <span className="font-semibold text-[#2563EB]">Dương 75–89%</span> ·{' '}
              <span className="font-semibold text-amber-600">Vàng &lt;75%</span>
            </div>
          </div>

          {/* 2-column Workspace: Left = Question Grid, Right = Full Question Inspector + Inline Edit + Bottom Save/Retrain Bar */}
          {currentSetQuestions.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Bộ đề &ldquo;{activeSet.title}&rdquo; chưa có câu hỏi nào trong MySQL.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Hãy bấm nút <span className="font-semibold text-[#2563EB]">Nhập từ File (.csv / .json / .txt)</span> hoặc{' '}
                <span className="font-semibold text-[#F97316]">+ Thêm 1 câu (Nhập tay)</span> ở góc trên!
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Left: Question Navigator Grid */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 lg:col-span-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Brain className="h-3.5 w-3.5 text-[#2563EB]" />
                    Bảng câu hỏi ({filteredQuestions.length} câu) — Bấm số câu để xem &amp; sửa
                  </span>
                </div>
                <div className="grid max-h-[520px] grid-cols-5 gap-2 overflow-y-auto pr-1">
                  {filteredQuestions.map((q) => {
                    const active = selectedQ && q.id === selectedQ.id;
                    const toneCls =
                      q.masteryLevel === 'THANH_THAO'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : q.masteryLevel === 'KHA'
                        ? 'border-blue-200 bg-blue-50 text-[#2563EB]'
                        : 'border-amber-200 bg-amber-50 text-amber-800';
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setSelectedQuestionId(q.id)}
                        className={`flex flex-col items-center justify-center rounded-lg border py-2 text-center transition-all ${toneCls} ${
                          active ? 'ring-2 ring-[#2563EB] ring-offset-1 font-bold' : 'hover:brightness-95'
                        }`}
                      >
                        <span className="font-mono text-xs font-bold">C{q.questionNumber}</span>
                        <span className="font-mono text-[10px] opacity-80">{q.overallMastery}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Detailed Question Inspector + Inline Editing + Bottom Retrain & Save Bar */}
              {selectedQ && (
                <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 lg:col-span-7">
                  {/* Top Bar: Meta + Sửa + Xóa */}
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500">
                        <span className="font-bold text-[#2563EB]">Câu {selectedQ.questionNumber}</span>
                        <span>·</span>
                        <span>{selectedQ.id}</span>
                        <span>·</span>
                        <span>{isEditingSelected ? editDiff : selectedQ.difficulty}</span>
                        <span>·</span>
                        <span>{(isEditingSelected ? editType : selectedQ.questionType) === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : 'Tự luận'}</span>
                      </div>
                      <h4 className="mt-0.5 text-sm font-bold text-slate-900">
                        {isEditingSelected ? `Đang chỉnh sửa: ${editTopic || selectedQ.topic}` : selectedQ.topic}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingSelected((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isEditingSelected
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : 'border-[#2563EB]/30 bg-white text-[#2563EB] hover:bg-blue-50'
                        }`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        {isEditingSelected ? 'Đang sửa (Bấm để xem)' : 'Sửa câu hỏi'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(selectedQ)}
                        title="Xóa câu hỏi khỏi MySQL"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </div>
                  </div>

                  {/* Body: View Mode vs Edit Mode */}
                  {isEditingSelected ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Chuyên đề</label>
                          <input
                            type="text"
                            value={editTopic}
                            onChange={(e) => setEditTopic(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Mức độ</label>
                          <select
                            value={editDiff}
                            onChange={(e) => setEditDiff(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          >
                            <option value="Nhận biết">Nhận biết</option>
                            <option value="Thông hiểu">Thông hiểu</option>
                            <option value="Vận dụng">Vận dụng</option>
                            <option value="Vận dụng cao">Vận dụng cao</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Dạng câu hỏi</label>
                          <select
                            value={editType}
                            onChange={(e) => setEditType(e.target.value as 'MULTIPLE_CHOICE' | 'ESSAY')}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          >
                            <option value="MULTIPLE_CHOICE">Trắc nghiệm (A/B/C/D)</option>
                            <option value="ESSAY">Tự luận</option>
                          </select>
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                        <label className="block text-[11px] font-bold text-slate-700">Đề bài:</label>
                        <textarea
                          rows={2}
                          value={editStatement}
                          onChange={(e) => setEditStatement(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                        />
                        {editType === 'MULTIPLE_CHOICE' && (
                          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input value={editOptA} onChange={(e) => setEditOptA(e.target.value)} placeholder="Phương án A..." className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                            <input value={editOptB} onChange={(e) => setEditOptB(e.target.value)} placeholder="Phương án B..." className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                            <input value={editOptC} onChange={(e) => setEditOptC(e.target.value)} placeholder="Phương án C..." className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                            <input value={editOptD} onChange={(e) => setEditOptD(e.target.value)} placeholder="Phương án D..." className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                          </div>
                        )}
                      </div>

                      <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-3">
                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
                          <Lightbulb className="h-3.5 w-3.5" />
                          Gợi ý cách giải (cho Gia sư AI):
                        </label>
                        <textarea
                          rows={2}
                          value={editHints}
                          onChange={(e) => setEditHints(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>

                      <div className="rounded-lg border border-blue-200 bg-blue-50/30 p-3">
                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#2563EB]">
                          <BookOpenCheck className="h-3.5 w-3.5" />
                          Phương pháp / Cách giải:
                        </label>
                        <textarea
                          rows={2}
                          value={editMethod}
                          onChange={(e) => setEditMethod(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white p-3">
                        <label className="block text-[11px] font-bold text-slate-700">Lời giải chi tiết:</label>
                        <textarea
                          rows={3}
                          value={editSolution}
                          onChange={(e) => setEditSolution(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
                          <label className="block text-[11px] font-bold text-emerald-800">Đáp án chuẩn (Ground Truth):</label>
                          <input
                            type="text"
                            value={editAnswer}
                            onChange={(e) => setEditAnswer(e.target.value)}
                            className="mt-1 w-full rounded-md border border-emerald-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-emerald-700"
                          />
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
                          <label className="block text-[11px] font-bold text-slate-700">Lỗi sai học sinh hay gặp:</label>
                          <input
                            type="text"
                            value={editMistake}
                            onChange={(e) => setEditMistake(e.target.value)}
                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-lg border border-slate-100 bg-slate-50/80 p-3">
                        <p className="text-[11px] font-bold text-slate-700">Đề bài:</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-900">{selectedQ.problemStatement}</p>
                        {selectedQ.options && selectedQ.options.length > 0 && (
                          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {selectedQ.options.map((opt) => (
                              <div
                                key={opt}
                                className={`rounded-md border px-2.5 py-1.5 text-xs ${
                                  opt.startsWith(`${selectedQ.finalAnswer}.`)
                                    ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-800'
                                    : 'border-slate-200 bg-white text-slate-700'
                                }`}
                              >
                                {opt}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-lg border border-amber-200/80 bg-amber-50/50 p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
                          <Lightbulb className="h-3.5 w-3.5" />
                          Gợi ý cách giải (cho Gia sư AI):
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-800">{selectedQ.solvingHints}</p>
                      </div>

                      <div className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#2563EB]">
                          <BookOpenCheck className="h-3.5 w-3.5" />
                          Phương pháp / Cách giải:
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-800">{selectedQ.solvingMethod}</p>
                      </div>

                      <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                        <p className="text-[11px] font-bold text-slate-700">Lời giải chi tiết:</p>
                        <p className="mt-1 whitespace-pre-line font-mono text-xs leading-relaxed text-slate-800">
                          {selectedQ.detailedSolution}
                        </p>
                      </div>

                      <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2">
                        <span className="text-xs font-bold text-emerald-800">Đáp án chuẩn (Ground Truth):</span>
                        <span className="font-mono text-sm font-bold text-emerald-700">{selectedQ.finalAnswer}</span>
                      </div>
                    </>
                  )}

                  {/* Khối đánh giá mức độ hiểu của Qwen3-8B */}
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        Mức độ hiểu của Qwen3-8B trên Câu {selectedQ.questionNumber} ({selectedQ.id}):
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          selectedQ.overallMastery >= AI_MASTERY_THRESHOLD
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {selectedQ.overallMastery >= AI_MASTERY_THRESHOLD
                          ? `Đạt chuẩn (${selectedQ.overallMastery}% ≥ ${AI_MASTERY_THRESHOLD}%)`
                          : `Chưa đạt (${selectedQ.overallMastery}% < ${AI_MASTERY_THRESHOLD}%) — Cần cho AI học lại`}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      <ScoreBar label="Hiểu đề bài" score={selectedQ.understandingScore} />
                      <ScoreBar label="Nắm cách giải & gợi ý" score={selectedQ.methodScore} />
                      <ScoreBar label="Khớp đáp án chuẩn" score={selectedQ.answerAccuracyScore} />
                    </div>
                    <p className="mt-2.5 text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-800">Nhận xét AI:</span> {selectedQ.aiDiagnosis}
                    </p>
                  </div>

                  {/* Thanh Hành động DƯỚI CÙNG: Cho AI học lại để đạt đủ % -> rồi Lưu & Xác nhận vào MySQL */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="text-[11px] text-slate-600">
                      {selectedQ.overallMastery >= AI_MASTERY_THRESHOLD ? (
                        <span className="font-semibold text-emerald-700">
                          Qwen3-8B đã hiểu đạt {selectedQ.overallMastery}% (≥ {AI_MASTERY_THRESHOLD}%). Bạn có thể bấm Lưu vào Kho Đề.
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-700">
                          Hãy bấm &ldquo;Cho Qwen3-8B học lại&rdquo; để AI đạt ≥ {AI_MASTERY_THRESHOLD}% trước khi chốt Lưu!
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {isEditingSelected && (
                        <button
                          type="button"
                          onClick={() => setIsEditingSelected(false)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          Hủy sửa
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleRetrainAndEvaluate(selectedQ)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#2563EB] hover:bg-blue-50 disabled:opacity-60"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${submitting ? 'animate-spin' : ''}`} />
                        Cho Qwen3-8B học lại &amp; Đánh giá %
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSaveSelectedQuestion(selectedQ)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {isEditingSelected ? 'Lưu chỉnh sửa vào MySQL' : 'Lưu & Xác nhận vào Kho Đề'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
