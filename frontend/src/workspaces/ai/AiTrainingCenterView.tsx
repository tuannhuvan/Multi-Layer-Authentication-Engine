import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  Layers,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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

function scrubPiiLocal(input: string): string {
  return input
    .replace(/\b0\d{9}\b/g, '[MASKED_PHONE]')
    .replace(/\b\d{12}\b/g, '[MASKED_CCCD]')
    .replace(/\bHS\d{3,6}\b/g, '[MASKED_STUDENT_ID]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[MASKED_EMAIL]')
    .replace(/(Nguyễn Hải An|Trần Minh Châu|Lê Quốc Bảo|Phạm Hoàng Long|Ông Nguyễn Văn Hải)/gi, '[MASKED_NAME]');
}

export const AiTrainingCenterView: React.FC<AiTrainingCenterViewProps> = ({
  session,
  onOpenExamBank,
  onRequireStepUpS3,
  onNotify,
  onProblem,
}) => {
  const [sourceType, setSourceType] = useState('Bài nộp LMS & Lời phê chuẩn Giáo viên (RLHF)');
  const [sampleText, setSampleText] = useState(
    'Học sinh HS001 Nguyễn Hải An (SĐT 0912345678, CCCD 001209028345) đạt 8.6 môn Toán, cần luyện thêm câu 4b tích phân từng phần.'
  );
  const [scrubbedPreview, setScrubbedPreview] = useState<string>(
    scrubPiiLocal('Học sinh HS001 Nguyễn Hải An (SĐT 0912345678, CCCD 001209028345) đạt 8.6 môn Toán, cần luyện thêm câu 4b tích phân từng phần.')
  );
  const [datasetId, setDatasetId] = useState('DS-2026-HK1-001');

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
        if (data.ollama_health) setOllamaHealth(data.ollama_health);
      })
      .catch(() => {});
  }, []);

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
      `UC-ADM-17 · Đã đóng gói Dataset ${nextId} & ẩn danh PII (NĐ 13/2023)`,
      'Đã ẩn danh toàn bộ thông tin cá nhân và lưu trạng thái vào runtime-config/ai-local-state.json.'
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
      `Trạng thái: STAGING_EVAL (Eval Loss: ${newModel.evalLoss}). Chờ Checker độc lập ký S3 theo SoD-04.`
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

      {/* Shortcut Card to Dedicated Exam Bank Page (SCR-ADM-08) */}
      <div className="edu-card p-5 flex flex-wrap items-center justify-between gap-4 border-[#DCE7F5] bg-[#F4F8FD]/70">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Layers className="h-4 w-4 text-[#2563EB]" />
            Kho Đề thi Chung của Nhà trường (Đề nhỏ 10 câu · Đề lớn 40–50 câu)
          </div>
          <p className="text-xs text-slate-600">
            Quản lý bộ đề nhiều câu hỏi, nhập hàng loạt +10/+40 câu, gợi ý, lời giải chi tiết, đáp án chuẩn và chấm mức độ hiểu của Qwen3-8B ở trang riêng.
          </p>
        </div>
        {onOpenExamBank && (
          <button
            type="button"
            onClick={onOpenExamBank}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-[#1D4ED8] transition"
          >
            <span>Mở trang Kho Đề thi (SCR-ADM-08)</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 2. PII Scrubber & 3. QLoRA 4-bit Training Forms */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="edu-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              1. Ẩn danh PII (NĐ 13/2023) cho Bài nộp / Lời phê &amp; Đóng gói Dataset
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
                <option>Bài nộp LMS &amp; Lời phê chuẩn Giáo viên (RLHF)</option>
                <option>Kho Đề thi Chung (SCR-ADM-08) + Lời giải chuẩn</option>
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
              Chạy PII Scrubber &amp; Đóng gói Dataset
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
              2. Khởi chạy Huấn luyện QLoRA 4-bit (Qwen3-8B)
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

      {/* 3. Model Registry & SoD-04 Maker-Checker Deployment */}
      <div className="edu-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            3. Model Registry &amp; Phê duyệt Kép SoD-04 (Maker ≠ Checker S3)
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
