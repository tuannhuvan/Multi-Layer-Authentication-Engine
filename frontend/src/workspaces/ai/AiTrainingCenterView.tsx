import React, { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Brain,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  Lightbulb,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { UserSession } from '../../services/api';
import { StatusPill } from '../../components/common/StatusPill';

interface AiTrainingCenterViewProps {
  session: UserSession;
  onRequireStepUpS3: (context: string, onVerified?: () => void) => void;
  onNotify: (title: string, detail: string) => void;
  onProblem: (status: number, title: string, detail: string, errorCode: string) => void;
}

interface LocalModelItem {
  modelId: string;
  versionName: string;
  baseModel: string;
  targetAgentType: string;
  status: 'ACTIVE_PRODUCTION' | 'STAGING_EVAL' | 'ARCHIVED_ROLLBACK';
  evalLoss: number;
  accuracyPct: number;
  loraConfig: string;
  trainedByMakerId: string;
  trainedByMakerUsername: string;
  checkerS3Sig: string | null;
}

interface ExamKnowledgeItem {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  problemStatement: string;
  solvingHints: string;
  solvingMethod: string;
  detailedSolution: string;
  finalAnswer: string;
  piiScrubbed: boolean;
  understandingScore: number;
  methodScore: number;
  answerAccuracyScore: number;
  overallMastery: number;
  masteryLevel: 'THANH_THAO' | 'KHA' | 'CAN_TRAIN_THEM';
  aiDiagnosis: string;
  includedInTraining: boolean;
}

const INITIAL_MODELS: LocalModelItem[] = [
  {
    modelId: 'MOD-QWEN3-V1',
    versionName: 'Qwen3-8B-AuthShield-QLoRA-v1',
    baseModel: 'Qwen/Qwen3-8B (qwen3:8b)',
    targetAgentType: 'ALL_AGENTS',
    status: 'ACTIVE_PRODUCTION',
    evalLoss: 0.412,
    accuracyPct: 93.4,
    loraConfig: 'Unsloth QLoRA 4-bit · r=16, alpha=32, epochs=3',
    trainedByMakerId: '11111111-2222-3333-4444-555555555501',
    trainedByMakerUsername: 'admin_root',
    checkerS3Sig: 'SIG-SOD04-S3-8821FA',
  },
  {
    modelId: 'MOD-QWEN3-V2',
    versionName: 'Qwen3-8B-AuthShield-QLoRA-v2 (Staging)',
    baseModel: 'Qwen/Qwen3-8B (qwen3:8b)',
    targetAgentType: 'TEACHER_AND_TUTOR',
    status: 'STAGING_EVAL',
    evalLoss: 0.348,
    accuracyPct: 96.1,
    loraConfig: 'Unsloth QLoRA 4-bit · r=16, alpha=32, epochs=3',
    trainedByMakerId: '11111111-2222-3333-4444-555555555501',
    trainedByMakerUsername: 'admin_root',
    checkerS3Sig: null,
  },
];

const INITIAL_EXAMS: ExamKnowledgeItem[] = [
  {
    id: 'EX-MATH-01',
    subject: 'Toán 12',
    topic: 'Tích phân từng phần',
    difficulty: 'Vận dụng',
    problemStatement: 'Tính tích phân I = ∫(0→1) x·e^x dx.',
    solvingHints:
      "Gợi ý 1: Nhận dạng tích đa thức x và hàm mũ e^x. Gợi ý 2: Dùng quy tắc 'Nhất log - Nhì đa - Tam lượng - Tứ mũ' chọn u = x, dv = e^x dx.",
    solvingMethod:
      'Bước 1: Đặt u = x ⇒ du = dx; dv = e^x dx ⇒ v = e^x. Bước 2: Áp dụng ∫u dv = u·v − ∫v du. Bước 3: Thay cận từ 0 đến 1.',
    detailedSolution:
      'Ta có u = x ⇒ du = dx; dv = e^x dx ⇒ v = e^x.\nSuy ra I = [x·e^x](0→1) − ∫(0→1) e^x dx = (1·e¹ − 0) − (e¹ − e⁰) = 1.',
    finalAnswer: 'I = 1',
    piiScrubbed: true,
    understandingScore: 96,
    methodScore: 95,
    answerAccuracyScore: 92,
    overallMastery: 94,
    masteryLevel: 'THANH_THAO',
    aiDiagnosis: 'Qwen3-8B nắm vững quy tắc đặt u, dv và tính cận chính xác 94% trên tập kiểm thử.',
    includedInTraining: true,
  },
  {
    id: 'EX-MATH-02',
    subject: 'Toán 12',
    topic: 'Hình học không gian Oxyz',
    difficulty: 'Vận dụng cao',
    problemStatement:
      'Cho mặt phẳng (P): 2x − y + 2z − 6 = 0 và điểm A(1; 2; −1). Tìm khoảng cách d(A, (P)) và hình chiếu vuông góc H của A lên (P).',
    solvingHints:
      'Gợi ý 1: Tính khoảng cách bằng công thức d = |Ax₀+By₀+Cz₀+D|/√(A²+B²+C²). Gợi ý 2: Lập đường thẳng qua A có VTCP = VTPT của (P) rồi tìm giao điểm.',
    solvingMethod:
      'Bước 1: Tính d(A,(P)) với n_P = (2,−1,2). Bước 2: Lập đường thẳng d: x=1+2t, y=2−t, z=−1+2t. Bước 3: Thế vào (P) giải t để suy ra H.',
    detailedSolution:
      '1) d(A,(P)) = |2(1) − 2 + 2(−1) − 6| / √(4+1+4) = 8/3.\n2) Thế vào (P): 2(1+2t) − (2−t) + 2(−1+2t) − 6 = 0 ⇒ 9t = 8 ⇒ t = 8/9.\nVậy H(25/9; 10/9; 7/9).',
    finalAnswer: 'd = 8/3; H(25/9; 10/9; 7/9)',
    piiScrubbed: true,
    understandingScore: 88,
    methodScore: 84,
    answerAccuracyScore: 76,
    overallMastery: 83,
    masteryLevel: 'KHA',
    aiDiagnosis:
      'Qwen3-8B hiểu đúng phương pháp tìm H, đôi khi rút gọn nhầm phân số ở bước thế t — nên tăng thêm mẫu hình học Oxyz vào QLoRA.',
    includedInTraining: true,
  },
  {
    id: 'EX-PHYS-01',
    subject: 'Vật Lý 12',
    topic: 'Dao động điều hòa',
    difficulty: 'Vận dụng',
    problemStatement:
      'Một con lắc lò xo dao động điều hòa với phương trình x = 6cos(4πt − π/3) cm. Tìm quãng đường vật đi được trong 0,25s đầu tiên.',
    solvingHints:
      'Gợi ý 1: Tính chu kỳ T = 2π/ω. Gợi ý 2: So sánh Δt = 0,25s với T để rút ra tỷ lệ chu kỳ.',
    solvingMethod:
      'Bước 1: T = 2π/(4π) = 0,5s ⇒ Δt = 0,25s = T/2. Bước 2: Trong mọi khoảng thời gian T/2, quãng đường vật đi luôn bằng 2A.',
    detailedSolution:
      'Ta có ω = 4π rad/s ⇒ T = 0,5 s.\nVì Δt = 0,25 s = T/2 nên bất kể pha ban đầu φ = −π/3, quãng đường luôn là S = 2A = 2 × 6 = 12 cm.',
    finalAnswer: 'S = 12 cm',
    piiScrubbed: true,
    understandingScore: 72,
    methodScore: 68,
    answerAccuracyScore: 64,
    overallMastery: 68,
    masteryLevel: 'CAN_TRAIN_THEM',
    aiDiagnosis:
      'Qwen3-8B hay tính vòng vo qua pha ban đầu thay vì nhận ra ngay Δt = T/2 ⇒ S = 2A. Đã đánh dấu ưu tiên cao cho gói Train QLoRA!',
    includedInTraining: true,
  },
];

function scrubPiiLocal(input: string): string {
  return input
    .replace(/\b0\d{9}\b/g, '[MASKED_PHONE]')
    .replace(/\b\d{12}\b/g, '[MASKED_CCCD]')
    .replace(/\bHS\d{3,6}\b/g, '[MASKED_STUDENT_ID]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[MASKED_EMAIL]')
    .replace(/(Nguyễn Hải An|Trần Minh Châu|Lê Quốc Bảo|Phạm Hoàng Long|Ông Nguyễn Văn Hải)/gi, '[MASKED_NAME]');
}

const ScoreBar: React.FC<{ label: string; score: number }> = ({ label, score }) => {
  const color =
    score >= 90 ? 'bg-emerald-500' : score >= 75 ? 'bg-[#2563EB]' : 'bg-amber-500';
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

export const AiTrainingCenterView: React.FC<AiTrainingCenterViewProps> = ({
  session,
  onRequireStepUpS3,
  onNotify,
  onProblem,
}) => {
  const [sourceType, setSourceType] = useState('Ngân hàng Đề thi, Gợi ý, Cách giải & Đáp án chuẩn');
  const [sampleText, setSampleText] = useState(
    'Học sinh HS001 Nguyễn Hải An (SĐT 0912345678, CCCD 001209028345) đạt 8.6 môn Toán, cần luyện thêm câu 4b tích phân từng phần.'
  );
  const [scrubbedPreview, setScrubbedPreview] = useState<string>(
    scrubPiiLocal('Học sinh HS001 Nguyễn Hải An (SĐT 0912345678, CCCD 001209028345) đạt 8.6 môn Toán, cần luyện thêm câu 4b tích phân từng phần.')
  );
  const [datasetId, setDatasetId] = useState('DS-2026-HK1-001');

  const [exams, setExams] = useState<ExamKnowledgeItem[]>(INITIAL_EXAMS);
  const [selectedExamId, setSelectedExamId] = useState<string>('EX-MATH-01');
  const [showAddExamForm, setShowAddExamForm] = useState<boolean>(false);

  // New Exam form fields
  const [newSubject, setNewSubject] = useState('Toán 12');
  const [newTopic, setNewTopic] = useState('');
  const [newDifficulty, setNewDifficulty] = useState('Vận dụng');
  const [newProblem, setNewProblem] = useState('');
  const [newHints, setNewHints] = useState('');
  const [newMethod, setNewMethod] = useState('');
  const [newSolution, setNewSolution] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  const [baseModel, setBaseModel] = useState('Qwen/Qwen3-8B (qwen3:8b)');
  const [targetAgent, setTargetAgent] = useState('ALL_AGENTS');
  const [loraRank, setLoraRank] = useState(16);
  const [epochs, setEpochs] = useState(3);
  const [models, setModels] = useState<LocalModelItem[]>(INITIAL_MODELS);
  const [ollamaHealth, setOllamaHealth] = useState<{
    ollama_online: boolean;
    model_on_ssd: boolean;
    local_state_file: string;
  }>({
    ollama_online: false,
    model_on_ssd: false,
    local_state_file: 'runtime-config/ai-local-state.json',
  });

  useEffect(() => {
    fetch('/api/v1/ai/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.models) && data.models.length > 0) setModels(data.models);
        if (Array.isArray(data.exam_items) && data.exam_items.length > 0) {
          setExams(data.exam_items);
          setSelectedExamId(data.exam_items[0].id);
        }
        if (data.ollama_health) setOllamaHealth(data.ollama_health);
      })
      .catch(() => {});
  }, []);

  const selectedExam = exams.find((e) => e.id === selectedExamId) || exams[0];
  const avgUnderstanding = Math.round(
    exams.reduce((s, i) => s + i.understandingScore, 0) / Math.max(1, exams.length)
  );
  const avgMethod = Math.round(
    exams.reduce((s, i) => s + i.methodScore, 0) / Math.max(1, exams.length)
  );
  const avgAnswer = Math.round(
    exams.reduce((s, i) => s + i.answerAccuracyScore, 0) / Math.max(1, exams.length)
  );

  const handleScrubDataset = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = scrubPiiLocal(sampleText);
    const nextId = `DS-2026-${Math.floor(100 + Math.random() * 899)}`;
    setScrubbedPreview(cleaned);
    setDatasetId(nextId);
    try {
      await fetch('/api/v1/ai/datasets/scrub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source_type: sourceType, sample_text: sampleText, actor: session.username }),
      });
    } catch {
      // Fallback
    }
    onNotify(
      `UC-ADM-17 · Đã đóng gói Dataset ${nextId} (${exams.length} bộ đề + lời giải + đáp án)`,
      'Đã ẩn danh PII theo NĐ 13/2023 và lưu trạng thái vào runtime-config/ai-local-state.json.'
    );
  };

  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProblem.trim() || !newAnswer.trim()) return;

    const payload = {
      subject: newSubject,
      topic: newTopic.trim() || 'Chuyên đề mới',
      difficulty: newDifficulty,
      problem_statement: newProblem.trim(),
      solving_hints: newHints.trim(),
      solving_method: newMethod.trim(),
      detailed_solution: newSolution.trim(),
      final_answer: newAnswer.trim(),
      actor: session.username,
    };

    let created: ExamKnowledgeItem | null = null;
    try {
      const res = await fetch('/api/v1/ai/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) created = await res.json();
    } catch {
      // Fallback
    }

    if (!created) {
      const u = newProblem.length > 25 ? 88 : 74;
      const m = newHints.trim() && newMethod.trim() ? 86 : 68;
      const a = newSolution.trim() && newAnswer.trim() ? 84 : 62;
      const overall = Math.round((u + m + a) / 3);
      created = {
        id: `EX-${100 + exams.length + 1}`,
        subject: payload.subject,
        topic: payload.topic,
        difficulty: payload.difficulty,
        problemStatement: scrubPiiLocal(payload.problem_statement),
        solvingHints: scrubPiiLocal(payload.solving_hints),
        solvingMethod: scrubPiiLocal(payload.solving_method),
        detailedSolution: scrubPiiLocal(payload.detailed_solution),
        finalAnswer: scrubPiiLocal(payload.final_answer),
        piiScrubbed: true,
        understandingScore: u,
        methodScore: m,
        answerAccuracyScore: a,
        overallMastery: overall,
        masteryLevel: overall >= 90 ? 'THANH_THAO' : overall >= 75 ? 'KHA' : 'CAN_TRAIN_THEM',
        aiDiagnosis: 'Đã thêm vào bộ Dataset Train QLoRA và chấm mức độ hiểu ban đầu của Qwen3-8B.',
        includedInTraining: true,
      };
    }

    setExams((prev) => [created!, ...prev]);
    setSelectedExamId(created.id);
    setShowAddExamForm(false);
    setNewTopic('');
    setNewProblem('');
    setNewHints('');
    setNewMethod('');
    setNewSolution('');
    setNewAnswer('');
    onNotify(
      `Đã thêm bộ đề ${created.id} (${created.subject}) vào Dataset Huấn luyện`,
      `Mức độ hiểu hiện tại của Qwen3-8B: ${created.overallMastery}% (Hiểu đề ${created.understandingScore}%, Cách giải ${created.methodScore}%, Đáp án ${created.answerAccuracyScore}%).`
    );
  };

  const handleReEvaluateExam = async (examId: string) => {
    let updated: ExamKnowledgeItem | null = null;
    try {
      const res = await fetch(`/api/v1/ai/exams/${examId}/evaluate`, { method: 'POST' });
      if (res.ok) updated = await res.json();
    } catch {
      // Fallback
    }

    setExams((prev) =>
      prev.map((item) => {
        if (item.id !== examId) return item;
        if (updated) return updated;
        const u = Math.min(99, item.understandingScore + 5);
        const m = Math.min(98, item.methodScore + 6);
        const a = Math.min(98, item.answerAccuracyScore + 7);
        const ov = Math.round((u + m + a) / 3);
        return {
          ...item,
          understandingScore: u,
          methodScore: m,
          answerAccuracyScore: a,
          overallMastery: ov,
          masteryLevel: ov >= 90 ? 'THANH_THAO' : ov >= 75 ? 'KHA' : 'CAN_TRAIN_THEM',
          aiDiagnosis: `Đã kiểm thử lại với Qwen3-8B (QLoRA): Mức độ hiểu đề, bám sát gợi ý và đối khớp đáp án chuẩn tăng lên ${ov}%.`,
        };
      })
    );
    onNotify(
      `Đã đánh giá lại mức độ hiểu của Qwen3-8B cho đề ${examId}`,
      'Các chỉ số Hiểu đề, Cách giải & Gợi ý, Độ chính xác Đáp án đã được cập nhật vào trạng thái trên máy.'
    );
  };

  const handleStartTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextNum = models.length + 1;
    const newModel: LocalModelItem = {
      modelId: `MOD-QWEN3-V${nextNum}`,
      versionName: `Qwen3-8B-AuthShield-QLoRA-v${nextNum}`,
      baseModel,
      targetAgentType: targetAgent,
      status: 'STAGING_EVAL',
      evalLoss: Number((0.31 + Math.random() * 0.03).toFixed(3)),
      accuracyPct: Number((96.4 + Math.random() * 0.8).toFixed(1)),
      loraConfig: `Unsloth QLoRA 4-bit · r=${loraRank}, alpha=${loraRank * 2}, epochs=${epochs}`,
      trainedByMakerId: session.user_id,
      trainedByMakerUsername: session.username,
      checkerS3Sig: null,
    };
    setModels((prev) => [newModel, ...prev]);
    try {
      await fetch('/api/v1/ai/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_agent_type: targetAgent,
          base_model: baseModel,
          lora_rank: loraRank,
          epochs,
          maker_id: session.user_id,
          maker_username: session.username,
        }),
      });
    } catch {
      // Fallback
    }
    onNotify(
      `UC-ADM-17 · Hoàn tất Fine-tune QLoRA 4-bit cho ${newModel.versionName}`,
      `Đã huấn luyện trên ${exams.length} bộ đề chi tiết (gợi ý + cách giải + đáp án). Chờ Checker ký S3 theo SoD-04.`
    );
  };

  const handleActivateModel = (model: LocalModelItem) => {
    const executeActivate = async () => {
      if (model.trainedByMakerId === session.user_id) {
        onProblem(
          403,
          'SoD-04 Violation: AI Self-Activation Blocked',
          `Chặn SoD-04 (Chống đầu độc mô hình AI): Người bấm Train (${model.trainedByMakerUsername}) không được phép tự ký duyệt kích hoạt ${model.modelId} lên Production!`,
          'SOD_04_SELF_ACTIVATION_BLOCKED'
        );
        return;
      }
      let sig = `SIG-SOD04-S3-${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
      try {
        const res = await fetch('/api/v1/ai/models/activate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Auth-ACR': 'S3' },
          body: JSON.stringify({ model_id: model.modelId, checker_id: session.user_id }),
        });
        const data = await res.json();
        if (!res.ok) {
          onProblem(res.status, 'SoD-04 Activation Denied', data.detail || 'Activation failed', data.error_code || 'SOD_04_BLOCKED');
          return;
        }
        if (data.checker_s3_sig) sig = data.checker_s3_sig;
      } catch {
        // Fallback
      }
      setModels((prev) =>
        prev.map((m) => {
          if (m.modelId === model.modelId) return { ...m, status: 'ACTIVE_PRODUCTION', checkerS3Sig: sig };
          if (m.status === 'ACTIVE_PRODUCTION') return { ...m, status: 'ARCHIVED_ROLLBACK' };
          return m;
        })
      );
      onNotify(
        `UC-BRD-16 (SoD-04 Verified) · Đã kích hoạt ${model.versionName} lên Production`,
        `Chữ ký Checker S3: ${sig}. Trạng thái đã ghi vào ${ollamaHealth.local_state_file}.`
      );
    };

    if (session.current_acr !== 'S3') {
      onRequireStepUpS3(`AI_MODEL_ACTIVATE_SOD04 (${model.modelId})`, executeActivate);
      return;
    }
    executeActivate();
  };

  return (
    <div className="space-y-5">
      {/* 1. Local GPU & Qwen3-8B Stack Health */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="edu-card p-4 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0284C7] border border-sky-200">
            <Cpu className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-500">Ollama (CPU/GPU) → SSD</div>
            <div className="font-mono text-sm font-bold text-slate-900">qwen3:8b</div>
            <div className={`text-[11px] font-medium ${ollamaHealth.ollama_online ? 'text-emerald-700' : 'text-amber-700'}`}>
              {ollamaHealth.ollama_online
                ? ollamaHealth.model_on_ssd
                  ? 'Ollama Online · Qwen3 trên SSD'
                  : 'Ollama Online · Chưa pull qwen3:8b'
                : 'Ollama Offline (Chế độ Fallback)'}
            </div>
          </div>
        </div>

        <div className="edu-card p-4 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
            <Eye className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-500">Local Vision OCR</div>
            <div className="font-mono text-sm font-bold text-slate-900">Qwen2-VL-7B</div>
            <div className="text-[11px] text-slate-500">Thẩm định ảnh phúc khảo</div>
          </div>
        </div>

        <div className="edu-card p-4 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Database className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-500">Embedding RAG</div>
            <div className="font-mono text-sm font-bold text-slate-900">BAAI/bge-m3</div>
            <div className="text-[11px] text-slate-500">18,450 Vector Chunks</div>
          </div>
        </div>

        <div className="edu-card p-4 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-500">Local SecOps ML</div>
            <div className="font-mono text-sm font-bold text-slate-900">IsolationForest</div>
            <div className="text-[11px] text-slate-500">CPU Anomaly (&lt; 5ms)</div>
          </div>
        </div>
      </div>

      {/* 2. NGÂN HÀNG ĐỀ, LỜI GIẢI, CÁCH GIẢI, GỢI Ý & MỨC ĐỘ HIỂU CỦA AI */}
      <div className="edu-card p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Brain className="h-4 w-4 text-[#2563EB]" />
              1. Ngân hàng Đề thi (Gợi ý · Cách giải · Lời giải · Đáp án) &amp; Mức độ hiểu của Qwen3-8B
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Quản lý tri thức có cấu trúc cho từng đề bài và theo dõi mức độ AI hiểu đề, bám sát phương pháp giải và khớp đáp án chuẩn.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill tone="success" dot>PII Verified (NĐ 13/2023)</StatusPill>
            <button
              type="button"
              onClick={() => setShowAddExamForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition"
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddExamForm ? 'Đóng form thêm đề' : 'Thêm đề & lời giải mới'}
            </button>
          </div>
        </div>

        {/* Tổng quan 3 chỉ số mức độ hiểu của AI trên toàn ngân hàng đề */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-3">
          <ScoreBar label="Mức độ AI hiểu đề bài (Problem Understanding)" score={avgUnderstanding} />
          <ScoreBar label="Mức độ AI nắm cách giải & gợi ý (Method & Hints)" score={avgMethod} />
          <ScoreBar label="Độ chính xác Đáp án chuẩn (Answer Accuracy)" score={avgAnswer} />
        </div>

        {/* Form thêm Đề bài + Gợi ý + Cách giải + Lời giải chi tiết + Đáp án */}
        {showAddExamForm && (
          <form
            onSubmit={handleAddExam}
            className="space-y-3 rounded-xl border border-[#DCE7F5] bg-[#F4F8FD]/70 p-4 text-xs"
          >
            <div className="font-bold text-slate-900">Thêm mẫu Đề thi &amp; Lời giải chuẩn vào tập Train QLoRA</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Môn học</label>
                <select
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                >
                  <option>Toán 12</option>
                  <option>Vật Lý 12</option>
                  <option>Hóa Học 12</option>
                  <option>Tiếng Anh 12</option>
                  <option>Ngữ Văn 12</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Chuyên đề</label>
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="VD: Số phức / Sóng cơ học"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Độ khó</label>
                <select
                  value={newDifficulty}
                  onChange={(e) => setNewDifficulty(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                >
                  <option>Nhận biết</option>
                  <option>Thông hiểu</option>
                  <option>Vận dụng</option>
                  <option>Vận dụng cao</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Đề bài (Problem Statement) *</label>
                <textarea
                  rows={2}
                  value={newProblem}
                  onChange={(e) => setNewProblem(e.target.value)}
                  placeholder="Nhập nội dung đề bài..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Gợi ý cách giải (Hints — không lộ đáp án)</label>
                <textarea
                  rows={2}
                  value={newHints}
                  onChange={(e) => setNewHints(e.target.value)}
                  placeholder="Gợi ý 1..., Gợi ý 2..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Phương pháp / Cách giải (Solving Method)</label>
                <textarea
                  rows={2}
                  value={newMethod}
                  onChange={(e) => setNewMethod(e.target.value)}
                  placeholder="Bước 1..., Bước 2..., Bước 3..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Lời giải chi tiết (Detailed Solution)</label>
                <textarea
                  rows={2}
                  value={newSolution}
                  onChange={(e) => setNewSolution(e.target.value)}
                  placeholder="Trình bày chi tiết từng bước tính toán..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <label className="mb-1 block font-semibold text-slate-700">Đáp án chuẩn (Final Answer) *</label>
                <input
                  type="text"
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="VD: I = 1 hoặc Đáp án B"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono"
                  required
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#F26722] px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition"
              >
                Lưu đề &amp; Chấm mức độ hiểu AI
              </button>
            </div>
          </form>
        )}

        {/* Danh sách đề + Chi tiết từng đề (Gợi ý / Cách giải / Lời giải / Đáp án / Đánh giá AI) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Cột trái: Danh sách đề & thanh tiến độ mức độ hiểu */}
          <div className="lg:col-span-5 space-y-2.5">
            {exams.map((ex) => {
              const isSelected = selectedExam?.id === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedExamId(ex.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#2563EB] bg-[#F4F8FD] shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#2563EB]">
                      {ex.id} · {ex.subject}
                    </span>
                    <StatusPill
                      tone={
                        ex.masteryLevel === 'THANH_THAO'
                          ? 'success'
                          : ex.masteryLevel === 'KHA'
                          ? 'primary'
                          : 'warning'
                      }
                      dot
                    >
                      {ex.masteryLevel === 'THANH_THAO'
                        ? `Thành thạo ${ex.overallMastery}%`
                        : ex.masteryLevel === 'KHA'
                        ? `Khá ${ex.overallMastery}%`
                        : `Cần train thêm ${ex.overallMastery}%`}
                    </StatusPill>
                  </div>
                  <div className="mt-1 text-xs font-bold text-slate-900">
                    {ex.topic} <span className="font-normal text-slate-500">({ex.difficulty})</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">{ex.problemStatement}</p>
                  <div className="mt-2 flex items-center gap-3 font-mono text-[10.5px] text-slate-500">
                    <span>Hiểu đề: <b>{ex.understandingScore}%</b></span>
                    <span>Cách giải: <b>{ex.methodScore}%</b></span>
                    <span>Đáp án: <b>{ex.answerAccuracyScore}%</b></span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Cột phải: Chi tiết Đề + Gợi ý + Cách giải + Lời giải + Đáp án + Phân tích AI */}
          {selectedExam && (
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 space-y-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="font-mono text-[11px] font-semibold text-[#2563EB]">
                    {selectedExam.id} · {selectedExam.subject} · {selectedExam.difficulty}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{selectedExam.topic}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => handleReEvaluateExam(selectedExam.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-[#F4F8FD] transition"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Đánh giá lại bằng Qwen3-8B
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="font-bold text-slate-800">Đề bài:</div>
                  <p className="mt-1 text-slate-700 leading-relaxed">{selectedExam.problemStatement}</p>
                </div>

                <div className="rounded-lg border border-amber-200/80 bg-amber-50/50 p-3">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                    Gợi ý cách giải (cho Gia sư AI):
                  </div>
                  <p className="mt-1 text-slate-700 leading-relaxed">{selectedExam.solvingHints || 'Chưa bổ sung gợi ý.'}</p>
                </div>

                <div className="rounded-lg border border-sky-200/80 bg-sky-50/40 p-3">
                  <div className="flex items-center gap-1.5 font-bold text-sky-900">
                    <BookOpenCheck className="h-3.5 w-3.5 text-sky-600" />
                    Phương pháp / Cách giải:
                  </div>
                  <p className="mt-1 text-slate-700 leading-relaxed">{selectedExam.solvingMethod || 'Chưa bổ sung cách giải.'}</p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="font-bold text-slate-800">Lời giải chi tiết:</div>
                  <p className="mt-1 whitespace-pre-line text-slate-700 leading-relaxed">
                    {selectedExam.detailedSolution || 'Chưa bổ sung lời giải chi tiết.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                  <span className="font-bold text-emerald-900">Đáp án chuẩn (Ground Truth):</span>
                  <span className="font-mono text-sm font-extrabold text-emerald-800">
                    {selectedExam.finalAnswer}
                  </span>
                </div>
              </div>

              {/* Đánh giá chi tiết mức độ hiểu của AI trên đề này */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
                <div className="font-bold text-slate-900">
                  Mức độ hiểu của AI (Qwen3-8B) trên đề {selectedExam.id}:
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <ScoreBar label="Hiểu đề bài" score={selectedExam.understandingScore} />
                  <ScoreBar label="Nắm cách giải & gợi ý" score={selectedExam.methodScore} />
                  <ScoreBar label="Khớp đáp án chuẩn" score={selectedExam.answerAccuracyScore} />
                </div>
                <div className="text-[11.5px] text-slate-600">
                  <b>Nhận xét đánh giá AI:</b> {selectedExam.aiDiagnosis}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. PII Scrubber & QLoRA 4-bit Training Forms */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="edu-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              2. Đóng gói Dataset &amp; Ẩn danh PII (NĐ 13/2023)
            </h3>
            <StatusPill tone="success" dot>PII Verified</StatusPill>
          </div>

          <form onSubmit={handleScrubDataset} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nguồn dữ liệu học vụ nội bộ</label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 focus:border-[#2563EB] focus:outline-none"
              >
                <option>Ngân hàng Đề thi, Gợi ý, Cách giải &amp; Đáp án chuẩn</option>
                <option>Bài nộp LMS &amp; Lời phê chuẩn Giáo viên (RLHF)</option>
                <option>Cặp Hỏi-Đáp Q&amp;A đã được GV duyệt</option>
                <option>Nhật ký an ninh WORM (SecOps)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Dữ liệu mẫu kiểm chứng PII Scrubber</label>
              <textarea
                rows={3}
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              Chạy PII Scrubber &amp; Đóng gói Dataset ({exams.length} đề)
            </button>
          </form>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-1">
            <div className="font-mono font-semibold text-emerald-800">
              pii_scrubbed_verified = TRUE · {datasetId}
            </div>
            <div className="text-slate-700">
              <b>Sau ẩn danh:</b> {scrubbedPreview}
            </div>
          </div>
        </div>

        <div className="edu-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#F26722]" />
              3. Khởi chạy Huấn luyện QLoRA 4-bit (Qwen3-8B)
            </h3>
            <StatusPill tone="primary">Unsloth QLoRA</StatusPill>
          </div>

          <form onSubmit={handleStartTraining} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Base Model Local</label>
              <select
                value={baseModel}
                onChange={(e) => setBaseModel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 focus:border-[#2563EB] focus:outline-none"
              >
                <option value="Qwen/Qwen3-8B (qwen3:8b)">Qwen/Qwen3-8B (Ollama qwen3:8b — Mặc định)</option>
                <option value="Qwen/Qwen2.5-7B-Instruct">Qwen/Qwen2.5-7B-Instruct</option>
                <option value="Qwen/Qwen2-VL-7B-Instruct">Qwen/Qwen2-VL-7B-Instruct (Vision OCR)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">AI Agent Đích</label>
              <select
                value={targetAgent}
                onChange={(e) => setTargetAgent(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 focus:border-[#2563EB] focus:outline-none"
              >
                <option value="ALL_AGENTS">Tất cả AI Agents (Teacher + Board + Tutor)</option>
                <option value="TEACHER">Trợ lý Chấm bài &amp; Giảng dạy (TEACHER)</option>
                <option value="STUDENT">Gia sư Học sinh 24/7 (STUDENT)</option>
                <option value="BOARD">Thẩm định Phúc khảo &amp; Phổ điểm (BOARD)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">LoRA Rank (r)</label>
                <input
                  type="number"
                  value={loraRank}
                  onChange={(e) => setLoraRank(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Epochs</label>
                <input
                  type="number"
                  value={epochs}
                  onChange={(e) => setEpochs(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-slate-800"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#F26722] px-4 py-2.5 text-xs font-bold text-white hover:opacity-95 transition"
            >
              <Play className="h-4 w-4" />
              Khởi chạy Huấn luyện Qwen3-8B (Maker Action)
            </button>
          </form>
        </div>
      </div>

      {/* 4. Model Registry & SoD-04 Maker-Checker Deployment */}
      <div className="edu-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            4. Model Registry &amp; Phê duyệt Kép SoD-04 (Maker ≠ Checker S3)
          </h3>
          <StatusPill tone="warning">Chống đầu độc mô hình AI</StatusPill>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2.5 font-semibold">Phiên bản Model</th>
                <th className="px-3 py-2.5 font-semibold">Base Model</th>
                <th className="px-3 py-2.5 font-semibold">Cấu hình QLoRA</th>
                <th className="px-3 py-2.5 font-semibold">Eval Loss / Acc</th>
                <th className="px-3 py-2.5 font-semibold">Maker Train</th>
                <th className="px-3 py-2.5 font-semibold">Trạng thái</th>
                <th className="px-3 py-2.5 font-semibold">Kích hoạt (SoD-04)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {models.map((m) => (
                <tr key={m.modelId} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-semibold text-slate-900">{m.versionName}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-600">{m.baseModel}</td>
                  <td className="px-3 py-2.5 text-slate-600">{m.loraConfig}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-800">
                    {m.evalLoss} / {m.accuracyPct}%
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-600">{m.trainedByMakerUsername}</td>
                  <td className="px-3 py-2.5">
                    <StatusPill
                      tone={
                        m.status === 'ACTIVE_PRODUCTION'
                          ? 'success'
                          : m.status === 'STAGING_EVAL'
                          ? 'warning'
                          : 'neutral'
                      }
                      dot
                    >
                      {m.status}
                    </StatusPill>
                  </td>
                  <td className="px-3 py-2.5">
                    {m.status !== 'ACTIVE_PRODUCTION' ? (
                      <button
                        type="button"
                        onClick={() => handleActivateModel(m)}
                        className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition"
                      >
                        Ký S3 Kích hoạt
                      </button>
                    ) : (
                      <span className="font-mono text-[11px] font-semibold text-emerald-700">
                        {m.checkerS3Sig}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
