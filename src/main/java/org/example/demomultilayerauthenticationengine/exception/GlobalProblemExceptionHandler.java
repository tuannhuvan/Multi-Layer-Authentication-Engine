package org.example.demomultilayerauthenticationengine.exception;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.net.URI;
import java.util.Locale;
import java.util.Map;

/**
 * SEC-10 / CLEAN-02: Centralized RFC 9457 ProblemDetail Exception Handler.
 * Always emits Content-Type: application/problem+json with clean 12-hex traceId and never leaks stack traces.
 */
@RestControllerAdvice(basePackages = "org.example.demomultilayerauthenticationengine.mocker")
public class GlobalProblemExceptionHandler {

    public static ResponseEntity<ProblemDetail> buildProblemResponse(
            int status, String title, String detail, String errorCode, Map<String, Object> extraProps) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatusCode.valueOf(status), detail);
        pd.setType(URI.create("https://authshield.edu.vn/errors/" + errorCode.toLowerCase(Locale.ROOT)));
        pd.setTitle(title);
        pd.setProperty("error_code", errorCode);
        pd.setProperty("traceId", AuthShieldException.newTraceId());
        if (extraProps != null) {
            extraProps.forEach(pd::setProperty);
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PROBLEM_JSON);
        if (extraProps != null && extraProps.containsKey("retry_after_seconds")) {
            headers.set(HttpHeaders.RETRY_AFTER, String.valueOf(extraProps.get("retry_after_seconds")));
        }
        return new ResponseEntity<>(pd, headers, HttpStatusCode.valueOf(status));
    }

    @ExceptionHandler(AuthShieldException.class)
    public ResponseEntity<ProblemDetail> handleAuthShieldException(AuthShieldException ex) {
        return buildProblemResponse(
                ex.getStatus(),
                ex.getTitle(),
                ex.getMessage(),
                ex.getErrorCode(),
                ex.getExtensions()
        );
    }

    @ExceptionHandler({
            HttpMessageNotReadableException.class,
            MethodArgumentNotValidException.class,
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class,
            IllegalArgumentException.class,
            ClassCastException.class
    })
    public ResponseEntity<ProblemDetail> handleBadRequest(Exception ex) {
        return buildProblemResponse(
                400,
                "Invalid Request Payload",
                "Dữ liệu đầu vào không hợp lệ hoặc sai định dạng hợp đồng API.",
                "INVALID_REQUEST_PAYLOAD",
                null
        );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
        return buildProblemResponse(
                500,
                "Internal Server Error",
                "Đã xảy ra lỗi hệ thống nội bộ. Vui lòng tra cứu theo mã traceId.",
                "INTERNAL_SERVER_ERROR",
                null
        );
    }
}
