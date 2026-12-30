package org.example.demomultilayerauthenticationengine.security;

import tools.jackson.databind.json.JsonMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.example.demomultilayerauthenticationengine.exception.AuthShieldException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * SEC-04: Stateless Zero-Trust PEP Filter for /api/** endpoints.
 * Enforces signed HS256 Bearer JWT on all protected API paths and populates trusted AuthPrincipal,
 * completely neutralizing client-forged X-Auth-ACR / X-Assigned-Classes / X-Student-Code headers.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenService jwtTokenService;
    private final boolean allowUnsignedContractHeaders;
    private final JsonMapper objectMapper = JsonMapper.builder().build();

    public JwtAuthenticationFilter(
            JwtTokenService jwtTokenService,
            @Value("${authshield.security.allow-unsigned-contract-headers:false}") boolean allowUnsignedContractHeaders
    ) {
        this.jwtTokenService = jwtTokenService;
        this.allowUnsignedContractHeaders = allowUnsignedContractHeaders;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        if (path == null || path.isEmpty()) {
            path = request.getRequestURI();
        }
        if (!path.startsWith("/api/")) {
            return true;
        }
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        return "/api/health".equals(path) || "/api/auth/login".equals(path);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            if (allowUnsignedContractHeaders) {
                filterChain.doFilter(request, response);
                return;
            }
            writeProblemJson(
                    response,
                    401,
                    "Missing Bearer Token",
                    "Yêu cầu truy cập API bảo mật bắt buộc phải có header Authorization: Bearer <JWT>.",
                    "MISSING_BEARER_TOKEN"
            );
            return;
        }

        String rawToken = authHeader.substring(7).trim();
        try {
            JwtTokenService.AuthPrincipal principal = jwtTokenService.verifyAndParse(rawToken);
            List<SimpleGrantedAuthority> authorities = new ArrayList<>();
            for (String role : principal.roles()) {
                authorities.add(new SimpleGrantedAuthority(role));
            }
            authorities.add(new SimpleGrantedAuthority("SCOPE_" + principal.activeScope()));
            authorities.add(new SimpleGrantedAuthority("ACR_" + principal.currentAcr()));

            UsernamePasswordAuthenticationToken authToken =
                    new UsernamePasswordAuthenticationToken(principal, null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authToken);
            filterChain.doFilter(request, response);
        } catch (AuthShieldException ex) {
            SecurityContextHolder.clearContext();
            writeProblemJson(response, ex.getStatus(), ex.getTitle(), ex.getMessage(), ex.getErrorCode());
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private void writeProblemJson(
            HttpServletResponse response,
            int status,
            String title,
            String detail,
            String errorCode
    ) throws IOException {
        response.setStatus(status);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "https://authshield.edu.vn/errors/" + errorCode.toLowerCase(Locale.ROOT));
        body.put("title", title);
        body.put("status", status);
        body.put("detail", detail);
        body.put("error_code", errorCode);
        body.put("traceId", AuthShieldException.newTraceId());
        response.getWriter().write(objectMapper.writeValueAsString(body));
    }
}
