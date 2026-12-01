package vn.edu.authshield.lms;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import androidx.appcompat.app.AppCompatActivity;

/**
 * Màn hình Đăng nhập 2 hướng bằng Android Native Java:
 * [ Staff & Student ] (#F26722 cam chữ trắng) | [ Parents ] (trắng viền xám chữ đen)
 */
public class LoginActivity extends AppCompatActivity {

    private String portalMode = "STAFF_STUDENT";
    private Button btnStaffTab, btnParentsTab, btnSubmit;
    private LinearLayout staffFormContainer, parentsFormContainer;
    private EditText etUsername;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_login);

        btnStaffTab = findViewById(R.id.btnStaffTab);
        btnParentsTab = findViewById(R.id.btnParentsTab);
        btnSubmit = findViewById(R.id.btnLoginSubmit);
        staffFormContainer = findViewById(R.id.staffFormContainer);
        parentsFormContainer = findViewById(R.id.parentsFormContainer);
        etUsername = findViewById(R.id.etUsername);

        btnStaffTab.setOnClickListener(v -> switchPortal("STAFF_STUDENT"));
        btnParentsTab.setOnClickListener(v -> switchPortal("PARENTS"));

        findViewById(R.id.chipDualRole).setOnClickListener(v -> etUsername.setText("gv_kiem_pho_ht_01"));
        findViewById(R.id.chipBoard).setOnClickListener(v -> etUsername.setText("hieu_truong_01"));
        findViewById(R.id.chipTeacher).setOnClickListener(v -> etUsername.setText("gv_thinh_giang_01"));
        findViewById(R.id.chipStudent).setOnClickListener(v -> etUsername.setText("hs_nguyen_an_12a1"));
        findViewById(R.id.chipAdmin).setOnClickListener(v -> etUsername.setText("admin_root"));

        btnSubmit.setOnClickListener(v -> {
            if ("PARENTS".equals(portalMode)) {
                AuthShieldApiClient.loginAs("ph_nguyen_van_hai");
            } else {
                String u = etUsername.getText().toString().trim();
                AuthShieldApiClient.loginAs(u.isEmpty() ? "gv_kiem_pho_ht_01" : u);
            }
            startActivity(new Intent(this, MainActivity.class));
            finish();
        });

        switchPortal("STAFF_STUDENT");
    }

    private void switchPortal(String mode) {
        portalMode = mode;
        boolean isStaff = "STAFF_STUDENT".equals(mode);
        btnStaffTab.setBackgroundColor(isStaff ? Color.parseColor("#F26722") : Color.WHITE);
        btnStaffTab.setTextColor(isStaff ? Color.WHITE : Color.parseColor("#111827"));
        btnParentsTab.setBackgroundColor(!isStaff ? Color.parseColor("#F26722") : Color.WHITE);
        btnParentsTab.setTextColor(!isStaff ? Color.WHITE : Color.parseColor("#111827"));

        staffFormContainer.setVisibility(isStaff ? View.VISIBLE : View.GONE);
        parentsFormContainer.setVisibility(!isStaff ? View.VISIBLE : View.GONE);
        btnSubmit.setText(isStaff ? "Đăng nhập Staff & Student" : "Đăng nhập Cổng Phụ huynh");
    }
}
