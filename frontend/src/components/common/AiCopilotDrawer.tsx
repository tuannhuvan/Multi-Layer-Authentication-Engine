import React, { useEffect, useState } from 'react';
import { Bot, Send, ThumbsUp, X } from 'lucide-react';
import { ScreenCode, UserSession } from '../../services/api';

interface AiCopilotDrawerProps {
  session: UserSession;
  activeScreen: ScreenCode;
  onNotify: (title: string, detail: string) => void;
}

const ROLE_COPILOT_META: Record<
  string,
  { title: string; greeting: string; placeholder: string; chips: string[] }
> = {
  ADMIN: {
    title: 'Trợ lý MLOps & Bảo mật AI',
    greeting:
      'Chào Quản trị viên! Tôi có thể hỗ trợ kiểm tra trạng thái RAG Vector, luồng huấn luyện QLoRA/DPO, quy trình phê duyệt kép SoD-04 hoặc chẩn đoán sự cố hệ thống.',
    placeholder: 'Hỏi về Train AI, RAG, bảo mật S3...',
    chips: [
      'Tóm tắt quy trình Train QLoRA & DPO an toàn',
      'Giải thích cơ chế khóa SoD-04 & Regression Gate',
      'Cách tối ưu tốc độ suy luận khi nhiều học sinh học cùng lúc',
    ],
  },
  BOARD: {
    title: 'Cố vấn Điều hành Ban Giám hiệu',
    greeting:
      'Chào Ban Giám hiệu / Phó Hiệu trưởng! Tôi sẵn sàng hỗ trợ phân tích chất lượng ôn luyện toàn trường, đề xuất kế hoạch phụ đạo và rà soát ngân hàng đề.',
    placeholder: 'Hỏi về tình hình các lớp, kế hoạch ôn thi...',
    chips: [
      'Đề xuất kế hoạch nâng chất lượng ôn thi THPT cho khối 12',
      'Nên ưu tiên bổ sung ngân hàng đề môn nào trước?',
      'Tóm tắt điểm cần lưu ý trước khi ký duyệt S3',
    ],
  },
  TEACHER: {
    title: 'Trợ giảng AI Đồng hành Giáo viên',
    greeting:
      'Chào Thầy/Cô! Trợ giảng AI có thể giúp Thầy/Cô soạn nhanh câu hỏi trắc nghiệm/tự luận, viết lời phê học sinh tinh tế hoặc thiết kế tiết phụ đạo theo lỗ hổng của lớp.',
    placeholder: 'Nhờ soạn câu hỏi, viết nhận xét, lên giáo án...',
    chips: [
      'Soạn giúp tôi 2 câu trắc nghiệm khoảng cách Oxyz kèm gợi ý',
      'Viết mẫu lời phê động viên học sinh đạt 6.7 điểm Toán',
      'Gợi ý giáo án 1 tiết phụ đạo phần Dao động điều hòa',
    ],
  },
  PARENT: {
    title: 'Cố vấn Đồng hành Phụ huynh',
    greeting:
      'Chào Phụ huynh! Tôi sẵn sàng giải đáp tình hình học gần đây của con, tư vấn cách đồng hành tại nhà không gây áp lực và gợi ý khối thi phù hợp.',
    placeholder: 'Hỏi về cách kèm con học, tâm lý thi cử...',
    chips: [
      'Cách động viên con ôn thi lớp 12 mà không gây áp lực?',
      'Mỗi tối nên để con tự luyện Gia sư AI bao nhiêu phút?',
      'Nên chọn khối A01 hay D01 cho con dựa trên sở thích?',
    ],
  },
  STUDENT: {
    title: 'Thầy/Cô Gia sư AI 24/7',
    greeting:
      'Chào em! Ngoài giải bài tập, em cứ thoải mái hỏi thầy bản chất kiến thức, mẹo nhớ công thức, lộ trình ôn thi hay tâm sự khi thấy căng thẳng nhé 😊',
    placeholder: 'Hỏi thầy bất cứ điều gì về việc học...',
    chips: [
      'Thầy ơi tích phân dùng để làm gì ngoài đời?',
      'Mẹo nhớ nhanh công thức Vật Lý 12 không học vẹt',
      'Em thấy hơi áp lực thi cử, thầy cho em lời khuyên với',
    ],
  },
};

export const AiCopilotDrawer: React.FC<AiCopilotDrawerProps> = ({
  session,
  activeScreen,
  onNotify,
}) => {
  const isParent =
    session.username.startsWith('ph_') || session.full_name.toLowerCase().includes('phụ huynh');
  const effectiveScope = isParent ? 'PARENT' : session.active_scope;
  const meta = ROLE_COPILOT_META[effectiveScope] || ROLE_COPILOT_META.STUDENT;

  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    { role: 'assistant', text: meta.greeting },
  ]);

  // Reset lời chào đúng vai trò khi đổi tài khoản / góc làm việc
  useEffect(() => {
    setMessages([{ role: 'assistant', text: meta.greeting }]);
  }, [effectiveScope, session.username]);

  const sendPromptText = async (textToSend: string) => {
    const q = textToSend.trim();
    if (!q || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      const res = await fetch('/api/v1/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q,
          scope: effectiveScope,
          username: session.username,
          student_code: session.linked_student_code || 'HS001',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
        setLoading(false);
        return;
      }
    } catch {
      // Backend chưa sẵn sàng
    }

    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: 'Không kết nối được tới máy chủ Spring Boot (cổng 18080). Vui lòng kiểm tra server rồi thử lại nhé!',
      },
    ]);
    setLoading(false);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim();
    if (!q) return;
    setPrompt('');
    await sendPromptText(q);
  };

  const handleSaveRlhf = async () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.text || activeScreen;
    const lastAi = [...messages].reverse().find((m) => m.role === 'assistant')?.text || '';
    try {
      await fetch('/api/v1/ai/rlhf/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: session.username,
          scope: effectiveScope,
          prompt: lastUser,
          corrected_response: lastAi,
          useful: true,
        }),
      });
    } catch {
      // Ignore error
    }
    onNotify(
      'UC-25 · Đã lưu mẫu phản hồi RLHF vào MySQL (đã ẩn danh PII)',
      `Mẫu hội thoại tại ${activeScreen} đã lưu vào bảng ai_rlhf_feedback_logs cho kỳ huấn luyện QLoRA/DPO tiếp theo.`
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#1D4ED8]"
      >
        <Bot className="h-4 w-4" />
        <span>{meta.title}</span>
      </button>

      {open && (
        <div className="fixed bottom-16 right-5 z-50 flex h-[500px] w-[410px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-[#1E3A8A] px-4 py-3 text-white">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Bot className="h-4 w-4" />
                <span>{meta.title}</span>
              </div>
              <div className="text-[11px] text-sky-200">
                Vai trò: {effectiveScope} · {activeScreen}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto bg-slate-50 p-3.5 text-xs">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-xl px-3 py-2 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#2563EB] text-white'
                      : 'border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-[11px] italic text-slate-500">AI Local đang soạn phản hồi...</div>
            )}
          </div>

          <div className="space-y-2 border-t border-slate-200 bg-white p-3">
            <div className="flex flex-wrap gap-1">
              {meta.chips.map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={loading}
                  onClick={() => sendPromptText(c)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  {c}
                </button>
              ))}
            </div>
            <form onSubmit={sendMessage} className="flex gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={meta.placeholder}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#2563EB] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center rounded-lg bg-[#F26722] px-3 py-1.5 text-white hover:opacity-95 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
            <button
              type="button"
              onClick={handleSaveRlhf}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-[#2563EB]"
            >
              <ThumbsUp className="h-3 w-3" />
              Lưu mẫu phản hồi RLHF vào MySQL
            </button>
          </div>
        </div>
      )}
    </>
  );
};
