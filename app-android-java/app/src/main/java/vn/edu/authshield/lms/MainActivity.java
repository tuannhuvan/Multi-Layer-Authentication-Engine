package vn.edu.authshield.lms;

import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

/**
 * Màn hình chính Android Native Java hiển thị đúng phạm vi menu/chức năng
 * theo tài khoản đăng nhập (Admin / Board / Teacher / Student / Parents).
 */
public class MainActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        TextView tvRoleHeader = findViewById(R.id.tvRoleHeader);
        TextView tvUserMeta = findViewById(R.id.tvUserMeta);
        TextView tvAllowedMenu = findViewById(R.id.tvAllowedMenu);
        Button btnStepUpS3 = findViewById(R.id.btnStepUpS3);
        Button btnLogout = findViewById(R.id.btnLogout);

        String roleTitle = AuthShieldApiClient.isParent()
            ? "Cổng Phụ huynh (Parents)"
            : "Phân hệ " + AuthShieldApiClient.activeScope;
        tvRoleHeader.setText(roleTitle);
        tvUserMeta.setText(AuthShieldApiClient.fullName + " · ACR: " + AuthShieldApiClient.currentAcr);

        tvAllowedMenu.setText(buildRoleMenuSummary());

        btnStepUpS3.setOnClickListener(v -> {
            AuthShieldApiClient.currentAcr = "S3";
            tvUserMeta.setText(AuthShieldApiClient.fullName + " · ACR: S3");
            Toast.makeText(this, "UC-02: Đã nâng cấp phiên lên ACR=S3!", Toast.LENGTH_SHORT).show();
        });

        btnLogout.setOnClickListener(v -> {
            startActivity(new Intent(this, LoginActivity.class));
            finish();
        });
    }

    private String buildRoleMenuSummary() {
        if (AuthShieldApiClient.isParent()) {
            return "Menu được cấp phép (Parents):\n• Hồ sơ & TKB của con (HS001)\n• Bảng điểm & Hạnh kiểm\n• Điểm danh & Đơn xin nghỉ\n• Học phí VNPAY & Biên lai";
        }
        switch (AuthShieldApiClient.activeScope) {
            case "ADMIN":
                return "Menu được cấp phép (Admin):\n• Năm học & Mốc khóa sổ\n• Khối lớp & Biểu điểm\n• Hồ sơ Nhân sự & Học sinh\n• Nhật ký WORM HMAC-SHA256 (SoD-03)";
            case "BOARD":
                return "Menu được cấp phép (Ban Giám hiệu):\n• Akademi KPI Dashboard\n• Duyệt TKB (S3)\n• Duyệt Mở khóa Điểm 24h (Checker SoD-02)\n• Ký số Học bạ & Báo cáo MOET";
            case "TEACHER":
                return "Menu được cấp phép (Giáo viên):\n• Lịch dạy & Điểm danh\n• Sổ điểm BR-031 & Ký khóa S3\n• Đơn xin Sửa điểm (Maker)\n• Học liệu & Sổ liên lạc";
            default:
                return "Menu được cấp phép (Học sinh):\n• Hồ sơ & TKB\n• Bảng điểm & Hạnh kiểm\n• Điểm danh & Nộp bài tập LMS\n• Kiểm tra Online & Học phí VNPAY";
        }
    }
}
