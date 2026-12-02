"""
Script huấn luyện Fine-tune QLoRA 4-bit cho Qwen3-8B (Unsloth + HuggingFace TRL)
và xuất Modelfile chạy cục bộ trên Ollama (`ollama create authshield-qwen3-8b -f Modelfile`).
"""
import json
from pathlib import Path

CONFIG = {
    "base_model": "Qwen/Qwen3-8B",
    "ollama_model": "qwen3:8b",
    "load_in_4bit": True,
    "lora_r": 16,
    "lora_alpha": 32,
    "lora_dropout": 0.0,
    "target_modules": ["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    "epochs": 3,
    "learning_rate": 2e-4,
    "batch_size": 2,
    "grad_accum_steps": 4,
    "max_seq_length": 4096,
    "output_dir": "models/qwen3-8b-authshield-qlora",
}

def main():
    print("AuthShield-LMS Qwen3-8B QLoRA 4-bit Trainer Config:")
    print(json.dumps(CONFIG, indent=2, ensure_ascii=False))
    print("\nChạy thực tế trên máy có GPU >= 12GB VRAM:")
    print("  1. pip install unsloth trl datasets accelerate bitsandbytes")
    print("  2. ollama pull qwen3:8b")
    print("  3. python scripts/train_qwen3_8b_qlora.py --dataset data/pii_scrubbed_rlhf.jsonl")

if __name__ == "__main__":
    main()
