package org.example.demomultilayerauthenticationengine.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "ai.qwen")
public class Qwen3ConfigProperties {
    private String provider = "ollama";
    private String inferenceEngine = "ollama"; // ollama | vllm
    private String endpoint = "http://localhost:11434/api/chat";
    private String vllmEndpoint = "http://127.0.0.1:8000/v1/chat/completions";
    private String model = "qwen3:8b";
    private String baseModelId = "Qwen/Qwen3-8B";
    private String embeddingModel = "BAAI/bge-m3";
    private String visionOcrModel = "qwen2.5vl:7b";
    private String secopsModel = "IsolationForest-v1.4";
    private int loraRank = 16;
    private int loraAlpha = 32;
    private int loraEpochs = 3;
    private double vramBudgetGb = 16.0;
    private double temperature = 0.3;

    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getInferenceEngine() { return inferenceEngine; }
    public void setInferenceEngine(String inferenceEngine) { this.inferenceEngine = inferenceEngine; }
    public String getEndpoint() { return endpoint; }
    public void setEndpoint(String endpoint) { this.endpoint = endpoint; }
    public String getVllmEndpoint() { return vllmEndpoint; }
    public void setVllmEndpoint(String vllmEndpoint) { this.vllmEndpoint = vllmEndpoint; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public String getBaseModelId() { return baseModelId; }
    public void setBaseModelId(String baseModelId) { this.baseModelId = baseModelId; }
    public String getEmbeddingModel() { return embeddingModel; }
    public void setEmbeddingModel(String embeddingModel) { this.embeddingModel = embeddingModel; }
    public String getVisionOcrModel() { return visionOcrModel; }
    public void setVisionOcrModel(String visionOcrModel) { this.visionOcrModel = visionOcrModel; }
    public String getSecopsModel() { return secopsModel; }
    public void setSecopsModel(String secopsModel) { this.secopsModel = secopsModel; }
    public int getLoraRank() { return loraRank; }
    public void setLoraRank(int loraRank) { this.loraRank = loraRank; }
    public int getLoraAlpha() { return loraAlpha; }
    public void setLoraAlpha(int loraAlpha) { this.loraAlpha = loraAlpha; }
    public int getLoraEpochs() { return loraEpochs; }
    public void setLoraEpochs(int loraEpochs) { this.loraEpochs = loraEpochs; }
    public double getVramBudgetGb() { return vramBudgetGb; }
    public void setVramBudgetGb(double vramBudgetGb) { this.vramBudgetGb = vramBudgetGb; }
    public double getTemperature() { return temperature; }
    public void setTemperature(double temperature) { this.temperature = temperature; }
}
