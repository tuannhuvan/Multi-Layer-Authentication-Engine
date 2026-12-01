import 'package:flutter/material.dart';
import '../src/navigation/app_shell.dart';

/// Điểm khởi chạy chuẩn của Flutter trong Android Studio (`lib/main.dart`)
/// Thiết kế theo đúng mẫu giao diện Akademi Mobile (Light Lavender #F3F4FF,
/// Deep Purple #4D44B5, Coral Orange #FB7D5B, Golden Yellow #FCC43E, Navy #303972).
void main() {
  runApp(const AuthShieldMobileApp());
}

class AuthShieldMobileApp extends StatelessWidget {
  const AuthShieldMobileApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Akademi · AuthShield-LMS Mobile',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFF3F4FF),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF4D44B5),
          primary: const Color(0xFF4D44B5),
          secondary: const Color(0xFFFB7D5B),
          surface: Colors.white,
          brightness: Brightness.light,
        ),
      ),
      home: const AuthShieldMobileShell(),
    );
  }
}
