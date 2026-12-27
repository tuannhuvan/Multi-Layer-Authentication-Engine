package vn.edu.authshield.secure.ai;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class QwenGatewayTest {
    @Test void invalidChatDoesNotConsumeQuotaOrReportAnOllamaFailure() {
        var controller = new QwenController(null, null);
        for (String input : new String[]{null, "  ", "x".repeat(2001)}) {
            var error = assertThrows(ResponseStatusException.class,
                () -> controller.chat(new QwenController.ChatRequest(input), () -> "fixture"));
            assertEquals(400, error.getStatusCode().value());
        }
    }

    @Test void forwardsOnlyExplicitMessageAndHandlesRealUpstreamResponse() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/chat", exchange -> {
            String request = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            assertTrue(request.contains("qwen3"));
            assertTrue(request.contains("Học toán"));
            var body = new tools.jackson.databind.ObjectMapper().readTree(request);
            assertEquals(2, body.path("messages").size());
            assertEquals("Câu hỏi: Học toán\nTrả lời:", body.path("messages").path(1).path("content").asText());
            assertEquals(0, body.path("options").path("temperature").asInt(-1));
            assertFalse(request.contains("access_token"));
            assertFalse(request.contains("password"));
            byte[] response = "{\"done\":true,\"message\":{\"content\":\"Ôn tập đại số.\"}}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, response.length);
            exchange.getResponseBody().write(response);
            exchange.close();
        });
        server.start();
        try {
            var gateway = new QwenGateway("http://127.0.0.1:" + server.getAddress().getPort(), "qwen3", 2);
            assertEquals("Ôn tập đại số.", gateway.chat("Học toán").reply());
        } finally { server.stop(0); }
    }

    @Test void upstreamFailureNeverBecomesFakeSuccess() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/chat", exchange -> { exchange.sendResponseHeaders(500, -1); exchange.close(); });
        server.start();
        try {
            var gateway = new QwenGateway("http://127.0.0.1:" + server.getAddress().getPort(), "qwen3", 2);
            assertEquals(503, assertThrows(ResponseStatusException.class, () -> gateway.chat("Xin chào")).getStatusCode().value());
        } finally { server.stop(0); }
    }

    @Test void limitsInputAndRequiresSecureConfiguredEndpoint() {
        assertThrows(IllegalArgumentException.class, () -> new QwenGateway("http://example.com", "qwen3", 2));
        assertThrows(IllegalArgumentException.class, () -> new QwenGateway("http://localhost:11434/path", "qwen3", 2));
        var gateway = new QwenGateway("http://127.0.0.1:11434", "qwen3", 2);
        assertEquals(400, assertThrows(ResponseStatusException.class, () -> gateway.chat(" ")).getStatusCode().value());
        assertThrows(ResponseStatusException.class, () -> gateway.chat("a".repeat(2001)));
    }

    @Test void rejectsIncompleteOrOversizedUpstreamPayload() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var calls = new java.util.concurrent.atomic.AtomicInteger();
        server.createContext("/api/chat", exchange -> {
            String content = calls.incrementAndGet() == 1
                ? "{\"done\":false,\"message\":{\"content\":\"incomplete\"}}"
                : "{\"done\":true,\"message\":{\"content\":\"" + "a".repeat(140000) + "\"}}";
            byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, bytes.length);
            try { exchange.getResponseBody().write(bytes); } finally { exchange.close(); }
        });
        server.start();
        try {
            var gateway = new QwenGateway("http://127.0.0.1:" + server.getAddress().getPort(), "qwen3", 2);
            assertEquals(503, assertThrows(ResponseStatusException.class, () -> gateway.chat("Xin chào")).getStatusCode().value());
            assertEquals(503, assertThrows(ResponseStatusException.class, () -> gateway.chat("Xin chào")).getStatusCode().value());
        } finally { server.stop(0); }
    }

    @Test void doesNotFollowUpstreamRedirects() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var redirected = new java.util.concurrent.atomic.AtomicBoolean();
        server.createContext("/api/chat", exchange -> {
            exchange.getResponseHeaders().set("Location", "/unexpected");
            exchange.sendResponseHeaders(302, -1); exchange.close();
        });
        server.createContext("/unexpected", exchange -> {
            redirected.set(true); exchange.sendResponseHeaders(500, -1); exchange.close();
        });
        server.start();
        try {
            var gateway = new QwenGateway("http://127.0.0.1:" + server.getAddress().getPort(), "qwen3", 2);
            assertEquals(503, assertThrows(ResponseStatusException.class, () -> gateway.chat("Xin chào")).getStatusCode().value());
            assertFalse(redirected.get());
        } finally { server.stop(0); }
    }
}
