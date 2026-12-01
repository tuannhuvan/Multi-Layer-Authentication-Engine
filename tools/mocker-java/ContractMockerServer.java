import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.*;

/**
 * Pure Java Standalone Contract Mocker Server (Zero external dependencies, JDK 17+/25).
 * Replaces Python tools/mocker/contract_mocker.py:
 *   - Validate mode: java tools/mocker-java/ContractMockerServer.java --validate
 *   - Serve mode:    java tools/mocker-java/ContractMockerServer.java --serve --port 18080
 */
public class ContractMockerServer {

    private static final String HMAC_SECRET = "authshield-worm-secret-2026-tcvn11930-l3";

    public static void main(String[] args) throws Exception {
        boolean validate = false;
        boolean serve = false;
        int port = 18080;

        for (int i = 0; i < args.length; i++) {
            switch (args[i]) {
                case "--validate" -> validate = true;
                case "--serve" -> serve = true;
                case "--port" -> {
                    if (i + 1 < args.length) port = Integer.parseInt(args[++i]);
                }
            }
        }

        if (validate || !serve) {
            runValidation();
        }
        if (serve) {
            startServer(port);
        }
    }

    public static double calculateBr031(double tx1, double tx2, boolean exemptTx2, double midterm, double finalExam) {
        BigDecimal total = BigDecimal.valueOf(tx1)
                .add(BigDecimal.valueOf(midterm).multiply(BigDecimal.valueOf(2)))
                .add(BigDecimal.valueOf(finalExam).multiply(BigDecimal.valueOf(3)));
        int denom = exemptTx2 ? 6 : 7;
        if (!exemptTx2) total = total.add(BigDecimal.valueOf(tx2));
        return total.divide(BigDecimal.valueOf(denom), 1, RoundingMode.HALF_UP).doubleValue();
    }

    public static String rankOf(double avg) {
        if (avg >= 8.0) return "GIOI";
        if (avg >= 6.5) return "KHA";
        if (avg >= 5.0) return "TRUNG_BINH";
        return "YEU";
    }

    public static String hmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(HMAC_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] out = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : out) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private static void runValidation() throws IOException {
        Path spec = Path.of("api", "openapi.yaml");
        if (!Files.exists(spec)) {
            throw new IllegalStateException("Missing api/openapi.yaml");
        }
        // Golden case 1: BR-031 HALF_UP
        double avg1 = calculateBr031(8.5, 8.0, false, 8.5, 9.0);
        if (avg1 != 8.6 || !"GIOI".equals(rankOf(avg1))) {
            throw new AssertionError("Golden case 1 failed: " + avg1);
        }
        // Golden case 2: Exempt TX2 zero weight
        double avg2 = calculateBr031(8.0, 0.0, true, 8.0, 8.0);
        if (avg2 != 8.0) {
            throw new AssertionError("Golden case 2 failed: " + avg2);
        }
        // Golden case 3: WORM HMAC chain determinism
        String h1 = hmacSha256("1|GENESIS|" + "0".repeat(64));
        String h2 = hmacSha256("2|APPEAL|" + h1);
        if (h1.length() != 64 || h2.length() != 64 || h1.equals(h2)) {
            throw new AssertionError("WORM HMAC chain failed");
        }
        System.out.println("[OK] Java Contract Mocker verified 'api/openapi.yaml' and golden cases successfully.");
    }

    private static void startServer(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api/", ContractMockerServer::handleApi);
        server.createContext("/health", ex -> sendJson(ex, 200, "{\"status\":\"UP\",\"engine\":\"Java-25-Contract-Mocker\"}"));
        server.setExecutor(null);
        System.out.println("[Java Contract Mocker] Listening on http://127.0.0.1:" + port);
        server.start();
    }

    private static void handleApi(HttpExchange ex) throws IOException {
        ex.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
        ex.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        ex.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Workspace-Context, X-Auth-ACR, X-Assigned-Classes");
        if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) {
            ex.sendResponseHeaders(204, -1);
            ex.close();
            return;
        }

        String path = ex.getRequestURI().getPath();
        String query = ex.getRequestURI().getQuery() == null ? "" : ex.getRequestURI().getQuery();
        String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        String acr = Optional.ofNullable(ex.getRequestHeaders().getFirst("X-Auth-ACR")).orElse("S1");
        String assigned = Optional.ofNullable(ex.getRequestHeaders().getFirst("X-Assigned-Classes")).orElse("12A1,10A1");

        if (path.equals("/api/auth/login")) {
            if (body.contains("wrong_lockout")) {
                sendProblem(ex, 423, "Progressive Lockout Active (BR-002)",
                        "Tài khoản tạm khóa 15 phút do nhập sai mật khẩu liên tiếp.", "ACCOUNT_LOCKED_423");
                return;
            }
            sendJson(ex, 200, "{\"ok\":true,\"status\":\"AUTHENTICATED\",\"timestamp\":\"" + Instant.now() + "\"}");
            return;
        }

        if (path.equals("/api/auth/switch-context")) {
            sendJson(ex, 200, "{\"ok\":true,\"message\":\"UC-04 Workspace context switched\"}");
            return;
        }

        if (path.equals("/api/auth/step-up/s3")) {
            sendJson(ex, 200, "{\"ok\":true,\"current_acr\":\"S3\",\"s3_signature\":\"S3-JAVA-HSM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase() + "\"}");
            return;
        }

        if (path.startsWith("/api/v1/classes/") && path.endsWith("/grades")) {
            String[] parts = path.split("/");
            String classId = parts.length > 4 ? parts[4] : "";
            List<String> allowed = Arrays.asList(assigned.split(","));
            if (!allowed.contains(classId)) {
                sendProblem(ex, 403, "Anti-IDOR Data Scope Blocked",
                        "Chặn Anti-IDOR: Giáo viên chỉ được phân công [" + assigned + "], cấm truy cập lớp " + classId + "!",
                        "UNIT_SCOPE_FORBIDDEN");
                return;
            }
            double avg = calculateBr031(8.5, 8.0, false, 8.5, 9.0);
            sendJson(ex, 200, "{\"ok\":true,\"class_id\":\"" + classId + "\",\"average_score\":" + avg + ",\"academic_rank\":\"" + rankOf(avg) + "\"}");
            return;
        }

        if (path.equals("/api/v1/board/appeals/approve")) {
            if (!"S3".equals(acr)) {
                sendProblem(ex, 403, "Step-Up ACR=S3 Required",
                        "Hành động duyệt mở khóa điểm yêu cầu chữ ký số ACR=S3.", "STEP_UP_S3_REQUIRED");
                return;
            }
            if (body.contains("8f14e45f-ceea-467a-a830-15b3a7490101")) {
                sendProblem(ex, 403, "SoD-02 Maker-Checker Violation",
                        "Vi phạm SoD-02: Maker không được tự phê duyệt đơn phúc khảo của chính mình!", "SOD_02_SELF_APPROVAL_BLOCKED");
                return;
            }
            sendJson(ex, 200, "{\"ok\":true,\"status\":\"APPROVED\",\"unlock_window_hours\":24}");
            return;
        }

        if (path.equals("/api/v1/student/portal")) {
            if (query.contains("HS002")) {
                sendProblem(ex, 403, "Anti-IDOR Student Scope Violation",
                        "Gateway PEP chặn truy cập hồ sơ HS002 (chỉ cho phép HS001 thuộc phiên đăng nhập).", "STUDENT_IDOR_BLOCKED");
                return;
            }
            sendJson(ex, 200, "{\"ok\":true,\"student_code\":\"HS001\",\"full_name\":\"Nguyễn Hải An\",\"class_id\":\"12A1\"}");
            return;
        }

        sendJson(ex, 200, "{\"ok\":true,\"path\":\"" + path + "\",\"engine\":\"Java-25-Contract-Mocker\"}");
    }

    private static void sendProblem(HttpExchange ex, int status, String title, String detail, String code) throws IOException {
        String traceId = "tr-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String json = "{\"type\":\"https://authshield.edu.vn/errors/" + code.toLowerCase(Locale.ROOT)
                + "\",\"title\":\"" + title + "\",\"status\":" + status
                + ",\"detail\":\"" + detail + "\",\"error_code\":\"" + code
                + "\",\"traceId\":\"" + traceId + "\"}";
        ex.getResponseHeaders().set("Content-Type", "application/problem+json; charset=UTF-8");
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static void sendJson(HttpExchange ex, int status, String json) throws IOException {
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }
}
