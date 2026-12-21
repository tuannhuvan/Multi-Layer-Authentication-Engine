#!/usr/bin/env python3
"""
AuthShield-LMS — Cải tiến 4: Direct Preference Optimization (DPO) Pipeline cho Qwen3-8B
Đọc cặp dữ liệu (prompt / chosen / rejected) đã ẩn danh PII xuất từ GET /api/v1/ai/dpo/export-jsonl
và tinh chỉnh adapter QLoRA 4-bit bằng Unsloth + TRL DPOTrainer.

Cách chạy:
  python scripts/train_qwen3_8b_dpo.py --dataset dpo_pairs.jsonl --output-dir ./outputs/qwen3-8b-dpo
"""
import argparse
import hashlib
import json
from pathlib import Path


def parse_args():
    parser = argparse.ArgumentParser(description="Train Qwen3-8B with DPO on Teacher Preference Pairs")
    parser.add_argument("--base-model", default="Qwen/Qwen3-8B", help="Base model or SFT QLoRA checkpoint")
    parser.add_argument("--dataset", required=True, help="Path to DPO JSONL (prompt, chosen, rejected)")
    parser.add_argument("--output-dir", default="outputs/qwen3-8b-dpo", help="Output adapter directory")
    parser.add_argument("--beta", type=float, default=0.1, help="DPO KL penalty beta")
    parser.add_argument("--epochs", type=int, default=2, help="Number of DPO epochs")
    parser.add_argument("--lora-rank", type=int, default=16, help="LoRA rank r")
    parser.add_argument("--dry-run", action="store_true", help="Validate JSONL schema without GPU")
    return parser.parse_args()


def validate_jsonl(dataset_path: Path):
    rows = []
    with dataset_path.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f, start=1):
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            for key in ("prompt", "chosen", "rejected"):
                if not obj.get(key):
                    raise ValueError(f"Line {idx} missing required DPO key '{key}'")
            rows.append(obj)
    return rows


def main():
    args = parse_args()
    ds_path = Path(args.dataset)
    if not ds_path.exists():
        raise FileNotFoundError(f"Không tìm thấy file DPO JSONL: {ds_path}")

    rows = validate_jsonl(ds_path)
    ds_sha = hashlib.sha256(ds_path.read_bytes()).hexdigest()
    print(f"[AuthShield DPO] Validated {len(rows)} preference pairs | SHA-256: {ds_sha[:16]}...")

    if args.dry_run:
        print("[AuthShield DPO] Dry-run PASS. Ready for GPU DPOTrainer execution.")
        return

    try:
        from datasets import Dataset
        from trl import DPOConfig, DPOTrainer
        from unsloth import FastLanguageModel, PatchDPOTrainer
    except ImportError as exc:
        raise RuntimeError(
            "Thiếu thư viện GPU (unsloth, trl, datasets). Cài đặt: pip install unsloth trl datasets"
        ) from exc

    PatchDPOTrainer()
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=args.base_model,
        max_seq_length=2048,
        load_in_4bit=True,
    )
    model = FastLanguageModel.get_peft_model(
        model,
        r=args.lora_rank,
        lora_alpha=args.lora_rank * 2,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
        use_gradient_checkpointing="unsloth",
    )

    train_dataset = Dataset.from_list(rows)
    trainer = DPOTrainer(
        model=model,
        ref_model=None,
        tokenizer=tokenizer,
        train_dataset=train_dataset,
        args=DPOConfig(
            output_dir=args.output_dir,
            beta=args.beta,
            num_train_epochs=args.epochs,
            per_device_train_batch_size=2,
            gradient_accumulation_steps=4,
            learning_rate=5e-6,
            logging_steps=1,
            fp16=True,
        ),
    )
    trainer.train()
    model.save_pretrained(args.output_dir)
    tokenizer.save_pretrained(args.output_dir)
    print(f"[AuthShield DPO] Hoàn tất lưu adapter DPO tại: {args.output_dir}")


if __name__ == "__main__":
    main()
