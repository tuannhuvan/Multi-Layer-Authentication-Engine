package org.example.demomultilayerauthenticationengine.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * CLEAN-02 / SEC-05: Contract-First DTOs (snake_case matching api/openapi.yaml API-002)
 * & ND-13/2023/ND-CP PII Masking utilities.
 */
public final class ApiDtos {

    private ApiDtos() {}

    public static String maskIdentityNumber(String raw) {
        if (raw == null || raw.isBlank()) {
            return "****";
        }
        String trimmed = raw.trim();
        if (trimmed.length() <= 6) {
            return "****";
        }
        return trimmed.substring(0, 4) + "****" + trimmed.substring(trimmed.length() - 4);
    }

    public static String maskPhone(String raw) {
        if (raw == null || raw.isBlank()) {
            return "***";
        }
        String trimmed = raw.trim();
        if (trimmed.contains("*")) {
            return trimmed;
        }
        if (trimmed.length() <= 6) {
            return "***";
        }
        return trimmed.substring(0, 3) + "***" + trimmed.substring(trimmed.length() - 4);
    }

    public static String maskAddress(String raw) {
        if (raw == null || raw.isBlank()) {
            return "***";
        }
        int commaIdx = raw.indexOf(',');
        if (commaIdx > 0 && commaIdx + 1 < raw.length()) {
            return "***" + raw.substring(commaIdx);
        }
        return "Đã ẩn số nhà theo NĐ 13/2023/NĐ-CP";
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AuthSessionResponse(
            @JsonProperty("ok") boolean ok,
            @JsonProperty("user_id") String userId,
            @JsonProperty("username") String username,
            @JsonProperty("full_name") String fullName,
            @JsonProperty("roles") List<String> roles,
            @JsonProperty("active_scope") String activeScope,
            @JsonProperty("current_acr") String currentAcr,
            @JsonProperty("assigned_classes") List<String> assignedClasses,
            @JsonProperty("homeroom_class") String homeroomClass,
            @JsonProperty("teacher_type") String teacherType,
            @JsonProperty("login_portal") String loginPortal,
            @JsonProperty("linked_student_code") String linkedStudentCode,
            @JsonProperty("access_token") String accessToken
    ) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record MaskedUserProfileResponse(
            @JsonProperty("user_id") String userId,
            @JsonProperty("username") String username,
            @JsonProperty("full_name") String fullName,
            @JsonProperty("code") String code,
            @JsonProperty("roles") List<String> roles,
            @JsonProperty("active_scope") String activeScope,
            @JsonProperty("current_acr") String currentAcr,
            @JsonProperty("login_portal") String loginPortal,
            @JsonProperty("linked_student_code") String linkedStudentCode,
            @JsonProperty("dob") String dob,
            @JsonProperty("gender") String gender,
            @JsonProperty("masked_address") String maskedAddress,
            @JsonProperty("masked_telephone") String maskedTelephone,
            @JsonProperty("masked_identity_number") String maskedIdentityNumber,
            @JsonProperty("date_issue") String dateIssue,
            @JsonProperty("place_issue") String placeIssue,
            @JsonProperty("program") String program,
            @JsonProperty("campus") String campus,
            @JsonProperty("badges") List<String> badges
    ) {}

    public record StepUpResponse(
            @JsonProperty("ok") boolean ok,
            @JsonProperty("current_acr") String currentAcr,
            @JsonProperty("s3_signature") String s3Signature,
            @JsonProperty("step_up_s3_expires_at") String stepUpS3ExpiresAt,
            @JsonProperty("access_token") String accessToken
    ) {}
}
