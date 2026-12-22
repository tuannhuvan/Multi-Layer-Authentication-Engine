import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'api.dart';
import 'lms_forms.dart';
import 'record_form.dart';
import 'signature_page.dart';

void main() => runApp(const LmsMobile());

class LmsMobile extends StatelessWidget {
  final LmsApi? api;
  const LmsMobile({super.key, this.api});
  @override
  Widget build(BuildContext context) => MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
          useMaterial3: true, colorSchemeSeed: const Color(0xff174a78)),
      home: LmsPortal(api: api));
}

class LmsPortal extends StatefulWidget {
  final LmsApi? api;
  const LmsPortal({super.key, this.api});
  @override
  State<LmsPortal> createState() => _LmsPortalState();
}

class _LmsPortalState extends State<LmsPortal> {
  late final LmsApi api = widget.api ??
      LmsApi(const String.fromEnvironment('API_BASE_URL',
          defaultValue: 'http://10.0.2.2:18096'));
  final username = TextEditingController(),
      password = TextEditingController(),
      totp = TextEditingController(),
      prompt = TextEditingController();
  final loginKey = GlobalKey<FormState>();
  Map<String, dynamic>? session;
  Map<String, dynamic> catalog = {}, content = {};
  String page = 'dashboard';
  String? error, notice;
  bool admin = false, busy = false;
  @override
  void dispose() {
    for (final value in [username, password, totp, prompt]) {
      value.clear();
      value.dispose();
    }
    api.close();
    super.dispose();
  }

  Future<void> run(Future<void> Function() action) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = null;
      notice = null;
    });
    try {
      await action();
    } catch (e) {
      if (e is ApiFailure && e.status == 401 && session != null) {
        api.clearSession();
        if (mounted)
          setState(() {
            session = null;
            catalog = {};
            content = {};
          });
      }
      if (mounted)
        setState(() =>
            error = e is FormatException ? e.message.toString() : e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> login() => run(() async {
        if (!(loginKey.currentState?.validate() ?? false)) return;
        try {
          final result = await api.login(
              username.text.trim(), password.text, totp.text.trim(), admin);
          if (result['is_admin'] is bool && result['is_admin'] != admin)
            throw ApiFailure(403, 'Tài khoản không thuộc cổng đăng nhập này.');
          api.admin = admin;
          if (mounted)
            setState(() {
              session = result;
              page = 'dashboard';
              content = {};
            });
          await load();
        } finally {
          password.clear();
          totp.clear();
        }
      });
  Future<void> load() async {
    if (session == null) return;
    final data = await api.send(
        'GET', admin ? '/api/v3/lms/admin/catalog' : '/api/v3/lms/catalog');
    if (page == 'dashboard') {
      if (mounted)
        setState(() {
          catalog = data;
          content = {};
        });
      return;
    }
    if (page == 'ai') {
      if (mounted) setState(() => catalog = data);
      return;
    }
    if (['grades', 'appeals', 'exemptions'].contains(page))
      data['gradeSheets'] =
          (await api.send('GET', '/api/v3/lms/grade-sheets'))['items'];
    if (page == 'submissions')
      data['assignments'] =
          (await api.send('GET', '/api/v3/lms/assignments'))['items'];
    if (page == 'payment-intents')
      data['invoices'] =
          (await api.send('GET', '/api/v3/lms/invoices'))['items'];
    final path = page == 'totp'
        ? '/api/v2/admin/accounts'
        : page == 'audit'
            ? '/api/v2/admin/audit'
            : resourcePath(page);
    final result = await api.send('GET', path);
    if (mounted)
      setState(() {
        catalog = data;
        content = result;
      });
  }

  Future<void> logout() => run(() async {
        try {
          await api.logout();
        } catch (e) {
          throw ApiFailure(503,
              'Đã xóa phiên trên thiết bị, nhưng chưa xác nhận thu hồi tại server. $e');
        } finally {
          api.clearSession();
          password.clear();
          totp.clear();
          prompt.clear();
          if (mounted)
            setState(() {
              session = null;
              content = {};
              catalog = {};
            });
        }
      });
  Future<void> editRecord([Map<String, dynamic>? row]) => run(() async {
        final result = await Navigator.push<Object?>(
            context,
            MaterialPageRoute(
                builder: (_) => RecordFormPage(
                    api: api,
                    resource: page,
                    catalog: catalog,
                    session: session!,
                    row: row)));
        if (result is ApiFailure) throw result;
        if (result == true) {
          await load();
          if (mounted)
            setState(() =>
                notice = 'Backend đã lưu thay đổi và kiểm tra phiên bản.');
        }
      });
  Future<void> signRecord(Map<String, dynamic> row) => run(() async {
        final challenge = await api.send(
            'POST', '/api/v3/signatures/challenges', {
          'action': resourceDefinition(page)['sign'],
          'targetId': row['id'].toString()
        });
        requireSigningChallenge(challenge);
        if (!mounted) return;
        final result = await Navigator.push<Object?>(
            context,
            MaterialPageRoute(
                builder: (_) =>
                    SignatureReview(api: api, challenge: challenge)));
        if (result is ApiFailure) throw result;
        if (result == true) {
          await load();
          if (mounted)
            setState(() => notice =
                'Backend đã ký và kiểm tra bằng chứng. Không tự xác nhận pháp lý/S3.');
        }
      });
  Future<void> verifyRecord(dynamic id) => run(() async {
        final proof = await api.send('GET',
            '/api/v3/signatures/${Uri.encodeComponent(id.toString())}/verify');
        if (!mounted) return;
        await showDialog<void>(
            context: context,
            builder: (context) => AlertDialog(
                    title: Text(proof['verificationValid'] == true
                        ? 'Chữ ký kiểm tra hợp lệ'
                        : 'Chữ ký không qua kiểm tra'),
                    content: SingleChildScrollView(
                        child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                          SelectableText('Mã: $id'),
                          Text(
                              'Toàn vẹn tài liệu: ${proof['documentHashValid'] == true ? 'Đạt' : 'Không đạt'}'),
                          Text('Mức bảo đảm: ${proof['providerAssurance']}'),
                          SelectableText(
                              'Fingerprint: ${proof['certificateFingerprint']}'),
                          const Text(
                              'Không tự xác nhận giá trị pháp lý, qualified S3 hoặc TSA.')
                        ])),
                    actions: [
                      TextButton(
                          onPressed: () => Navigator.pop(context),
                          child: const Text('Đóng'))
                    ]));
      });
  Future<void> issueCode(Map<String, dynamic> row) => run(() async {
        final code = await api.send('POST',
            '/api/v2/admin/totp/${Uri.encodeComponent(row['username'].toString())}');
        if (!mounted) return;
        await showDialog<void>(
            context: context, builder: (_) => TotpCodeDialog(code: code));
      });
  String display(String key, dynamic value) {
    if (value == null) return '—';
    if (key == 'roles')
      return (value as List)
          .map((role) => roleLabel(role.toString()))
          .join(', ');
    if (value is bool) return value ? 'Có' : 'Không';
    if (key == 'status' || key == 'sheet_status') return statusLabel(value);
    if (value is List) return value.join(', ');
    final source = {
      'class_id': 'classes',
      'semester_id': 'semesters',
      'subject_id': 'subjects',
      'student_code': 'students',
      'teacher_username': 'teachers',
      'year_id': 'years'
    }[key];
    if (source != null) {
      for (final item in referenceChoices(source, catalog)) {
        if (item['value'] == value.toString())
          return '${item['label']} · $value';
      }
    }
    return value.toString();
  }

  List<Widget> loginForm() => [
        Form(
            key: loginKey,
            child: Column(children: [
              SwitchListTile(
                  title: const Text('Cổng admin riêng'),
                  value: admin,
                  onChanged: busy
                      ? null
                      : (value) => setState(() {
                            admin = value;
                            password.clear();
                            totp.clear();
                          })),
              TextFormField(
                  key: const Key('username'),
                  controller: username,
                  autocorrect: false,
                  decoration: const InputDecoration(labelText: 'Tên đăng nhập'),
                  validator: (value) => value == null || value.trim().isEmpty
                      ? 'Cần nhập tên đăng nhập.'
                      : null),
              TextFormField(
                  key: const Key('password'),
                  controller: password,
                  obscureText: true,
                  autocorrect: false,
                  enableSuggestions: false,
                  decoration: const InputDecoration(labelText: 'Mật khẩu'),
                  validator: (value) => value == null || value.isEmpty
                      ? 'Cần nhập mật khẩu.'
                      : null),
              if (!admin)
                TextFormField(
                    key: const Key('totp'),
                    controller: totp,
                    keyboardType: TextInputType.number,
                    maxLength: 6,
                    decoration: const InputDecoration(
                        labelText: 'TOTP 60 giây do admin cấp'),
                    validator: (value) =>
                        RegExp(r'^\d{6}$').hasMatch(value ?? '')
                            ? null
                            : 'Cần mã TOTP 6 số.'),
              const SizedBox(height: 16),
              FilledButton(
                  key: const Key('login'),
                  onPressed: busy ? null : login,
                  child: const Text('Đăng nhập'))
            ]))
      ];
  List<Widget> workspace() {
    final resources = <String, String>{
      'dashboard': 'Tổng quan',
      for (final name in visibleResources(session!))
        name: resourceDefinition(name)['title'] as String,
      if (admin) 'totp': 'Cấp TOTP 60 giây',
      if (admin) 'audit': 'Nhật ký truy cập',
      if (!admin) 'ai': 'Trợ lý Qwen3'
    };
    final rows =
        (content['items'] ?? content['accounts'] ?? content['events']) as List?;
    return [
      Text('Vai trò: ${sessionRoles(session!).map(roleLabel).join(', ')}'),
      const SizedBox(height: 12),
      DropdownButtonFormField<String>(
          key: ValueKey('page-$page'),
          initialValue: page,
          isExpanded: true,
          decoration: const InputDecoration(
              labelText: 'Chức năng', border: OutlineInputBorder()),
          items: resources.entries
              .map((entry) => DropdownMenuItem(
                  value: entry.key,
                  child: Text(entry.value, overflow: TextOverflow.ellipsis)))
              .toList(),
          onChanged: busy
              ? null
              : (value) => run(() async {
                    if (value == null) return;
                    setState(() {
                      page = value;
                      content = {};
                    });
                    await load();
                  })),
      TextButton.icon(
          onPressed: busy ? null : () => run(load),
          icon: const Icon(Icons.refresh),
          label: const Text('Tải lại từ server')),
      if (page == 'dashboard') ...[
        for (final entry in {
          'years': 'Năm học',
          'semesters': 'Học kỳ',
          'classes': 'Lớp trong phạm vi',
          'subjects': 'Môn học',
          'students': 'Hồ sơ được cấp quyền'
        }.entries)
          Card(
              child: ListTile(
                  title: Text(entry.value),
                  trailing: Text(catalog[entry.key] is List
                      ? '${(catalog[entry.key] as List).length}'
                      : '—'))),
        const Text(
            'Mọi thao tác ghi kiểm tra quyền tại backend. Đối soát thanh toán chỉ là nội bộ, không thực hiện giao dịch ngân hàng. Chứng thư phần mềm staging không tự được coi là S3 hợp pháp.')
      ] else if (page == 'ai') ...[
        TextField(
            controller: prompt,
            maxLength: 2000,
            maxLines: 4,
            decoration: const InputDecoration(
                labelText: 'Câu hỏi học tập; không nhập mật khẩu hoặc TOTP')),
        FilledButton(
            onPressed: busy
                ? null
                : () => run(() async {
                      final result = await api.send(
                          'POST', '/api/v2/ai/chat', {'message': prompt.text});
                      if (mounted) setState(() => content = result);
                    }),
            child: const Text('Hỏi Qwen3')),
        SelectableText(content['reply']?.toString() ?? '')
      ] else ...[
        if (page != 'totp' &&
            page != 'audit' &&
            canCreateResource(page, session!))
          FilledButton.icon(
              key: const Key('create-resource'),
              onPressed: busy ? null : () => editRecord(),
              icon: const Icon(Icons.add),
              label: Text('Thêm ${resources[page]}')),
        if (page == 'payment-intents')
          const Text(
              'Chỉ yêu cầu/đối soát nội bộ. Chưa có xác nhận hoặc giao dịch từ ngân hàng.'),
        if (rows == null)
          const Text('Backend chưa trả dữ liệu hợp lệ.')
        else ...[
          Text('${rows.length} bản ghi trong phạm vi'),
          for (final raw in rows)
            recordCard(Map<String, dynamic>.from(raw as Map))
        ]
      ],
    ];
  }

  Widget recordCard(Map<String, dynamic> row) {
    final fields = page == 'totp'
        ? ['full_name', 'username', 'roles', 'enabled']
        : page == 'audit'
            ? ['actor', 'action', 'target', 'occurred_at']
            : List<String>.from(resourceDefinition(page)['columns'] as List);
    if (page == 'submissions') {
      fields.addAll(['attempt_no', 'is_late', 'effective_score']);
    }
    final title = (row['title'] ??
            row['name'] ??
            row['full_name'] ??
            row['student_code'] ??
            row['username'] ??
            row['id'] ??
            'Bản ghi')
        .toString();
    return Card(
        child: Padding(
            padding: const EdgeInsets.all(14),
            child:
                Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(title,
                  style: const TextStyle(
                      fontSize: 17, fontWeight: FontWeight.bold)),
              if (row['id'] != null)
                SelectableText('Mã: ${row['id']}',
                    style: const TextStyle(fontSize: 12)),
              for (final key in fields)
                Padding(
                    padding: const EdgeInsets.symmetric(vertical: 3),
                    child: SelectableText(
                        '${fieldLabel(key)}: ${display(key, row[key])}')),
              Wrap(spacing: 8, runSpacing: 4, children: [
                if (page == 'totp' &&
                    row['enabled'] == true &&
                    !((row['roles'] as List?) ?? []).contains('ROLE_ADMIN'))
                  TextButton(
                      onPressed: busy ? null : () => issueCode(row),
                      child: Text('Cấp mã cho ${row['username']}')),
                if (page != 'totp' && page != 'audit') ...[
                  if (canEditRecord(page, row, session!))
                    TextButton(
                        onPressed: busy ? null : () => editRecord(row),
                        child: Text('Cập nhật $title')),
                  if (canSignRecord(page, row, session!))
                    TextButton(
                        onPressed: busy ? null : () => signRecord(row),
                        child: Text('Ký xác thực $title')),
                  if (row['signature_id'] != null)
                    TextButton(
                        onPressed: busy
                            ? null
                            : () => verifyRecord(row['signature_id']),
                        child: const Text('Kiểm tra chữ ký')),
                ]
              ])
            ])));
  }

  @override
  Widget build(BuildContext context) => Scaffold(
      appBar: AppBar(
          title: Text(session == null
              ? 'AuthShield LMS · Staging'
              : 'LMS · ${session!['full_name'] ?? session!['username']}'),
          actions: [
            if (session != null)
              IconButton(
                  tooltip: 'Đăng xuất',
                  onPressed: busy ? null : logout,
                  icon: const Icon(Icons.logout))
          ]),
      body: SafeArea(
          child: ListView(padding: const EdgeInsets.all(20), children: [
        const Text('Bản thử riêng · API thật · Chỉ giữ phiên trong RAM'),
        if (busy) const LinearProgressIndicator(),
        if (error != null)
          Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: Text(error!,
                  style: const TextStyle(color: Color(0xff981b1b)),
                  semanticsLabel: 'Lỗi: $error')),
        if (notice != null)
          Text(notice!, style: const TextStyle(color: Color(0xff166337))),
        if (session == null) ...loginForm() else ...workspace()
      ])));
}

class TotpCodeDialog extends StatefulWidget {
  final Map<String, dynamic> code;
  const TotpCodeDialog({super.key, required this.code});
  @override
  State<TotpCodeDialog> createState() => _TotpCodeDialogState();
}

class _TotpCodeDialogState extends State<TotpCodeDialog>
    with WidgetsBindingObserver {
  Timer? timer;
  bool hidden = false;
  int get remaining {
    final expiry =
        DateTime.tryParse(widget.code['validUntil']?.toString() ?? '');
    if (expiry == null) return 0;
    return ((expiry.difference(DateTime.now().toUtc()).inMilliseconds) / 1000)
        .ceil()
        .clamp(0, 60);
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed && mounted)
      setState(() => hidden = true);
  }

  @override
  void dispose() {
    timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
          title: const Text('TOTP 60 giây'),
          content: Column(mainAxisSize: MainAxisSize.min, children: [
            SelectableText(
                hidden
                    ? 'Mã đã ẩn khi rời ứng dụng'
                    : remaining > 0
                        ? widget.code['code'].toString()
                        : 'Mã đã hết hạn',
                style:
                    const TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
            Text('Còn $remaining giây'),
            const Text(
                'Mỗi mã chỉ dùng một lần. Không đưa mã vào tin nhắn hoặc AI.')
          ]),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Đóng'))
          ]);
}
