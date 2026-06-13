import 'package:dio/dio.dart';

class ApiException implements Exception {
  final String message;
  final String code;
  final int statusCode;

  const ApiException({
    required this.message,
    required this.code,
    required this.statusCode,
  });

  factory ApiException.fromDio(DioException e) {
    if (e.response != null) {
      final data = e.response!.data;
      final statusCode = e.response!.statusCode ?? 0;

      if (data is Map<String, dynamic>) {
        final error = data['error'];
        if (error is Map<String, dynamic>) {
          return ApiException(
            message: error['message']?.toString() ?? 'An error occurred',
            code: error['code']?.toString() ?? 'UNKNOWN_ERROR',
            statusCode: statusCode,
          );
        }
        return ApiException(
          message: data['message']?.toString() ?? 'An error occurred',
          code: data['code']?.toString() ?? 'UNKNOWN_ERROR',
          statusCode: statusCode,
        );
      }

      return ApiException(
        message: e.response!.statusMessage ?? 'An error occurred',
        code: 'HTTP_$statusCode',
        statusCode: statusCode,
      );
    }

    switch (e.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
        return const ApiException(
          message: 'Connection timed out. Please try again.',
          code: 'TIMEOUT',
          statusCode: 0,
        );
      case DioExceptionType.connectionError:
        return const ApiException(
          message: 'No internet connection. Please check your network.',
          code: 'NO_CONNECTION',
          statusCode: 0,
        );
      case DioExceptionType.cancel:
        return const ApiException(
          message: 'Request was cancelled.',
          code: 'REQUEST_CANCELLED',
          statusCode: 0,
        );
      default:
        return ApiException(
          message: e.message ?? 'An unexpected error occurred',
          code: 'UNKNOWN_ERROR',
          statusCode: 0,
        );
    }
  }

  @override
  String toString() => message;
}
