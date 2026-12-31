import { ActivityCategory, ActivityEvent } from '../models/coldChain';

export function createActivityEvent(params: {
  category: ActivityCategory;
  title: string;
  description: string;
  actor?: string;
  severity?: ActivityEvent['severity'];
}): ActivityEvent {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  return {
    id: `act-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    category: params.category,
    title: params.title,
    description: params.description,
    actor: params.actor?.trim() || 'System',
    timestamp: `${date} · ${time}`,
    severity: params.severity ?? 'info',
  };
}

export const INITIAL_ACTIVITY_EVENTS: ActivityEvent[] = [
  {
    id: 'act-init-1',
    category: 'alert',
    title: 'Critical Excursion Detected',
    description: 'Deep Freeze Unit 1 reached -11.2°C (above -16.0°C max threshold).',
    actor: 'System',
    timestamp: '2026-12-31 · 11:40',
    severity: 'critical',
  },
  {
    id: 'act-init-2',
    category: 'rule',
    title: 'HACCP Default Rules Loaded',
    description: 'Active rules: HACCP Chilled Foods and HACCP Deep Freeze.',
    actor: 'System',
    timestamp: '2026-12-31 · 08:00',
    severity: 'info',
  },
  {
    id: 'act-init-3',
    category: 'system',
    title: 'Cold-Chain Monitor Initialized',
    description: '4 refrigerator units connected for offline telemetry monitoring.',
    actor: 'System',
    timestamp: '2026-12-31 · 07:59',
    severity: 'info',
  },
];
