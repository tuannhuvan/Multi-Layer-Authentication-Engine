package vn.edu.authshield.secure.ai;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.nio.ByteBuffer;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Semaphore;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.Flow;

/** Server-side Ollama adapter. No database, credentials, tools, or authorization delegated to AI. */
@Service
public class QwenGateway {
    private static final int MAX_RESPONSE_BYTES = 131072;
    private static final String SYSTEM = "Bạn là trợ lý học tập AuthShield. Trả lời bằng tiếng Việt. "
        + "Chỉ tư vấn học tập và cách sử dụng ứng dụng. Bạn không có quyền truy cập dữ liệu học sinh, "
        + "mật khẩu, mã TOTP hay thay đổi quyền. Không tự nhận đã thực hiện thao tác trong hệ thống. "
        + "Không yêu cầu người dùng cung cấp mật khẩu, OTP hoặc thông tin cá nhân.";
    private final URI endpoint;
    private final String model;
    private final Duration timeout;
    private final ObjectMapper mapper = new ObjectMapper();
    private final HttpClient client;
    private final Semaphore capacity = new Semaphore(2);

    public QwenGateway(
        @Value("${authshield.qwen.base-url:http://127.0.0.1:11434}") String baseUrl,
        @Value("${authshield.qwen.model:qwen3:0.6b}") String model,
        @Value("${authshield.qwen.timeout-seconds:45}") long timeoutSeconds
    ) {
        URI base = URI.create(baseUrl);
        if (!List.of("http", "https").contains(base.getScheme()) || base.getHost() == null
            || base.getUserInfo() != null || base.getQuery() != null || base.getFragment() != null
            || !(base.getPath().isEmpty() || base.getPath().equals("/"))) {
            throw new IllegalArgumentException("Qwen base URL must be an HTTP(S) origin without credentials or path");
        }
        if (!"https".equals(base.getScheme()) && !List.of("127.0.0.1", "localhost", "[::1]").contains(base.getHost())) {
            throw new IllegalArgumentException("Remote Qwen endpoints require HTTPS");
        }
        if (model == null || model.isBlank() || model.length() > 120 || timeoutSeconds < 1 || timeoutSeconds > 120) {
            throw new IllegalArgumentException("Invalid Qwen model or timeout");
        }
        this.endpoint = base.resolve("/api/chat");
        this.model = model;
        this.timeout = Duration.ofSeconds(timeoutSeconds);
        this.client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3))
            .followRedirects(HttpClient.Redirect.NEVER).build();
    }

    static void validateMessage(String message) {
        if (message == null || message.isBlank() || message.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tin nhắn phải có 1–2000 ký tự");
        }
    }

    public Answer chat(String message) {
        validateMessage(message);
        if (!capacity.tryAcquire()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "AI đang bận; vui lòng thử lại");
        }
        try {
            var payload = Map.of("model", model, "stream", false, "think", false,
                "messages", List.of(Map.of("role", "system", "content", SYSTEM),
                    Map.of("role", "user", "content", "Câu hỏi: " + message + "\nTrả lời:")),
                "options", Map.of("num_predict", 768, "temperature", 0));
            var request = HttpRequest.newBuilder(endpoint).timeout(timeout)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(payload), StandardCharsets.UTF_8)).build();
            var response = client.send(request, info -> new LimitedBodySubscriber());
            if (response.statusCode() != 200 || response.body().length > MAX_RESPONSE_BYTES) {
                throw unavailable();
            }
            var json = mapper.readTree(response.body());
            var content = json.path("message").path("content");
            if (!content.isString() || content.asString().isBlank() || !json.path("done").asBoolean()) {
                throw unavailable();
            }
            return new Answer(content.asString(), model);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } catch (Exception ex) {
            // Do not leak upstream body, internal network information, or user prompt into errors/logs.
            throw unavailable();
        } finally {
            capacity.release();
        }
    }

    private ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
            "Qwen3 chưa sẵn sàng. Kiểm tra Ollama và model đã cấu hình; không có câu trả lời giả lập.");
    }

    public record Answer(String reply, String model) {}

    private static final class LimitedBodySubscriber implements HttpResponse.BodySubscriber<byte[]> {
        private final HttpResponse.BodySubscriber<byte[]> delegate = HttpResponse.BodySubscribers.ofByteArray();
        private Flow.Subscription subscription;
        private long received;
        private boolean failed;
        public CompletionStage<byte[]> getBody() { return delegate.getBody(); }
        public void onSubscribe(Flow.Subscription value) { subscription = value; delegate.onSubscribe(value); }
        public void onNext(List<ByteBuffer> buffers) {
            if (failed) return;
            for (var buffer : buffers) received += buffer.remaining();
            if (received > MAX_RESPONSE_BYTES) {
                failed = true;
                subscription.cancel();
                delegate.onError(new IllegalStateException("Qwen response exceeds configured limit"));
            } else delegate.onNext(buffers);
        }
        public void onError(Throwable error) { delegate.onError(error); }
        public void onComplete() { if (!failed) delegate.onComplete(); }
    }
}
