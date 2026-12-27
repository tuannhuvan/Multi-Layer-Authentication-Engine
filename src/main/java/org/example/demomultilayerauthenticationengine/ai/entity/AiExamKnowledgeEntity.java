package org.example.demomultilayerauthenticationengine.ai.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "ai_exam_knowledge_items")
public class AiExamKnowledgeEntity {

    @Id
    @Column(name = "id", length = 64)
    private String id;

    @Column(name = "exam_set_id", length = 64)
    private String examSetId;

    @Column(name = "question_number")
    private Integer questionNumber;

    @Column(name = "subject", nullable = false, length = 100)
    private String subject;

    @Column(name = "topic", nullable = false, length = 200)
    private String topic;

    @Column(name = "difficulty", length = 60)
    private String difficulty;

    @Column(name = "question_type", length = 40)
    private String questionType;

    @Column(name = "options_json", columnDefinition = "TEXT")
    private String optionsJson;

    @Column(name = "problem_statement", columnDefinition = "TEXT", nullable = false)
    private String problemStatement;

    @Column(name = "solving_hints", columnDefinition = "TEXT")
    private String solvingHints;

    @Column(name = "solving_method", columnDefinition = "TEXT")
    private String solvingMethod;

    @Column(name = "detailed_solution", columnDefinition = "TEXT")
    private String detailedSolution;

    @Column(name = "final_answer", length = 255)
    private String finalAnswer;

    @Column(name = "common_mistake", columnDefinition = "TEXT")
    private String commonMistake;

    @Column(name = "pii_scrubbed", nullable = false)
    private boolean piiScrubbed;

    @Column(name = "understanding_score")
    private int understandingScore;

    @Column(name = "method_score")
    private int methodScore;

    @Column(name = "answer_accuracy_score")
    private int answerAccuracyScore;

    @Column(name = "overall_mastery")
    private int overallMastery;

    @Column(name = "mastery_level", length = 40)
    private String masteryLevel;

    @Column(name = "ai_diagnosis", columnDefinition = "TEXT")
    private String aiDiagnosis;

    @Column(name = "included_in_training", nullable = false)
    private boolean includedInTraining;

    public AiExamKnowledgeEntity() {}

    public AiExamKnowledgeEntity(String id, String subject, String topic, String difficulty,
                                 String questionType, String optionsJson, String problemStatement,
                                 String solvingHints, String solvingMethod, String detailedSolution,
                                 String finalAnswer, String commonMistake, boolean piiScrubbed,
                                 int understandingScore, int methodScore, int answerAccuracyScore,
                                 int overallMastery, String masteryLevel, String aiDiagnosis,
                                 boolean includedInTraining) {
        this.id = id;
        this.subject = subject;
        this.topic = topic;
        this.difficulty = difficulty;
        this.questionType = questionType;
        this.optionsJson = optionsJson;
        this.problemStatement = problemStatement;
        this.solvingHints = solvingHints;
        this.solvingMethod = solvingMethod;
        this.detailedSolution = detailedSolution;
        this.finalAnswer = finalAnswer;
        this.commonMistake = commonMistake;
        this.piiScrubbed = piiScrubbed;
        this.understandingScore = understandingScore;
        this.methodScore = methodScore;
        this.answerAccuracyScore = answerAccuracyScore;
        this.overallMastery = overallMastery;
        this.masteryLevel = masteryLevel;
        this.aiDiagnosis = aiDiagnosis;
        this.includedInTraining = includedInTraining;
    }

    public String getId() { return id; }
    public String getExamSetId() { return examSetId; }
    public void setExamSetId(String examSetId) { this.examSetId = examSetId; }
    public Integer getQuestionNumber() { return questionNumber; }
    public void setQuestionNumber(Integer questionNumber) { this.questionNumber = questionNumber; }
    public String getSubject() { return subject; }
    public String getTopic() { return topic; }
    public String getDifficulty() { return difficulty; }
    public String getQuestionType() { return questionType; }
    public String getOptionsJson() { return optionsJson; }
    public String getProblemStatement() { return problemStatement; }
    public String getSolvingHints() { return solvingHints; }
    public String getSolvingMethod() { return solvingMethod; }
    public String getDetailedSolution() { return detailedSolution; }
    public String getFinalAnswer() { return finalAnswer; }
    public String getCommonMistake() { return commonMistake; }
    public boolean isPiiScrubbed() { return piiScrubbed; }
    public int getUnderstandingScore() { return understandingScore; }
    public void setUnderstandingScore(int understandingScore) { this.understandingScore = understandingScore; }
    public int getMethodScore() { return methodScore; }
    public void setMethodScore(int methodScore) { this.methodScore = methodScore; }
    public int getAnswerAccuracyScore() { return answerAccuracyScore; }
    public void setAnswerAccuracyScore(int answerAccuracyScore) { this.answerAccuracyScore = answerAccuracyScore; }
    public int getOverallMastery() { return overallMastery; }
    public void setOverallMastery(int overallMastery) { this.overallMastery = overallMastery; }
    public String getMasteryLevel() { return masteryLevel; }
    public void setMasteryLevel(String masteryLevel) { this.masteryLevel = masteryLevel; }
    public String getAiDiagnosis() { return aiDiagnosis; }
    public void setAiDiagnosis(String aiDiagnosis) { this.aiDiagnosis = aiDiagnosis; }
    public boolean isIncludedInTraining() { return includedInTraining; }
}
