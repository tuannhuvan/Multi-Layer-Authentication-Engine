import 'dart:convert';
import 'dart:io';

class ApiFailure implements Exception {
  final int status;
  final String message;
  ApiFailure(this.status, this.message);
  @override
  String toString() => message;
}

/// Cookies and CSRF tokens live only in memory and are separated by portal.
class LmsApi {
  final Uri origin;
  final HttpClient _http = HttpClient();
  final Map<String, Cookie> _cookies = {};
  final Map<bool, String> _csrf = {};
  bool admin = false;
  LmsApi(String baseUrl) : origin = Uri.parse(baseUrl) {
    if (!['http', 'https'].contains(origin.scheme) ||
        origin.userInfo.isNotEmpty ||
        origin.hasQuery ||
        origin.hasFragment ||
        !['', '/'].contains(origin.path)) {
      throw ArgumentError('API base must be an HTTP(S) origin.');
    }
    if (origin.scheme == 'http' &&
        !['10.0.2.2', '127.0.0.1', 'localhost'].contains(origin.host)) {
      throw ArgumentError('Remote APIs require HTTPS.');
    }
    _http.connectionTimeout = const Duration(seconds: 8);
  }
  Future<Map<String, dynamic>> send(String method, String path,
      [Map<String, dynamic>? body]) async {
    if (!path.startsWith('/api/v2/') && !path.startsWith('/api/v3/')) {
      throw ArgumentError('Only staged API paths are allowed.');
    }
    final target = origin.resolve(path);
    if (target.origin != origin.origin)
      throw ArgumentError('Unexpected API origin.');
    final isAdmin = path.startsWith('/api/v2/admin/') ||
        path.startsWith('/api/v3/admin/') ||
        path.startsWith('/api/v3/lms/admin/');
    if (!['GET', 'HEAD'].contains(method) && !_csrf.containsKey(isAdmin)) {
      final token = await send(
          'GET', isAdmin ? '/api/v2/admin/csrf' : '/api/v2/auth/csrf');
      if (token['token'] is! String)
        throw ApiFailure(502, 'Backend không trả CSRF hợp lệ.');
      _csrf[isAdmin] = token['token'] as String;
    }
    try {
      final request = await _http.openUrl(method, target);
      request.followRedirects = false;
      request.headers.contentType = ContentType.json;
      final name = isAdmin
          ? 'AUTHSHIELD_SM_ADMIN_SESSION'
          : 'AUTHSHIELD_SM_USER_SESSION';
      if (_cookies[name] case final cookie?) request.cookies.add(cookie);
      if (!['GET', 'HEAD'].contains(method))
        request.headers.set('X-CSRF-TOKEN', _csrf[isAdmin]!);
      if (body != null) request.write(jsonEncode(body));
      final response =
          await request.close().timeout(const Duration(seconds: 70));
      for (final cookie in response.cookies) {
        if (cookie.name == name) {
          if (cookie.maxAge == 0 || cookie.value.isEmpty) {
            _cookies.remove(cookie.name);
          } else {
            _cookies[cookie.name] = cookie;
          }
        }
      }
      final bytes = await response.fold<List<int>>([], (all, chunk) {
        if (all.length + chunk.length > 1048576)
          throw ApiFailure(502, 'Phản hồi quá lớn.');
        return all..addAll(chunk);
      });
      final text = utf8.decode(bytes);
      final dynamic decoded =
          text.isEmpty ? <String, dynamic>{} : jsonDecode(text);
      if (decoded is! Map<String, dynamic>)
        throw ApiFailure(502, 'Phản hồi không hợp lệ.');
      if (response.statusCode < 200 || response.statusCode >= 300) {
        if (response.statusCode == 401 || response.statusCode == 403) {
          _csrf.remove(isAdmin);
        }
        throw ApiFailure(
            response.statusCode,
            decoded['detail']?.toString() ??
                'Yêu cầu bị từ chối (${response.statusCode}).');
      }
      if (path.endsWith('/login')) _csrf.remove(isAdmin);
      return decoded;
    } on ApiFailure {
      rethrow;
    } catch (_) {
      throw ApiFailure(503,
          'Không kết nối được backend. Không có thao tác nào được giả lập thành công.');
    }
  }

  Future<Map<String, dynamic>> login(
      String username, String password, String totp, bool administrator) async {
    final result = await send(
        'POST', administrator ? '/api/v2/admin/login' : '/api/v2/auth/login', {
      'username': username,
      'password': password,
      if (!administrator) 'totp': totp
    });
    admin = administrator;
    return result;
  }

  Future<void> logout() async {
    try {
      await send(
          'POST', admin ? '/api/v2/admin/logout' : '/api/v2/auth/logout');
    } finally {
      clearSession();
    }
  }

  void clearSession() {
    _cookies.clear();
    _csrf.clear();
    admin = false;
  }

  void close() {
    clearSession();
    _http.close(force: true);
  }
}
