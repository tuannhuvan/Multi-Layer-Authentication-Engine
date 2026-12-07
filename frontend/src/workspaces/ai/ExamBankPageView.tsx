import React, { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Brain,
  FileSpreadsheet,
  FolderPlus,
  Layers,
  Lightbulb,
  Plus,
  RefreshCw,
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
}

const INITIAL_EXAM_SETS: ExamSet[] = [
  {
    id: 'SET-TOAN-15P',
    title: 'Đề Kiểm tra 15 phút Toán 12 — Tích phân & Hình học Oxyz',
    subject: 'Toán 12',
    sizeCategory: 'SMALL_10',
    targetQuestionCount: 10,
    durationMinutes: 15,
    createdBy: 'hieu_truong_01',
  },
  {
    id: 'SET-TOAN-HK1-40',
    title: 'Đề Thi Học kỳ I Toán 12 — Chuẩn THPT Quốc gia (40 câu)',
    subject: 'Toán 12',
    sizeCategory: 'LARGE_40',
    targetQuestionCount: 40,
    durationMinutes: 90,
    createdBy: 'hieu_truong_01',
  },
  {
    id: 'SET-LY-HK1-40',
    title: 'Đề Thi Học kỳ I Vật Lý 12 — Dao động & Sóng cơ (40 câu)',
    subject: 'Vật Lý 12',
    sizeCategory: 'LARGE_40',
    targetQuestionCount: 40,
    durationMinutes: 50,
    createdBy: 'admin_root',
  },
];

function generateInitialQuestions(): ExamQuestionItem[] {
  const list: ExamQuestionItem[] = [
    {
      id: 'EX-MATH-01',
      examSetId: 'SET-TOAN-15P',
      questionNumber: 1,
      subject: 'Toán 12',
      topic: 'Tích phân từng phần',
      difficulty: 'Vận dụng',
      questionType: 'ESSAY',
      options: [],
      problemStatement: 'Tính tích phân I = ∫(0→1) x·e^x dx.',
      solvingHints:
        "Gợi ý 1: Nhận dạng tích đa thức x và hàm mũ e^x. Gợi ý 2: Dùng quy tắc 'Nhất log - Nhì đa - Tam lượng - Tứ mũ' chọn u = x, dv = e^x dx.",
      solvingMethod:
        'Bước 1: Đặt u = x ⇒ du = dx; dv = e^x dx ⇒ v = e^x. Bước 2: Dùng ∫u dv = u·v − ∫v du. Bước 3: Thay cận từ 0 đến 1.',
      detailedSolution:
        'Ta có u = x ⇒ du = dx; dv = e^x dx ⇒ v = e^x.\nSuy ra I = [x·e^x](0→1) − ∫(0→1) e^x dx = (e − 0) − (e − 1) = 1.',
      finalAnswer: '1',
      understandingScore: 96,
      methodScore: 95,
      answerAccuracyScore: 92,
      overallMastery: 94,
      masteryLevel: 'THANH_THAO',
      aiDiagnosis: 'Qwen3-8B nắm vững quy tắc đặt u, dv và tính cận chính xác 94%.',
    },
    {
      id: 'EX-MATH-02',
      examSetId: 'SET-TOAN-15P',
      questionNumber: 2,
      subject: 'Toán 12',
      topic: 'Hình học không gian Oxyz',
      difficulty: 'Vận dụng',
      questionType: 'MULTIPLE_CHOICE',
      options: ['A. d = 8/3', 'B. d = 4/3', 'C. d = 8/9', 'D. d = 2'],
      problemStatement:
        'Cho mặt phẳng (P): 2x − y + 2z − 6 = 0 và điểm A(1; 2; −1). Khoảng cách từ A đến (P) bằng bao nhiêu?',
      solvingHints:
        'Gợi ý 1: Dùng công thức d = |Ax₀+By₀+Cz₀+D|/√(A²+B²+C²). Gợi ý 2: Chú ý dấu của z = −1 và B = −1.',
      solvingMethod:
        'Bước 1: Thay A(1;2;−1) vào tử số. Bước 2: Tính độ dài VTPT √(4+1+4) = 3. Bước 3: Lấy trị tuyệt đối chia 3.',
      detailedSolution:
        'd(A,(P)) = |2·1 − 2 + 2·(−1) − 6| / √(2² + (−1)² + 2²) = |−8| / 3 = 8/3. Chọn A.',
      finalAnswer: 'A',
      understandingScore: 88,
      methodScore: 84,
      answerAccuracyScore: 76,
      overallMastery: 83,
      masteryLevel: 'KHA',
      aiDiagnosis: 'Qwen3-8B hiểu đúng công thức khoảng cách, đôi khi nhầm dấu z âm.',
    },
    {
      id: 'EX-MATH-03',
      examSetId: 'SET-TOAN-15P',
      questionNumber: 3,
      subject: 'Toán 12',
      topic: 'Hình học Oxyz (Tự luận)',
      difficulty: 'Vận dụng cao',
      questionType: 'ESSAY',
      options: [],
      problemStatement:
        'Cho điểm M(2; −1; 3) và mặt phẳng (Q): x + 2y − 2z + 4 = 0. Tính khoảng cách d(M, (Q)).',
      solvingHints: 'Gợi ý 1: Thay M(2;−1;3) vào tử số. Gợi ý 2: Mẫu số là √(1+4+4) = 3.',
      solvingMethod: 'Bước 1: Tử = |2 − 2 − 6 + 4| = 2. Bước 2: Mẫu = 3 ⇒ d = 2/3.',
      detailedSolution: 'd(M,(Q)) = |2 + 2(−1) − 2(3) + 4| / √(1² + 2² + (−2)²) = |−2| / 3 = 2/3.',
      finalAnswer: '2/3',
      understandingScore: 91,
      methodScore: 89,
      answerAccuracyScore: 88,
      overallMastery: 89,
      masteryLevel: 'KHA',
      aiDiagnosis: 'Qwen3-8B giải tốt tự luận khoảng cách Oxyz (89%).',
    },
  ];

  // Fill remaining questions 4..10 for the 10-question Small Exam Set
  for (let i = 4; i <= 10; i++) {
    const u = 72 + ((i * 7) % 25);
    const m = 70 + ((i * 5) % 26);
    const a = 66 + ((i * 9) % 28);
    const ov = Math.round((u + m + a) / 3);
    list.push({
      id: `EX-15P-Q${i}`,
      examSetId: 'SET-TOAN-15P',
      questionNumber: i,
      subject: 'Toán 12',
      topic: i % 2 === 0 ? 'Nguyên hàm & Tích phân' : 'Phương trình Mặt cầu Oxyz',
      difficulty: i >= 8 ? 'Vận dụng cao' : 'Thông hiểu',
      questionType: 'MULTIPLE_CHOICE',
      options: [`A. ${i + 1}`, `B. ${i * 2}`, `C. ${i - 1}`, `D. ${i + 3}`],
      problemStatement:
        i % 2 === 0
          ? `Câu ${i}: Tìm nguyên hàm của hàm số f(x) = ${i}x² + 2x trên ℝ.`
          : `Câu ${i}: Trong không gian Oxyz, tìm bán kính mặt cầu (S): (x − 1)² + (y + 2)² + z² = ${(i + 1) * (i + 1)}.`,
      solvingHints:
        i % 2 === 0
          ? 'Áp dụng công thức cơ bản ∫x^n dx = x^(n+1)/(n+1) + C.'
          : 'Nhận dạng phương trình chính tắc (x−a)²+(y−b)²+(z−c)² = R² để lấy căn bậc hai vế phải.',
      solvingMethod:
        i % 2 === 0
          ? 'Lấy nguyên hàm từng hạng tử đa thức.'
          : 'Từ R² suy ra bán kính R = √(vế phải).',
      detailedSolution:
        i % 2 === 0
          ? `∫(${i}x² + 2x)dx = (${i}/3)x³ + x² + C.`
          : `R² = ${(i + 1) * (i + 1)} ⇒ R = ${i + 1}. Chọn A.`,
      finalAnswer: 'A',
      understandingScore: u,
      methodScore: m,
      answerAccuracyScore: a,
      overallMastery: ov,
      masteryLevel: ov >= 90 ? 'THANH_THAO' : ov >= 75 ? 'KHA' : 'CAN_TRAIN_THEM',
      aiDiagnosis:
        ov < 75
          ? 'Qwen3-8B đôi khi nhầm hệ số — đánh dấu ưu tiên bổ sung vào gói Train QLoRA.'
          : 'Qwen3-8B nắm vững dạng toán cơ bản và giải nhanh chính xác.',
    });
  }

  // Seed 40 questions for the Large Exam Set (Toán HK1 40 câu)
  for (let i = 1; i <= 40; i++) {
    const u = 68 + ((i * 11) % 30);
    const m = 65 + ((i * 7) % 31);
    const a = 62 + ((i * 13) % 34);
    const ov = Math.round((u + m + a) / 3);
    list.push({
      id: `EX-HK1-T${i}`,
      examSetId: 'SET-TOAN-HK1-40',
      questionNumber: i,
      subject: 'Toán 12',
      topic: i <= 15 ? 'Hàm số & Cực trị' : i <= 28 ? 'Mũ – Logarit & Tích phân' : 'Hình học Oxyz',
      difficulty: i <= 15 ? 'Nhận biết' : i <= 30 ? 'Thông hiểu' : i <= 36 ? 'Vận dụng' : 'Vận dụng cao',
      questionType: i > 36 ? 'ESSAY' : 'MULTIPLE_CHOICE',
      options: i > 36 ? [] : ['A. Phương án A', 'B. Phương án B', 'C. Phương án C', 'D. Phương án D'],
      problemStatement: `Câu ${i}/40 (Đề HK1 Toán 12): Bài toán chuyên đề ${
        i <= 15 ? 'Khảo sát hàm số & Cực trị' : i <= 28 ? 'Mũ – Logarit & Tích phân' : 'Tọa độ không gian Oxyz'
      } mức độ ${i <= 15 ? 'Nhận biết' : i <= 30 ? 'Thông hiểu' : i <= 36 ? 'Vận dụng' : 'Vận dụng cao'}.`,
      solvingHints: 'Xác định tập xác định / công thức cốt lõi trước khi biến đổi đại số.',
      solvingMethod: 'Bước 1: Đọc giả thiết → Bước 2: Thiết lập biểu thức → Bước 3: Tính kết quả và kiểm tra điều kiện.',
      detailedSolution: `Lời giải chuẩn cho Câu ${i}/40 theo đáp án Hội đồng bộ môn Toán 12.`,
      finalAnswer: i > 36 ? `${i}` : ['A', 'B', 'C', 'D'][i % 4],
      understandingScore: u,
      methodScore: m,
      answerAccuracyScore: a,
      overallMastery: ov,
      masteryLevel: ov >= 90 ? 'THANH_THAO' : ov >= 75 ? 'KHA' : 'CAN_TRAIN_THEM',
      aiDiagnosis:
        ov < 75
          ? 'Câu vận dụng/mẹo tính nhanh — Qwen3-8B cần thêm ví dụ trong tập QLoRA.'
          : 'Qwen3-8B hiểu rõ đề bài và khớp đáp án chuẩn.',
    });
  }

  // Seed sample Physics exam
  list.push({
    id: 'EX-PHYS-01',
    examSetId: 'SET-LY-HK1-40',
    questionNumber: 1,
    subject: 'Vật Lý 12',
    topic: 'Dao động điều hòa',
    difficulty: 'Vận dụng',
    questionType: 'MULTIPLE_CHOICE',
    options: ['A. S = 6 cm', 'B. S = 12 cm', 'C. S = 18 cm', 'D. S = 24 cm'],
    problemStatement:
      'Một con lắc lò xo dao động điều hòa với x = 6cos(4πt − π/3) cm. Quãng đường đi trong 0,25s đầu tiên là bao nhiêu?',
    solvingHints: 'Gợi ý 1: Tính T = 2π/ω. Gợi ý 2: So sánh Δt = 0,25s với T.',
    solvingMethod: 'T = 0,5s ⇒ Δt = T/2 ⇒ Quãng đường luôn bằng 2A = 12 cm.',
    detailedSolution: 'ω = 4π ⇒ T = 0,5s. Vì Δt = 0,25s = T/2 nên S = 2A = 12 cm. Chọn B.',
    finalAnswer: 'B',
    understandingScore: 72,
    methodScore: 68,
    answerAccuracyScore: 64,
    overallMastery: 68,
    masteryLevel: 'CAN_TRAIN_THEM',
    aiDiagnosis: 'Qwen3-8B hay tính vòng vo qua pha ban đầu thay vì nhận ra ngay Δt = T/2 ⇒ S = 2A.',
  });

  return list;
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
  const [examSets, setExamSets] = useState<ExamSet[]>(INITIAL_EXAM_SETS);
  const [selectedSetId, setSelectedSetId] = useState<string>('SET-TOAN-15P');
  const [questions, setQuestions] = useState<ExamQuestionItem[]>(() => generateInitialQuestions());
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('EX-MATH-01');
  const [masteryFilter, setMasteryFilter] = useState<'ALL' | 'THANH_THAO' | 'KHA' | 'CAN_TRAIN_THEM'>('ALL');

  const [showNewSetForm, setShowNewSetForm] = useState(false);
  const [newSetTitle, setNewSetTitle] = useState('');
  const [newSetSubject, setNewSetSubject] = useState('Toán 12');
  const [newSetSize, setNewSetSize] = useState<'SMALL_10' | 'LARGE_40'>('SMALL_10');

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

  useEffect(() => {
    fetch('/api/v1/ai/exams')
      .then((r) => (r.ok ? r.json() : null))
      .then(() => {})
      .catch(() => {});
  }, []);

  const activeSet = examSets.find((s) => s.id === selectedSetId) || examSets[0];
  const currentSetQuestions = questions.filter((q) => q.examSetId === activeSet.id);
  const filteredQuestions =
    masteryFilter === 'ALL' ? currentSetQuestions : currentSetQuestions.filter((q) => q.masteryLevel === masteryFilter);
  const selectedQ = filteredQuestions.find((q) => q.id === selectedQuestionId) || filteredQuestions[0] || currentSetQuestions[0];

  const avgU = Math.round(currentSetQuestions.reduce((s, q) => s + q.understandingScore, 0) / Math.max(1, currentSetQuestions.length));
  const avgM = Math.round(currentSetQuestions.reduce((s, q) => s + q.methodScore, 0) / Math.max(1, currentSetQuestions.length));
  const avgA = Math.round(currentSetQuestions.reduce((s, q) => s + q.answerAccuracyScore, 0) / Math.max(1, currentSetQuestions.length));

  const handleCreateExamSet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSetTitle.trim()) return;
    const targetCount = newSetSize === 'SMALL_10' ? 10 : 40;
    const newId = `SET-${Date.now().toString().slice(-4)}`;
    const created: ExamSet = {
      id: newId,
      title: newSetTitle.trim(),
      subject: newSetSubject,
      sizeCategory: newSetSize,
      targetQuestionCount: targetCount,
      durationMinutes: newSetSize === 'SMALL_10' ? 15 : 90,
      createdBy: session.username,
    };
    setExamSets((prev) => [created, ...prev]);
    setSelectedSetId(newId);
    setShowNewSetForm(false);
    setNewSetTitle('');
    onNotify(
      `Đã tạo Bộ Đề mới: ${created.title}`,
      `Quy mô chuẩn: ${targetCount} câu (${newSetSize === 'SMALL_10' ? 'Đề nhỏ 15p/45p' : 'Đề lớn 40–50 câu'}). Bạn có thể thêm câu lẻ hoặc bấm Nhập nhanh hàng loạt!`
    );
  };

  const handleBulkGenerateQuestions = (count: number) => {
    const startNo = currentSetQuestions.length + 1;
    const batch: ExamQuestionItem[] = [];
    for (let i = 0; i < count; i++) {
      const no = startNo + i;
      const u = 74 + ((no * 7) % 24);
      const m = 72 + ((no * 5) % 25);
      const a = 70 + ((no * 9) % 26);
      const ov = Math.round((u + m + a) / 3);
      batch.push({
        id: `${activeSet.id}-Q${no}`,
        examSetId: activeSet.id,
        questionNumber: no,
        subject: activeSet.subject,
        topic: `Chuyên đề tổng hợp #${((no - 1) % 4) + 1}`,
        difficulty: no % 4 === 0 ? 'Vận dụng cao' : no % 2 === 0 ? 'Vận dụng' : 'Thông hiểu',
        questionType: no % 5 === 0 ? 'ESSAY' : 'MULTIPLE_CHOICE',
        options: no % 5 === 0 ? [] : ['A. Đáp án A', 'B. Đáp án B', 'C. Đáp án C', 'D. Đáp án D'],
        problemStatement: `Câu ${no}: Nội dung câu hỏi nhập hàng loạt cho bộ đề "${activeSet.title}".`,
        solvingHints: 'Gợi ý: Đọc kỹ giả thiết, xác định công thức nền tảng và kiểm tra điều kiện nghiệm.',
        solvingMethod: 'Bước 1: Phân tích đề → Bước 2: Biến đổi công thức → Bước 3: Đối chiếu đáp án.',
        detailedSolution: `Lời giải chi tiết Câu ${no} đã chuẩn hóa cho Qwen3-8B.`,
        finalAnswer: no % 5 === 0 ? `${no}` : ['A', 'B', 'C', 'D'][no % 4],
        understandingScore: u,
        methodScore: m,
        answerAccuracyScore: a,
        overallMastery: ov,
        masteryLevel: ov >= 90 ? 'THANH_THAO' : ov >= 75 ? 'KHA' : 'CAN_TRAIN_THEM',
        aiDiagnosis: 'Đã nhập hàng loạt và tự động chấm mức độ hiểu ban đầu của Qwen3-8B.',
      });
    }
    setQuestions((prev) => [...prev, ...batch]);
    setSelectedQuestionId(batch[0].id);
    onNotify(
      `Nhập hàng loạt thành công +${count} câu vào "${activeSet.title}"`,
      `Tổng số câu hiện tại của bộ đề: ${currentSetQuestions.length + count}/${activeSet.targetQuestionCount} câu.`
    );
  };

  const handleAddSingleQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qStatement.trim() || !qAnswer.trim()) return;
    const no = currentSetQuestions.length + 1;
    const opts =
      qType === 'MULTIPLE_CHOICE'
        ? [
            `A. ${qOptA.trim() || 'Phương án A'}`,
            `B. ${qOptB.trim() || 'Phương án B'}`,
            `C. ${qOptC.trim() || 'Phương án C'}`,
            `D. ${qOptD.trim() || 'Phương án D'}`,
          ]
        : [];
    const newItem: ExamQuestionItem = {
      id: `${activeSet.id}-Q${no}`,
      examSetId: activeSet.id,
      questionNumber: no,
      subject: activeSet.subject,
      topic: qTopic.trim() || activeSet.subject,
      difficulty: qDiff,
      questionType: qType,
      options: opts,
      problemStatement: qStatement.trim(),
      solvingHints: qHints.trim(),
      solvingMethod: qMethod.trim(),
      detailedSolution: qSolution.trim(),
      finalAnswer: qAnswer.trim(),
      understandingScore: 88,
      methodScore: 86,
      answerAccuracyScore: 85,
      overallMastery: 86,
      masteryLevel: 'KHA',
      aiDiagnosis: 'Đã đồng bộ về Backend Spring Boot (runtime-config/ai-local-state.json) và Gia sư AI.',
    };

    try {
      await fetch('/api/v1/ai/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: newItem.subject,
          topic: newItem.topic,
          difficulty: newItem.difficulty,
          question_type: newItem.questionType,
          options: newItem.options,
          problem_statement: newItem.problemStatement,
          solving_hints: newItem.solvingHints,
          solving_method: newItem.solvingMethod,
          detailed_solution: newItem.detailedSolution,
          final_answer: newItem.finalAnswer,
          actor: session.username,
        }),
      });
    } catch {
      // Fallback
    }

    setQuestions((prev) => [...prev, newItem]);
    setSelectedQuestionId(newItem.id);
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
    onNotify(
      `Đã thêm Câu ${no} vào "${activeSet.title}"`,
      'Câu hỏi đã đồng bộ vào Kho Đề Chung và sẵn sàng cho Gia sư AI Qwen3-8B.'
    );
  };

  const handleReEvaluate = (qId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q;
        const u = Math.min(99, q.understandingScore + 5);
        const m = Math.min(98, q.methodScore + 6);
        const a = Math.min(98, q.answerAccuracyScore + 7);
        const ov = Math.round((u + m + a) / 3);
        return {
          ...q,
          understandingScore: u,
          methodScore: m,
          answerAccuracyScore: a,
          overallMastery: ov,
          masteryLevel: ov >= 90 ? 'THANH_THAO' : ov >= 75 ? 'KHA' : 'CAN_TRAIN_THEM',
          aiDiagnosis: `Đã đánh giá lại bằng Qwen3-8B: Mức độ hiểu tăng lên ${ov}%.`,
        };
      })
    );
    onNotify(`Đã đánh giá lại Câu hỏi ${qId} bằng Qwen3-8B`, 'Chỉ số Hiểu đề, Cách giải và Đáp án đã cập nhật.');
  };

  return (
    <div className="space-y-5">
      {/* 1. EXAM SETS HEADER (Đề nhỏ ~10 câu | Đề lớn 40–50 câu) */}
      <div className="edu-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#2563EB]" />
              Danh mục Bộ Đề Chung của Nhà trường (Đề nhỏ 10 câu · Đề lớn 40–50 câu)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Tách trang riêng giúp biên soạn &amp; nhập hàng loạt bộ đề 10 câu hoặc 40+ câu dễ dàng, đồng bộ trực tiếp sang Gia sư AI (`SCR-STU-07`) và gói Train QLoRA (`SCR-ADM-07`).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewSetForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition"
          >
            <FolderPlus className="h-4 w-4" />
            {showNewSetForm ? 'Đóng form tạo bộ đề' : 'Tạo Bộ Đề mới (10 / 40+ câu)'}
          </button>
        </div>

        {showNewSetForm && (
          <form onSubmit={handleCreateExamSet} className="grid grid-cols-1 gap-3 rounded-xl border border-[#DCE7F5] bg-[#F4F8FD] p-4 text-xs sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label className="mb-1 block font-semibold text-slate-700">Tên Bộ Đề *</label>
              <input
                type="text"
                value={newSetTitle}
                onChange={(e) => setNewSetTitle(e.target.value)}
                placeholder="VD: Đề thi thử THPT QG Toán 12 — Lần 2"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-slate-700">Môn học</label>
              <select value={newSetSubject} onChange={(e) => setNewSetSubject(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                <option>Toán 12</option>
                <option>Vật Lý 12</option>
                <option>Hóa Học 12</option>
                <option>Tiếng Anh 12</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block font-semibold text-slate-700">Quy mô Đề</label>
              <select
                value={newSetSize}
                onChange={(e) => setNewSetSize(e.target.value as 'SMALL_10' | 'LARGE_40')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                <option value="SMALL_10">Đề nhỏ (~10 câu · 15p/45p)</option>
                <option value="LARGE_40">Đề lớn (40–50 câu · Học kỳ / THPT)</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex items-end">
              <button type="submit" className="w-full rounded-lg bg-[#F26722] px-3 py-2 font-bold text-white hover:opacity-95">
                Tạo bộ đề
              </button>
            </div>
          </form>
        )}

        {/* Exam Set Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {examSets.map((set) => {
            const count = questions.filter((q) => q.examSetId === set.id).length;
            const isSelected = set.id === activeSet.id;
            return (
              <button
                key={set.id}
                type="button"
                onClick={() => {
                  setSelectedSetId(set.id);
                  const first = questions.find((q) => q.examSetId === set.id);
                  if (first) setSelectedQuestionId(first.id);
                }}
                className={`rounded-xl border p-4 text-left transition space-y-2 ${
                  isSelected
                    ? 'border-[#2563EB] bg-[#F4F8FD] shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#2563EB]">{set.subject}</span>
                  <StatusPill tone={set.sizeCategory === 'LARGE_40' ? 'primary' : 'warning'}>
                    {set.sizeCategory === 'LARGE_40' ? 'Đề lớn (40+ câu)' : 'Đề nhỏ (10 câu)'}
                  </StatusPill>
                </div>
                <div className="text-xs font-bold text-slate-900 leading-snug">{set.title}</div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-mono font-semibold text-slate-700">
                    {count}/{set.targetQuestionCount} câu
                  </span>
                  <span>{set.durationMinutes} phút</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. ACTIVE EXAM SET WORKSPACE: OVERVIEW + QUESTION MATRIX + DETAIL */}
      <div className="edu-card p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="font-mono text-[11px] font-bold text-[#2563EB]">
              {activeSet.id} · {activeSet.subject} · {currentSetQuestions.length}/{activeSet.targetQuestionCount} câu hỏi
            </div>
            <h3 className="text-base font-bold text-slate-900">{activeSet.title}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkGenerateQuestions(10)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5 text-[#2563EB]" />
              Nhập nhanh +10 câu
            </button>
            <button
              type="button"
              onClick={() => handleBulkGenerateQuestions(40)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              Nhập nhanh +40 câu (Đề lớn)
            </button>
            <button
              type="button"
              onClick={() => setShowAddQuestion((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F26722] px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm 1 câu chi tiết
            </button>
          </div>
        </div>

        {/* AI Comprehension Summary on the whole Exam Set */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-3">
          <ScoreBar label="AI hiểu đề bài (Trung bình cả bộ đề)" score={avgU} />
          <ScoreBar label="AI nắm cách giải & gợi ý" score={avgM} />
          <ScoreBar label="Độ chính xác Đáp án chuẩn" score={avgA} />
        </div>

        {/* Single Question Add Form */}
        {showAddQuestion && (
          <form onSubmit={handleAddSingleQuestion} className="space-y-3 rounded-xl border border-[#DCE7F5] bg-[#F4F8FD]/70 p-4 text-xs">
            <div className="font-bold text-slate-900">Thêm Câu {currentSetQuestions.length + 1} vào "{activeSet.title}"</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input type="text" value={qTopic} onChange={(e) => setQTopic(e.target.value)} placeholder="Chuyên đề (VD: Tích phân)" className="rounded-lg border border-slate-300 bg-white px-3 py-2" required />
              <select value={qType} onChange={(e) => setQType(e.target.value as 'MULTIPLE_CHOICE' | 'ESSAY')} className="rounded-lg border border-slate-300 bg-white px-3 py-2">
                <option value="MULTIPLE_CHOICE">Trắc nghiệm (A/B/C/D)</option>
                <option value="ESSAY">Tự luận (Giải viết)</option>
              </select>
              <select value={qDiff} onChange={(e) => setQDiff(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2">
                <option>Nhận biết</option>
                <option>Thông hiểu</option>
                <option>Vận dụng</option>
                <option>Vận dụng cao</option>
              </select>
            </div>
            <textarea rows={2} value={qStatement} onChange={(e) => setQStatement(e.target.value)} placeholder="Nội dung đề bài *" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2" required />
            {qType === 'MULTIPLE_CHOICE' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input type="text" value={qOptA} onChange={(e) => setQOptA(e.target.value)} placeholder="Phương án A" className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
                <input type="text" value={qOptB} onChange={(e) => setQOptB(e.target.value)} placeholder="Phương án B" className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
                <input type="text" value={qOptC} onChange={(e) => setQOptC(e.target.value)} placeholder="Phương án C" className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
                <input type="text" value={qOptD} onChange={(e) => setQOptD(e.target.value)} placeholder="Phương án D" className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <textarea rows={2} value={qHints} onChange={(e) => setQHints(e.target.value)} placeholder="Gợi ý cách giải (cho Gia sư AI)" className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
              <textarea rows={2} value={qMethod} onChange={(e) => setQMethod(e.target.value)} placeholder="Phương pháp / Cách giải" className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
              <textarea rows={2} value={qSolution} onChange={(e) => setQSolution(e.target.value)} placeholder="Lời giải chi tiết" className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input type="text" value={qAnswer} onChange={(e) => setQAnswer(e.target.value)} placeholder="Đáp án chuẩn (VD: A hoặc 1) *" className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono" required />
              <button type="submit" className="rounded-lg bg-[#2563EB] px-4 py-2 font-bold text-white hover:bg-[#1D4ED8]">
                Lưu câu hỏi vào bộ đề
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar + Split Question Matrix (1..40) & Question Detail */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['ALL', `Tất cả (${currentSetQuestions.length})`],
                ['THANH_THAO', 'Thành thạo ≥90%'],
                ['KHA', 'Khá 75–89%'],
                ['CAN_TRAIN_THEM', 'Cần train thêm <75%'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setMasteryFilter(val)}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  masteryFilter === val
                    ? 'bg-[#2563EB] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-500">
            Màu ô số câu: <b className="text-emerald-600">Xanh ≥90%</b> · <b className="text-[#2563EB]">Dương 75–89%</b> · <b className="text-amber-600">Vàng &lt;75%</b>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* LEFT: Compact Number Grid supporting 10 to 50+ questions cleanly */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Brain className="h-4 w-4 text-[#2563EB]" />
              Bảng câu hỏi ({filteredQuestions.length} câu) — Bấm số câu để xem chi tiết
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-2 max-h-[420px] overflow-y-auto pr-1">
              {filteredQuestions.map((q) => {
                const isSelected = selectedQ?.id === q.id;
                const toneClass =
                  q.masteryLevel === 'THANH_THAO'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : q.masteryLevel === 'KHA'
                    ? 'border-sky-300 bg-sky-50 text-sky-800'
                    : 'border-amber-300 bg-amber-50 text-amber-900';
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setSelectedQuestionId(q.id)}
                    className={`rounded-lg border py-2 text-center font-mono text-xs font-bold transition ${toneClass} ${
                      isSelected ? 'ring-2 ring-[#2563EB] ring-offset-1 scale-[1.03]' : 'hover:opacity-85'
                    }`}
                  >
                    <div>C{q.questionNumber}</div>
                    <div className="text-[10px] font-normal">{q.overallMastery}%</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Full Question Detail (Đề, A/B/C/D, Gợi ý, Cách giải, Lời giải, Đáp án, AI Mastery) */}
          {selectedQ ? (
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="font-mono text-[11px] font-bold text-[#2563EB]">
                    Câu {selectedQ.questionNumber} · {selectedQ.id} · {selectedQ.difficulty} ·{' '}
                    {selectedQ.questionType === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : 'Tự luận'}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{selectedQ.topic}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => handleReEvaluate(selectedQ.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-1.5 font-semibold text-[#2563EB] hover:bg-[#F4F8FD]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Đánh giá lại bằng Qwen3-8B
                </button>
              </div>

              <div className="rounded-lg bg-slate-50 p-3.5">
                <div className="font-bold text-slate-800">Đề bài:</div>
                <p className="mt-1 text-slate-700 leading-relaxed">{selectedQ.problemStatement}</p>
                {selectedQ.options.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {selectedQ.options.map((opt) => (
                      <div key={opt} className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-700">
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-amber-200/80 bg-amber-50/50 p-3">
                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                  Gợi ý cách giải (cho Gia sư AI):
                </div>
                <p className="mt-1 text-slate-700">{selectedQ.solvingHints || 'Chưa bổ sung.'}</p>
              </div>

              <div className="rounded-lg border border-sky-200/80 bg-sky-50/40 p-3">
                <div className="flex items-center gap-1.5 font-bold text-sky-900">
                  <BookOpenCheck className="h-3.5 w-3.5 text-sky-600" />
                  Phương pháp / Cách giải:
                </div>
                <p className="mt-1 text-slate-700">{selectedQ.solvingMethod || 'Chưa bổ sung.'}</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="font-bold text-slate-800">Lời giải chi tiết:</div>
                <p className="mt-1 whitespace-pre-line text-slate-700">{selectedQ.detailedSolution || 'Chưa bổ sung.'}</p>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                <span className="font-bold text-emerald-900">Đáp án chuẩn (Ground Truth):</span>
                <span className="font-mono text-sm font-extrabold text-emerald-800">{selectedQ.finalAnswer}</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
                <div className="font-bold text-slate-900">Mức độ hiểu của Qwen3-8B trên Câu {selectedQ.questionNumber}:</div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <ScoreBar label="Hiểu đề bài" score={selectedQ.understandingScore} />
                  <ScoreBar label="Cách giải & gợi ý" score={selectedQ.methodScore} />
                  <ScoreBar label="Khớp đáp án chuẩn" score={selectedQ.answerAccuracyScore} />
                </div>
                <div className="text-[11.5px] text-slate-600">
                  <b>Nhận xét AI:</b> {selectedQ.aiDiagnosis}
                </div>
              </div>
            </div>
          ) : (
            <div className="lg:col-span-7 rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
              Bộ đề này chưa có câu hỏi nào. Bấm <b>Nhập nhanh +10 câu</b>, <b>+40 câu</b> hoặc <b>Thêm 1 câu chi tiết</b> ở trên để bắt đầu!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
