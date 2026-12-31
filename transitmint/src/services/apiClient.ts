import { Platform } from 'react-native';
import {
  ActivityEvent,
  FoodSafetyRule,
  RefrigeratorUnit,
  TempAlert,
  TemperatureLog,
} from '../models/coldChain';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://127.0.0.1:8000');

export interface BootstrapPayload {
  refrigerators: RefrigeratorUnit[];
  tempLogs: TemperatureLog[];
  alerts: TempAlert[];
  safetyRules: FoodSafetyRule[];
  activityEvents: ActivityEvent[];
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 3500
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`API ${res.status}: ${path}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export function fetchBootstrapData(): Promise<BootstrapPayload> {
  return requestJson<BootstrapPayload>('/api/bootstrap');
}

export function apiCreateRefrigerator(unit: RefrigeratorUnit): Promise<RefrigeratorUnit> {
  return requestJson<RefrigeratorUnit>('/api/refrigerators', {
    method: 'POST',
    body: JSON.stringify(unit),
  });
}

export function apiUpdateRefrigerator(unit: RefrigeratorUnit): Promise<RefrigeratorUnit> {
  return requestJson<RefrigeratorUnit>(`/api/refrigerators/${unit.id}`, {
    method: 'PUT',
    body: JSON.stringify(unit),
  });
}

export function apiDeleteRefrigerator(unitId: string): Promise<{ deleted: boolean }> {
  return requestJson<{ deleted: boolean }>(`/api/refrigerators/${unitId}`, {
    method: 'DELETE',
  });
}

export function apiCreateTemperatureLog(log: TemperatureLog): Promise<TemperatureLog> {
  return requestJson<TemperatureLog>('/api/logs', {
    method: 'POST',
    body: JSON.stringify(log),
  });
}

export function apiCreateAlert(alert: TempAlert): Promise<TempAlert> {
  return requestJson<TempAlert>('/api/alerts', {
    method: 'POST',
    body: JSON.stringify(alert),
  });
}

export function apiAcknowledgeAlert(alertId: string): Promise<{ acknowledged: boolean }> {
  return requestJson<{ acknowledged: boolean }>(`/api/alerts/${alertId}/acknowledge`, {
    method: 'POST',
  });
}

export function apiUpdateSafetyRule(
  ruleId: string,
  patch: Partial<FoodSafetyRule>
): Promise<FoodSafetyRule> {
  return requestJson<FoodSafetyRule>(`/api/rules/${ruleId}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export function apiResetSafetyRules(): Promise<FoodSafetyRule[]> {
  return requestJson<FoodSafetyRule[]>('/api/rules/reset', {
    method: 'POST',
  });
}

export function apiCreateActivityEvent(event: ActivityEvent): Promise<ActivityEvent> {
  return requestJson<ActivityEvent>('/api/activity', {
    method: 'POST',
    body: JSON.stringify(event),
  });
}
