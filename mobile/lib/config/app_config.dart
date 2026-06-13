import 'dart:convert';
import 'package:flutter/services.dart';

class AppConfig {
  final String appName;
  final String baseUrl;
  final String dbProvider;
  final String paymentsProvider;
  final String notificationsProvider;
  final String storageProvider;
  final List<String> modules;

  const AppConfig({
    required this.appName,
    required this.baseUrl,
    required this.dbProvider,
    required this.paymentsProvider,
    required this.notificationsProvider,
    required this.storageProvider,
    required this.modules,
  });

  static AppConfig? _instance;
  static AppConfig get instance {
    assert(_instance != null, 'AppConfig not initialised. Call AppConfig.load() first.');
    return _instance!;
  }

  static Future<void> load() async {
    final raw = await rootBundle.loadString('assets/config/school.config.json');
    final json = jsonDecode(raw) as Map<String, dynamic>;
    _instance = AppConfig(
      appName: (json['app'] as Map)['name'] as String,
      baseUrl: (json['app'] as Map)['base_url'] as String,
      dbProvider: (json['database'] as Map)['provider'] as String,
      paymentsProvider: (json['payments'] as Map)['provider'] as String,
      notificationsProvider: (json['notifications'] as Map)['provider'] as String,
      storageProvider: (json['storage'] as Map)['provider'] as String,
      modules: List<String>.from(json['modules'] as List),
    );
  }
}
