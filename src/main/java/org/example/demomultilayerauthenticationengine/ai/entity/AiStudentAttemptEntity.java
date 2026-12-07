package org.example.demomultilayerauthenticationengine.ai.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "ai_student_attempt_history",
    indexes = {
        @Index(name = "idx_student_attempt_code", columnList = "student_code"),
        @Index(name = "idx_student_attempt_exam", columnList = "exam_id")
    }
)
public class AiStudentAttemptEntity {

    @Id
    @Column(name = "id", length = 64)
    private String id;

    @Column(name = "student_code", nullable = false, length = 40)
    private String studentCode;

    @Column(name = "exam_id", nullable = false, length = 64)
    private String examId;

    @Column(name = "subject", length = 100)
    private String subject;

    @Column(name = "topic", length = 200)
    private String topic;

    @Column(name = "question_type", length = 40)
    private String questionType;

    @Column(name = "problem_statement", columnDefinition = "TEXT")
    private String problemStatement;

    @Column(name = "student_answer", columnDefinition = "TEXT")
    private String studentAnswer;

    @Column(name = "correct_answer", length = 255)
    private String correctAnswer;

    @Column(name = "is_correct", nullable = false)
    private boolean correct;

    @Column(name = "ai_suggestion", columnDefinition = "TEXT")
    private String aiSuggestion;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public AiStudentAttemptEntity() {}

    public AiStudentAttemptEntity(String id, String studentCode, String examId, String subject,
                                  String topic, String questionType, String problemStatement,
                                  String studentAnswer, String correctAnswer, boolean correct,
                                  String aiSuggestion, String createdAt) {
        this.id = id;
        this.studentCode = studentCode;
        this.examId = examId;
        this.subject = subject;
        this.topic = topic;
        this.questionType = questionType;
        this.problemStatement = problemStatement;
        this.studentAnswer = studentAnswer;
        this.correctAnswer = correctAnswer;
        this.correct = correct;
        this.aiSuggestion = aiSuggestion;
        this.createdAt = createdAt;
    }

    public String getId() { return id; }
    public String getStudentCode() { return studentCode; }
    public String getExamId() { return examId; }
    public String getSubject() { return subject; }
    public String getTopic() { return topic; }
    public String getQuestionType() { return questionType; }
    public String getProblemStatement() { return problemStatement; }
    public String getStudentAnswer() { return studentAnswer; }
    public String getCorrectAnswer() { return correctAnswer; }
    public boolean isCorrect() { return correct; }
    public String getAiSuggestion() { return aiSuggestion; }
    public String getCreatedAt() { return createdAt; }
}
