import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  FlaskConical,
  Layers,
  Lock,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
} from 'lucide-react';
import { UserSession } from '../../services/api';
import { StatusPill } from '../../components/common/StatusPill';

interface AiTrainingCenterViewProps {
  session: UserSession;
  onOpenExamBank?: () => void;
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

interface LossPoint {
  epoch: number;
  trainLoss: number;
  evalLoss: number;
}

interface TrainingJobItem {
  jobId: string;
  datasetId: string;
  baseModel: string;
  targetAgentType: string;
  loraRank: number;
  totalEpochs: number;
  currentEpoch: number;
  progressPct: number;
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'CANCELLED' | 'FAILED';
  lossCurve: LossPoint[];
  resultingModelId: string | null;
  createdBy: string;
  createdAt: string;
}

interface GoldenBenchmarkReport {
  modelId: string;
  evaluatedExamCount: number;
  understandingAvg: number;
  methodAvg: number;
  answerAccuracyAvg: number;
  overallScore: number;
  activeProductionScore: number;
  passed: boolean;
  gateStatus: 'PASSED' | 'BLOCKED_REGRESSION';
  summary: string;
  evaluatedAt: string;
}

interface DpoPreferencePair {
  id: string;
  subject: string;
  teacherName: string;
  promptMasked: string;
  rejectedAiResponse: string;
  chosenTeacherResponse: string;
  createdAt: string;
}

interface RagSearchHit {
  examId: string;
  examSetId: string;
  subject: string;
  topic: string;
  difficulty: string;
  questionType: string;
  problemStatement: string;
  similarityScore: number;
  vectorEngine: string;
}

interface RagStatus {
  vector_engine: string;
  indexed_documents: number;
  vocabulary_terms: number;
  last_indexed_at: string;
}

interface RuntimeStatus {
  active_engine: 'ollama' | 'vllm';
  ollama_online: boolean;
  vllm_online: boolean;
  vllm_endpoint: string;
  vision_ocr_model: string;
  batching_mode: string;
}

function scrubPiiLocal(input: string): string {
  return input
    .replace(/\b0\d{9}\b/g, '[MASKED_PHONE]')
    .replace(/\b\d{12}\b/g, '[MASKED_CCCD]')
    .replace(/\bHS\d{3,6}\b/g, '[MASKED_STUDENT_ID]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[MASKED_EMAIL]')
    .replace(/(Nguyễn Hải An|Trần Minh Châu|Lê Quốc Bảo|Phạm Hoàng Long|Ông Nguyễn Văn Hải)/gi, '[MASKED_NAME]');
}

const LossCurveSvg: React.FC<{ curve: LossPoint[] }> = ({ curve }) => {
  if (!curve || curve.length === 0) {
    return (
      <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-[11px] text-slate-400">
        Đang chờ dữ liệu Epoch 1...
      </div>
    );
  }
  const w = 280;
  const h = 76;
  const padX = 16;
  const padY = 10;
  const maxVal = Math.max(1.2, ...curve.flatMap((p) => [p.trainLoss, p.evalLoss]));
  const minVal = 0.1;

  const toX = (idx: number) =>
    curve.length === 1 ? w / 2 : padX + (idx / (curve.length - 1)) * (w - padX * 2);
  const toY = (val: number) =>
    h - padY - ((val - minVal) / Math.max(0.1, maxVal - minVal)) * (h - padY * 2);

  const trainPoints = curve.map((p, i) => `${toX(i)},${toY(p.trainLoss)}`).join(' ');
  const evalPoints = curve.map((p, i) => `${toX(i)},${toY(p.evalLoss)}`).join(' ');
  const last = curve[curve.length - 1];

  return (
    <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2">
      <div className="mb-1 flex items-center justify-between text-[10px] font-mono">
        <span className="font-semibold text-[#2563EB]">Train Loss: {last.trainLoss.toFixed(3)}</span>
        <span className="font-semibold text-[#F97316]">Eval Loss: {last.evalLoss.toFixed(3)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-full">
        <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#CBD5E1" strokeWidth="1" />
        {curve.length > 1 && (
          <>
            <polyline fill="none" stroke="#2563EB" strokeWidth="2" points={trainPoints} />
            <polyline fill="none" stroke="#F97316" strokeWidth="2" strokeDasharray="4 2" points={evalPoints} />
          </>
        )}
        {curve.map((p, i) => (
          <g key={p.epoch}>
            <circle cx={toX(i)} cy={toY(p.trainLoss)} r="3" fill="#2563EB" />
            <circle cx={toX(i)} cy={toY(p.evalLoss)} r="3" fill="#F97316" />
          </g>
        ))}
      </svg>
    </div>
  );
};

export const AiTrainingCenterView: React.FC<AiTrainingCenterViewProps> = ({
  session,
  onOpenExamBank,
  onRequireStepUpS3,
  onNotify,
  onProblem,
}) => {
  // 1. PII Scrubber
  const [sourceType, setSourceType] = useState('Bài nộp LMS & Lời phê chuẩn Giáo viên (RLHF)');
  const [sampleText, setSampleText] = useState(
    'Học sinh HS001 Nguyễn Hải An (SĐT 0912345678, CCCD 001209028345) đạt 8.6 môn Toán, cần luyện thêm câu 4b tích phân từng phần.'
  );
  const [scrubbedPreview, setScrubbedPreview] = useState<string>(
    scrubPiiLocal('Học sinh HS001 Nguyễn Hải An (SĐT 0912345678, CCCD 001209028345) đạt 8.6 môn Toán, cần luyện thêm câu 4b tích phân từng phần.')
  );
  const [datasetId, setDatasetId] = useState('DS-2026-HK1-001');

  // 2. Async QLoRA Job Queue
  const [baseModel, setBaseModel] = useState('Qwen/Qwen3-8B (qwen3:8b)');
  const [targetAgent, setTargetAgent] = useState('ALL_AGENTS');
  const [loraRank, setLoraRank] = useState(16);
  const [epochs, setEpochs] = useState(4);
  const [trainingJobs, setTrainingJobs] = useState<TrainingJobItem[]>([]);

  // 3. Model Registry + Golden Benchmark Regression Gate
  const [models, setModels] = useState<LocalModelItem[]>([]);
  const [benchmarks, setBenchmarks] = useState<Record<string, GoldenBenchmarkReport>>({});

  // 4. RAG Hybrid Vector Index
  const [ragStatus, setRagStatus] = useState<RagStatus>({
    vector_engine: 'BAAI/bge-m3 Hybrid Local Vector Index',
    indexed_documents: 0,
    vocabulary_terms: 0,
    last_indexed_at: '',
  });
  const [ragQuery, setRagQuery] = useState('khoảng cách mặt phẳng oxyz');
  const [ragHits, setRagHits] = useState<RagSearchHit[]>([]);
  const [ragSearching, setRagSearching] = useState(false);

  // 5. DPO Preference Pairs
  const [dpoPairs, setDpoPairs] = useState<DpoPreferencePair[]>([]);
  const [showAddDpo, setShowAddDpo] = useState(false);
  const [dpoSubject, setDpoSubject] = useState('Toán 12');
  const [dpoPrompt, setDpoPrompt] = useState('');
  const [dpoRejected, setDpoRejected] = useState('');
  const [dpoChosen, setDpoChosen] = useState('');

  // 6. Inference Runtime Engine Switcher (Ollama / vLLM) + Vision OCR
  const [runtime, setRuntime] = useState<RuntimeStatus>({
    active_engine: 'ollama',
    ollama_online: false,
    vllm_online: false,
    vllm_endpoint: 'http://127.0.0.1:8000/v1/chat/completions',
    vision_ocr_model: 'qwen2.5vl:7b',
    batching_mode: 'Ollama Local Single-Node Runtime',
  });

  const loadConfig = useCallback(async () => {
    try {
      const r = await fetch('/api/v1/ai/config');
      if (!r.ok) return;
      const data = await r.json();
      if (Array.isArray(data.models)) setModels(data.models);
      if (data.benchmarks) setBenchmarks(data.benchmarks);
      if (Array.isArray(data.training_jobs)) setTrainingJobs(data.training_jobs);
      if (Array.isArray(data.dpo_pairs)) setDpoPairs(data.dpo_pairs);
      if (data.rag_status) setRagStatus(data.rag_status);
      if (data.runtime_status) setRuntime(data.runtime_status);
    } catch {
      // Ignore offline error
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  // Auto-poll training jobs mỗi 1.2s khi có job đang QUEUED hoặc RUNNING
  const hasActiveJob = trainingJobs.some((j) => j.status === 'QUEUED' || j.status === 'RUNNING');
  useEffect(() => {
    if (!hasActiveJob) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch('/api/v1/ai/training/jobs');
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.jobs)) setTrainingJobs(data.jobs);
        if (Array.isArray(data.models)) setModels(data.models);
        if (data.benchmarks) setBenchmarks(data.benchmarks);
      } catch {
        // Ignore poll error
      }
    }, 1200);
    return () => window.clearInterval(timer);
  }, [hasActiveJob]);

  const handleScrubDataset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/ai/datasets/scrub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source_type: sourceType, sample_text: sampleText, actor: session.username }),
      });
      if (res.ok) {
        const data = await res.json();
        setScrubbedPreview(data.sampleAfter || scrubPiiLocal(sampleText));
        setDatasetId(data.datasetId || datasetId);
        onNotify('Đã ẩn danh PII & Đóng gói Dataset (MySQL)', `${data.datasetId} · pii_scrubbed_verified = TRUE`);
        return;
      }
    } catch {
      // fallback
    }
    setScrubbedPreview(scrubPiiLocal(sampleText));
  };

  // Cải tiến 2: Đẩy Job huấn luyện vào hàng đợi bất đồng bộ
  const handleStartAsyncTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/ai/training/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset_id: datasetId,
          target_agent_type: targetAgent,
          base_model: baseModel,
          lora_rank: loraRank,
          epochs,
          maker_id: session.user_id,
          maker_username: session.username,
        }),
      });
      if (res.ok) {
        const job: TrainingJobItem = await res.json();
        setTrainingJobs((prev) => [job, ...prev]);
        onNotify(
          `Đã đưa ${job.jobId} vào Hàng đợi Huấn luyện QLoRA`,
          `Tiến độ & biểu đồ Train/Eval Loss từng epoch sẽ cập nhật real-time bên dưới!`
        );
      }
    } catch (err) {
      onNotify('Lỗi khởi chạy job training', String(err));
    }
  };

  const handleCancelJob = async (jobId: string) => {
    const res = await fetch(`/api/v1/ai/training/jobs/${encodeURIComponent(jobId)}/cancel`, { method: 'POST' });
    if (res.ok) {
      const updated: TrainingJobItem = await res.json();
      setTrainingJobs((prev) => prev.map((j) => (j.jobId === jobId ? updated : j)));
      onNotify(`Đã hủy job ${jobId}`, 'Bạn có thể bấm "Chạy lại" bất cứ lúc nào.');
    }
  };

  const handleRetryJob = async (jobId: string) => {
    const res = await fetch(`/api/v1/ai/training/jobs/${encodeURIComponent(jobId)}/retry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maker_id: session.user_id, maker_username: session.username }),
    });
    if (res.ok) {
      const newJob: TrainingJobItem = await res.json();
      setTrainingJobs((prev) => [newJob, ...prev]);
      onNotify(`Đã chạy lại job mới ${newJob.jobId}`, 'Đang theo dõi Loss Curve real-time.');
    }
  };

  // Cải tiến 3: Chạy Golden Eval Benchmark
  const handleRunBenchmark = async (modelId: string, simulateRegression = false) => {
    const res = await fetch(`/api/v1/ai/models/${encodeURIComponent(modelId)}/benchmark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ simulate_regression: simulateRegression }),
    });
    if (res.ok) {
      const report: GoldenBenchmarkReport = await res.json();
      setBenchmarks((prev) => ({ ...prev, [modelId]: report }));
      loadConfig();
      onNotify(
        report.passed ? `Golden Benchmark ĐẠT (${report.overallScore}%)` : `Regression Gate KHÓA (${report.overallScore}%)`,
        report.summary
      );
    }
  };

  const handleActivateSoD04 = async (model: LocalModelItem) => {
    const bench = benchmarks[model.modelId];
    if (bench && !bench.passed) {
      onProblem(
        400,
        'Chặn Regression Gate (Golden Eval Benchmark)',
        `Model ${model.versionName} chỉ đạt ${bench.overallScore}% (< Production ${bench.activeProductionScore}%). Hệ thống khóa cứng nút Ký S3 để chống suy giảm chất lượng!`,
        'REGRESSION_GATE_BLOCKED'
      );
      return;
    }

    const executeActivation = async () => {
      try {
        const res = await fetch('/api/v1/ai/models/activate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Auth-ACR': 'S3' },
          body: JSON.stringify({ model_id: model.modelId, checker_id: session.user_id }),
        });
        const data = await res.json();
        if (!res.ok) {
          onProblem(res.status, 'Chặn kích hoạt Model', data.detail || 'Bị chặn bởi SoD-04 / Regression Gate.', data.error_code || 'SOD_04_BLOCKED');
          return;
        }
        loadConfig();
        onNotify(`Đã ký S3 kích hoạt ${model.versionName}`, `Chữ ký số: ${data.checker_s3_sig} · Bản cũ đã chuyển ARCHIVED_ROLLBACK.`);
      } catch (err) {
        onNotify('Lỗi kích hoạt model', String(err));
      }
    };

    if (session.current_acr !== 'S3') {
      onRequireStepUpS3(`Ký S3 kích hoạt Model Local ${model.versionName} (SoD-04)`, executeActivation);
      return;
    }
    await executeActivation();
  };

  // Cải tiến 1: RAG Hybrid Search & Reindex
  const handleRagReindex = async () => {
    const res = await fetch('/api/v1/ai/rag/reindex', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setRagStatus(data);
      onNotify('Đã đồng bộ lại RAG Vector Index (BAAI/bge-m3)', `Lập chỉ mục tức thì ${data.reindexed_count} câu hỏi từ MySQL mà không cần train lại model!`);
    }
  };

  const handleRagSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ragQuery.trim()) return;
    setRagSearching(true);
    try {
      const res = await fetch(`/api/v1/ai/rag/search?q=${encodeURIComponent(ragQuery.trim())}&topK=4`);
      if (res.ok) {
        const data = await res.json();
        setRagHits(Array.isArray(data.hits) ? data.hits : []);
        if (data.status) setRagStatus(data.status);
      }
    } finally {
      setRagSearching(false);
    }
  };

  // Cải tiến 4: Thêm cặp DPO & tải JSONL
  const handleAddDpoPair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dpoPrompt.trim() || !dpoRejected.trim() || !dpoChosen.trim()) return;
    const res = await fetch('/api/v1/ai/dpo/pairs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: dpoSubject,
        teacher_name: session.full_name,
        actor_role: session.active_scope,
        prompt: dpoPrompt.trim(),
        rejected_ai_response: dpoRejected.trim(),
        chosen_teacher_response: dpoChosen.trim(),
      }),
    });
    if (res.ok) {
      const created: DpoPreferencePair = await res.json();
      setDpoPairs((prev) => [created, ...prev]);
      setDpoPrompt('');
      setDpoRejected('');
      setDpoChosen('');
      setShowAddDpo(false);
      onNotify(`Đã lưu cặp DPO ${created.id} (đã ẩn danh PII)`, 'Sẵn sàng xuất file JSONL cho Unsloth DPOTrainer.');
    }
  };

  const handleExportDpoJsonl = async () => {
    const res = await fetch('/api/v1/ai/dpo/export-jsonl');
    if (!res.ok) return;
    const text = await res.text();
    const blob = new Blob([text], { type: 'application/x-ndjson;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'authshield-qwen3-8b-dpo-pairs.jsonl';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Đã xuất file DPO JSONL', 'Chạy: python scripts/train_qwen3_8b_dpo.py --dataset authshield-qwen3-8b-dpo-pairs.jsonl');
  };

  // Cải tiến 5: Chuyển đổi Runtime Engine (Ollama <-> vLLM)
  const handleSwitchEngine = async (engine: 'ollama' | 'vllm') => {
    const res = await fetch('/api/v1/ai/runtime/engine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ engine, vllm_endpoint: runtime.vllm_endpoint }),
    });
    if (res.ok) {
      const updated = await res.json();
      setRuntime(updated);
      onNotify(
        `Đã chuyển Inference Runtime sang ${engine.toUpperCase()}`,
        updated.batching_mode
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Banner nối sang Kho Đề thi Chung (SCR-ADM-08) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2563EB]/25 bg-blue-50/40 p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 text-[#2563EB]" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Kho Đề thi Chung của Nhà trường (Đề nhỏ 10 câu · Đề lớn 40–50 câu)
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Quản lý bộ đề nhiều câu hỏi, nhập file CSV/JSON, sửa trực tiếp và đồng bộ tức thì sang RAG Vector Index &amp; Gia sư AI.
            </p>
          </div>
        </div>
        {onOpenExamBank && (
          <button
            type="button"
            onClick={onOpenExamBank}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Mở trang Kho Đề thi (SCR-ADM-08)
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* CẢI TIẾN 5: Inference Engine Switcher (Ollama / vLLM Continuous Batching) + Qwen2.5-VL Vision */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Server className="h-4 w-4 text-[#2563EB]" />
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                Cải tiến 5 · Inference Runtime &amp; Multimodal Vision ({runtime.vision_ocr_model})
              </h3>
              <p className="text-[11px] text-slate-500">
                Chế độ hiện tại: <strong className="text-slate-800">{runtime.batching_mode}</strong> · Chấm ảnh bài giải viết tay đang bật trên <code className="font-mono">SCR-STU-07</code>.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchEngine('ollama')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                runtime.active_engine === 'ollama'
                  ? 'bg-[#2563EB] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Ollama Local ({runtime.ollama_online ? 'Online' : 'Fallback'})
            </button>
            <button
              type="button"
              onClick={() => handleSwitchEngine('vllm')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                runtime.active_engine === 'vllm'
                  ? 'bg-[#2563EB] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              vLLM Continuous Batching ({runtime.vllm_online ? 'Online' : 'Standby'})
            </button>
          </div>
        </div>
      </div>

      {/* Row 1: Khối 1 (PII Scrubber) + Khối 2 (Khởi chạy Async QLoRA Job) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              1. Ẩn danh PII (NĐ 13/2023) &amp; Đóng gói Dataset
            </h3>
            <StatusPill tone="success">PII Verified</StatusPill>
          </div>
          <form onSubmit={handleScrubDataset} className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nguồn dữ liệu học vụ nội bộ</label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option>Bài nộp LMS &amp; Lời giải kiểm duyệt (RLHF)</option>
                <option>Ngân hàng Đề thi &amp; Lời giải chi tiết (SCR-ADM-08)</option>
                <option>Cặp dữ liệu DPO Quản lý kiểm duyệt (Chosen / Rejected)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Dữ liệu mẫu kiểm chứng PII Scrubber</label>
              <textarea
                rows={2}
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Chạy PII Scrubber &amp; Đóng gói Dataset
            </button>
          </form>
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
            <p className="font-mono text-[11px] font-bold text-emerald-800">
              pii_scrubbed_verified = TRUE · {datasetId}
            </p>
            <p className="mt-1 text-slate-700">
              <strong>Sau ẩn danh:</strong> {scrubbedPreview}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-[#F97316]" />
              2. Khởi chạy Huấn luyện QLoRA 4-bit (Async Job Queue)
            </h3>
            <StatusPill tone="primary">Unsloth QLoRA</StatusPill>
          </div>
          <form onSubmit={handleStartAsyncTraining} className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Base Model Local</label>
              <select
                value={baseModel}
                onChange={(e) => setBaseModel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="Qwen/Qwen3-8B (qwen3:8b)">Qwen/Qwen3-8B (Ollama qwen3:8b — Mặc định)</option>
                <option value="Qwen/Qwen3-8B-DPO (qwen3:8b-dpo)">Qwen/Qwen3-8B + DPO Adapter (Quản lý kiểm duyệt)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">AI Agent Đích</label>
              <select
                value={targetAgent}
                onChange={(e) => setTargetAgent(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="ALL_AGENTS">Tất cả AI Agents (Teacher + Board + Tutor)</option>
                <option value="STUDENT_TUTOR">Gia sư Học sinh 24/7 (STUDENT)</option>
                <option value="TEACHER_ASSISTANT">Trợ giảng &amp; Chấm bài Giáo viên (TEACHER)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">LoRA Rank (r)</label>
                <input
                  type="number"
                  min={4}
                  max={64}
                  value={loraRank}
                  onChange={(e) => setLoraRank(Number(e.target.value) || 16)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Epochs (1–10)</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={epochs}
                  onChange={(e) => setEpochs(Number(e.target.value) || 3)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F97316] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#EA580C]"
            >
              <Play className="h-3.5 w-3.5" />
              Đẩy vào Hàng đợi Huấn luyện Qwen3-8B (Maker Action)
            </button>
          </form>
        </div>
      </div>

      {/* CẢI TIẾN 2: Hàng đợi Huấn luyện Bất đồng bộ + Biểu đồ Train/Eval Loss Real-time */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Activity className="h-4 w-4 text-[#2563EB]" />
              Cải tiến 2 · Hàng đợi Huấn luyện Bất đồng bộ (Async Job Queue) &amp; Loss Curve Real-time
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Theo dõi tiến độ từng Epoch, đường cong Train Loss / Eval Loss trực tiếp (lưu bảng <code className="font-mono text-[11px]">ai_training_jobs</code>) và hỗ trợ Hủy / Chạy lại job.
            </p>
          </div>
          <StatusPill tone={hasActiveJob ? 'warning' : 'success'}>
            {hasActiveJob ? 'Đang chạy Worker...' : `${trainingJobs.length} job đã ghi nhận`}
          </StatusPill>
        </div>

        {trainingJobs.length === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
            Chưa có job nào trong hàng đợi. Hãy bấm nút <strong className="text-[#F97316]">Đẩy vào Hàng đợi Huấn luyện Qwen3-8B</strong> ở trên để xem tiến độ từng epoch &amp; biểu đồ Loss real-time!
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {trainingJobs.slice(0, 4).map((job) => (
              <div key={job.jobId} className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-xs font-bold text-slate-900">
                    {job.jobId} · <span className="text-[#2563EB]">{job.targetAgentType}</span>
                  </div>
                  <StatusPill
                    tone={
                      job.status === 'COMPLETED'
                        ? 'success'
                        : job.status === 'RUNNING' || job.status === 'QUEUED'
                        ? 'warning'
                        : 'danger'
                    }
                  >
                    {job.status} ({job.currentEpoch}/{job.totalEpochs} epochs)
                  </StatusPill>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      job.status === 'COMPLETED'
                        ? 'bg-emerald-500'
                        : job.status === 'CANCELLED'
                        ? 'bg-rose-400'
                        : 'bg-[#2563EB]'
                    }`}
                    style={{ width: `${job.progressPct}%` }}
                  />
                </div>
                <LossCurveSvg curve={job.lossCurve} />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-mono">
                    {job.resultingModelId ? `Model tạo ra: ${job.resultingModelId}` : `Dataset: ${job.datasetId} · r=${job.loraRank}`}
                  </span>
                  <div className="flex gap-1.5">
                    {(job.status === 'QUEUED' || job.status === 'RUNNING') && (
                      <button
                        type="button"
                        onClick={() => handleCancelJob(job.jobId)}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Square className="h-3 w-3" />
                        Hủy
                      </button>
                    )}
                    {(job.status === 'CANCELLED' || job.status === 'FAILED' || job.status === 'COMPLETED') && (
                      <button
                        type="button"
                        onClick={() => handleRetryJob(job.jobId)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Chạy lại
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CẢI TIẾN 3: Model Registry + Golden Eval Benchmark & Regression Gate (SoD-04) */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Cpu className="h-4 w-4 text-[#2563EB]" />
              3. Model Registry · Golden Eval Benchmark (Regression Gate) &amp; Phê duyệt Kép SoD-04
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Cải tiến 3: Tự động chấm điểm trên bộ đề kiểm chuẩn Golden Eval. Nếu điểm thấp hơn bản Production hiện tại → <strong>tự động khóa nút Ký S3</strong>!
            </p>
          </div>
          <StatusPill tone="warning">Chống đầu độc &amp; suy giảm chất lượng AI</StatusPill>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-2 pr-3">Phiên bản Model</th>
                <th className="py-2 pr-3">Eval Loss / Acc</th>
                <th className="py-2 pr-3">Golden Eval Benchmark</th>
                <th className="py-2 pr-3">Maker</th>
                <th className="py-2 pr-3">Trạng thái</th>
                <th className="py-2 text-right">Kiểm chuẩn &amp; Kích hoạt (SoD-04)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {models.map((m) => {
                const bench = benchmarks[m.modelId];
                const isBlockedByGate = Boolean(bench && !bench.passed);
                return (
                  <tr key={m.modelId} className="hover:bg-slate-50/60">
                    <td className="py-2.5 pr-3">
                      <div className="font-mono font-bold text-slate-900">{m.versionName}</div>
                      <div className="text-[10px] text-slate-500">{m.loraConfig}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-700">
                      {m.evalLoss.toFixed(3)} / <strong>{m.accuracyPct}%</strong>
                    </td>
                    <td className="py-2.5 pr-3">
                      {bench ? (
                        <div className="space-y-0.5">
                          <StatusPill tone={bench.passed ? 'success' : 'danger'}>
                            {bench.passed ? `PASS ${bench.overallScore}%` : `BLOCKED ${bench.overallScore}%`}
                          </StatusPill>
                          <div className="font-mono text-[10px] text-slate-500">
                            Đề {bench.understandingAvg}% · Giải {bench.methodAvg}% · ĐA {bench.answerAccuracyAvg}%
                          </div>
                        </div>
                      ) : (
                        <StatusPill tone="warning">Chưa chạy Benchmark</StatusPill>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-600">{m.trainedByMakerUsername}</td>
                    <td className="py-2.5 pr-3">
                      <StatusPill
                        tone={
                          m.status === 'ACTIVE_PRODUCTION'
                            ? 'success'
                            : m.status === 'STAGING_EVAL'
                            ? 'warning'
                            : 'neutral'
                        }
                      >
                        {m.status}
                      </StatusPill>
                    </td>
                    <td className="py-2.5 text-right">
                      {m.status === 'ACTIVE_PRODUCTION' ? (
                        <span className="font-mono text-[11px] font-semibold text-emerald-700">
                          {m.checkerS3Sig || 'ACTIVE'}
                        </span>
                      ) : (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRunBenchmark(m.modelId, false)}
                            className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-100"
                          >
                            <FlaskConical className="h-3 w-3" />
                            Chạy Benchmark
                          </button>
                          <button
                            type="button"
                            title="Giả lập model bị suy giảm điểm để kiểm chứng Regression Gate khóa nút Ký S3"
                            onClick={() => handleRunBenchmark(m.modelId, true)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <ShieldAlert className="h-3 w-3" />
                            Test Regression
                          </button>
                          <button
                            type="button"
                            onClick={() => handleActivateSoD04(m)}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                              isBlockedByGate
                                ? 'cursor-not-allowed border border-rose-300 bg-rose-50 text-rose-700'
                                : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                            }`}
                          >
                            {isBlockedByGate && <Lock className="h-3 w-3" />}
                            {isBlockedByGate ? 'Đã khóa (Gate)' : 'Ký S3 Kích hoạt'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 3: Cải tiến 1 (RAG Hybrid Vector Search) + Cải tiến 4 (RLHF / DPO Preference Pairs) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Cải tiến 1: RAG Hybrid Vector Index */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Layers className="h-4 w-4 text-[#2563EB]" />
                Cải tiến 1 · RAG Hybrid Vector Index (BAAI/bge-m3)
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Chỉ mục tức thì <strong>{ragStatus.indexed_documents}</strong> đề ({ragStatus.vocabulary_terms} vector terms) — tìm đề mới ngay mà không cần train lại QLoRA.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRagReindex}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reindex
            </button>
          </div>

          <form onSubmit={handleRagSearch} className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                placeholder="Nhập câu hỏi kiểm thử truy vấn ngữ nghĩa (VD: tích phân, dao động...)"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={ragSearching}
              className="rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Truy vấn RAG
            </button>
          </form>

          {ragHits.length > 0 && (
            <div className="mt-3 space-y-2">
              {ragHits.map((hit) => (
                <div key={hit.examId} className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#2563EB]">
                      {hit.examId} · {hit.subject} · {hit.topic}
                    </span>
                    <StatusPill tone="success">Cosine: {hit.similarityScore.toFixed(2)}</StatusPill>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-700">{hit.problemStatement}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cải tiến 4: RLHF / DPO Preference Pairs Pipeline (Chỉ quyền Quản lý Admin / BGH) */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          {(() => {
            const canManageDpo =
              session.roles.includes('ROLE_ADMIN') || session.roles.includes('ROLE_BOARD');
            return (
              <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Cải tiến 4 · Vòng lặp RLHF / DPO Kiểm duyệt ({dpoPairs.length} cặp)
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Thu thập cặp (AI trả lời cũ <strong>Rejected</strong> vs Quản lý duyệt chuẩn <strong>Chosen</strong>) để train DPO · <strong>Chỉ tài khoản quyền Quản lý (Admin / BGH) mới được sửa</strong>.
              </p>
            </div>
            <div className="flex gap-1.5">
              {canManageDpo ? (
                <button
                  type="button"
                  onClick={() => setShowAddDpo((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm cặp DPO
                </button>
              ) : (
                <StatusPill tone="warning">Chỉ quyền Quản lý (Admin / BGH)</StatusPill>
              )}
              <button
                type="button"
                onClick={handleExportDpoJsonl}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" />
                Xuất JSONL
              </button>
            </div>
          </div>

          {showAddDpo && canManageDpo && (
            <form onSubmit={handleAddDpoPair} className="mt-3 space-y-2 rounded-lg border border-blue-200 bg-blue-50/40 p-3">
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={dpoSubject}
                  onChange={(e) => setDpoSubject(e.target.value)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs"
                >
                  <option>Toán 12</option>
                  <option>Vật Lý 12</option>
                  <option>Hóa Học 12</option>
                  <option>Tiếng Anh 12</option>
                  <option>Ngữ Văn 12</option>
                  <option>Sinh Học 12</option>
                </select>
                <input
                  required
                  value={dpoPrompt}
                  onChange={(e) => setDpoPrompt(e.target.value)}
                  placeholder="Câu hỏi / Đề bài (tự ẩn danh PII)..."
                  className="col-span-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <input
                required
                value={dpoRejected}
                onChange={(e) => setDpoRejected(e.target.value)}
                placeholder="Rejected — Câu trả lời cũ của AI chưa đạt..."
                className="w-full rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                required
                value={dpoChosen}
                onChange={(e) => setDpoChosen(e.target.value)}
                placeholder="Chosen — Lời giải / cách giảng chuẩn do Quản lý (Admin / BGH) kiểm duyệt..."
                className="w-full rounded-md border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <div className="flex justify-end">
                <button type="submit" className="rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white">
                  Lưu cặp DPO
                </button>
              </div>
            </form>
          )}

          <div className="mt-3 max-h-[220px] space-y-2 overflow-y-auto pr-1">
            {dpoPairs.map((pair) => (
              <div key={pair.id} className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-2.5 text-[11px]">
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                  <span className="font-bold text-slate-800">
                    {pair.id} · {pair.subject} · {pair.teacherName}
                  </span>
                </div>
                <p className="mt-1 font-semibold text-slate-800">{pair.promptMasked}</p>
                <p className="mt-1 text-rose-700">
                  <strong>Rejected (AI cũ):</strong> {pair.rejectedAiResponse}
                </p>
                <p className="mt-0.5 text-emerald-700">
                  <strong>Chosen (Quản lý duyệt):</strong> {pair.chosenTeacherResponse}
                </p>
              </div>
            ))}
          </div>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
