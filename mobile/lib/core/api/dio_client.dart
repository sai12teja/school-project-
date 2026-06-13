import 'package:dio/dio.dart';
import '../../config/app_config.dart';
import '../storage/secure_storage.dart';

class DioClient {
  static Dio? _instance;

  static Dio get instance {
    _instance ??= _create();
    return _instance!;
  }

  static Dio _create() {
    final dio = Dio(
      BaseOptions(
        baseUrl: AppConfig.instance.baseUrl,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 30),
        headers: {'Content-Type': 'application/json'},
      ),
    );

    dio.interceptors.add(_AuthInterceptor(dio));
    dio.interceptors.add(LogInterceptor(
      requestBody: true,
      responseBody: true,
      error: true,
      logPrint: (o) => debugPrint(o.toString()),
    ));

    return dio;
  }
}

class _AuthInterceptor extends Interceptor {
  final Dio dio;
  _AuthInterceptor(this.dio);

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final token = await SecureStorage.getAccessToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    if (err.response?.statusCode == 401 &&
        !(err.requestOptions.extra['_retry'] == true)) {
      try {
        final refreshToken = await SecureStorage.getRefreshToken();
        if (refreshToken == null) {
          handler.next(err);
          return;
        }

        final refreshDio = Dio(BaseOptions(baseUrl: AppConfig.instance.baseUrl));
        final res = await refreshDio.post(
          '/auth/refresh-token',
          data: {'refresh_token': refreshToken},
        );

        final newToken = res.data['data'] as String;
        await SecureStorage.saveTokens(
          accessToken: newToken,
          refreshToken: refreshToken,
        );

        final retryOptions = err.requestOptions
          ..headers['Authorization'] = 'Bearer $newToken'
          ..extra['_retry'] = true;

        final retryResponse = await dio.fetch(retryOptions);
        handler.resolve(retryResponse);
        return;
      } catch (_) {
        await SecureStorage.clearAll();
      }
    }
    handler.next(err);
  }
}

void debugPrint(String s) {
  // ignore: avoid_print
  print(s);
}
