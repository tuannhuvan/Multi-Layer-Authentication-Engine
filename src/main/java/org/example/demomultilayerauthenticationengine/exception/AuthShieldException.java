package org.example.demomultilayerauthenticationengine.exception;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Domain & Security Exception mapped 1:1 to RFC 9457 ProblemDetail.
 */
public class AuthShieldException extends RuntimeException {

    private final int status;
    private final String title;
    private final String errorCode;
    private final Map<String, Object> extensions;

    public AuthShieldException(int status, String title, String detail, String errorCode) {
        this(status, title, detail, errorCode, Map.of());
    }

    public AuthShieldException(int status, String title, String detail, String errorCode, Map<String, Object> extensions) {
        super(detail);
        this.status = status;
        this.title = title;
        this.errorCode = errorCode;
        this.extensions = extensions == null ? Map.of() : Map.copyOf(extensions);
    }

    public int getStatus() {
        return status;
    }

    public String getTitle() {
        return title;
    }

    public String getErrorCode() {
        return errorCode;
    }

    public Map<String, Object> getExtensions() {
        return extensions;
    }

    public static String newTraceId() {
        return "tr-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toLowerCase(Locale.ROOT);
    }
}
