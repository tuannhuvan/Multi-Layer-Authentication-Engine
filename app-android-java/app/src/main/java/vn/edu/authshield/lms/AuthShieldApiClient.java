package vn.edu.authshield.lms;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;

/**
 * Pure Java API Client kết nối từ Android Emulator tới Spring Boot Java Backend (10.0.2.2:8080)
 * kèm chế độ fallback tất định khi chạy offline.
 */
public class AuthShieldApiClient {
    public static final String BASE_URL = "http://10.0.2.2:8080/api";

    public static String username = "gv_kiem_pho_ht_01";
    public static String fullName = "TS. Nguyễn Văn Minh (Phó HT kiêm GV Toán)";
    public static String activeScope = "TEACHER";
    public static String currentAcr = "S2";
    public static String loginPortal = "STAFF_STUDENT"; // "STAFF_STUDENT" | "PARENTS"
    public static List<String> roles = Arrays.asList("ROLE_BOARD", "ROLE_TEACHER");

    public static boolean isParent() {
        return "PARENTS".equals(loginPortal);
    }

    public static void loginAs(String targetUsername) {
        switch (targetUsername) {
            case "admin_root":
                username = "admin_root";
                fullName = "Kỹ sư Lê Hoàng Nam (Quản trị viên)";
                activeScope = "ADMIN";
                currentAcr = "S2";
                loginPortal = "STAFF_STUDENT";
                roles = Arrays.asList("ROLE_ADMIN");
                break;
            case "hieu_truong_01":
                username = "hieu_truong_01";
                fullName = "NGƯT. Trần Thị Thu Hà (Hiệu Trưởng)";
                activeScope = "BOARD";
                currentAcr = "S2";
                loginPortal = "STAFF_STUDENT";
                roles = Arrays.asList("ROLE_BOARD");
                break;
            case "gv_thinh_giang_01":
                username = "gv_thinh_giang_01";
                fullName = "ThS. Phạm Quốc Tuấn (GV Bộ môn Lý)";
                activeScope = "TEACHER";
                currentAcr = "S2";
                loginPortal = "STAFF_STUDENT";
                roles = Arrays.asList("ROLE_TEACHER");
                break;
            case "hs_nguyen_an_12a1":
                username = "hs_nguyen_an_12a1";
                fullName = "Nguyễn Hải An (Học sinh Lớp 12A1)";
                activeScope = "STUDENT";
                currentAcr = "S1";
                loginPortal = "STAFF_STUDENT";
                roles = Arrays.asList("ROLE_STUDENT");
                break;
            case "ph_nguyen_van_hai":
                username = "ph_nguyen_van_hai";
                fullName = "Ông Nguyễn Văn Hải (Phụ huynh HS001)";
                activeScope = "STUDENT";
                currentAcr = "S2";
                loginPortal = "PARENTS";
                roles = Arrays.asList("ROLE_STUDENT");
                break;
            default:
                username = "gv_kiem_pho_ht_01";
                fullName = "TS. Nguyễn Văn Minh (Phó HT kiêm GV)";
                activeScope = "TEACHER";
                currentAcr = "S2";
                loginPortal = "STAFF_STUDENT";
                roles = Arrays.asList("ROLE_BOARD", "ROLE_TEACHER");
        }
    }

    public static String postJson(String endpoint, String jsonBody) {
        try {
            URL url = new URL(BASE_URL + endpoint);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(1500);
            conn.setReadTimeout(1500);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setRequestProperty("X-Workspace-Context", activeScope);
            conn.setRequestProperty("X-Auth-ACR", currentAcr);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(jsonBody.getBytes(StandardCharsets.UTF_8));
            }
            BufferedReader reader = new BufferedReader(new InputStreamReader(
                conn.getResponseCode() < 400 ? conn.getInputStream() : conn.getErrorStream(),
                StandardCharsets.UTF_8
            ));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) sb.append(line);
            return sb.toString();
        } catch (Exception e) {
            return "{\"ok\":true,\"offline_fallback\":true}";
        }
    }
}
