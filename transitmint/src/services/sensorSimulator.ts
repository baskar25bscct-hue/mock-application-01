import {
  FoodSafetyRule,
  RefrigeratorUnit,
  TemperatureLog,
} from '../models/coldChain';
import { classifyTemperatureReading } from './safetyRules';

export type SimulationScenario = 'auto' | 'normal' | 'warning' | 'critical';

const NOTES_BY_SCENARIO: Record<Exclude<SimulationScenario, 'auto'>, string[]> = {
  normal: [
    'Simulated sensor poll — steady cooling cycle.',
    'Simulated telemetry — airflow and door seal normal.',
    'Automated test reading within safe band.',
  ],
  warning: [
    'Simulated sensor drift — brief door opening detected.',
    'Automated test reading slightly above target threshold.',
    'Simulated telemetry — defrost recovery in progress.',
  ],
  critical: [
    'Simulated critical excursion — compressor fault test.',
    'Automated test alert — high temperature spike.',
    'Simulated sensor failure scenario for alert verification.',
  ],
};

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTime(d: Date): string {
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

export function generateSimulatedReading(
  unit: RefrigeratorUnit,
  rules: FoodSafetyRule[],
  scenario: SimulationScenario = 'auto',
  timestamp: Date = new Date()
): TemperatureLog {
  let effectiveScenario: Exclude<SimulationScenario, 'auto'>;
  if (scenario === 'auto') {
    const roll = Math.random();
    effectiveScenario = roll < 0.62 ? 'normal' : roll < 0.85 ? 'warning' : 'critical';
  } else {
    effectiveScenario = scenario;
  }

  let tempC: number;
  if (effectiveScenario === 'normal') {
    const pad = Math.min(0.4, (unit.targetMaxC - unit.targetMinC) * 0.15);
    tempC = round1(randomBetween(unit.targetMinC + pad, unit.targetMaxC - pad));
  } else if (effectiveScenario === 'warning') {
    tempC = round1(unit.targetMaxC + randomBetween(0.6, 2.2));
  } else {
    tempC = round1(unit.targetMaxC + randomBetween(3.5, 6.5));
  }

  const classification = classifyTemperatureReading(tempC, unit, rules);
  const dateLabel = formatDate(timestamp);
  const timeLabel = formatTime(timestamp);

  return {
    id: `sim-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    unitId: unit.id,
    unitName: unit.name,
    tempC,
    recordedAt: `${dateLabel}T${timeLabel}:00`,
    dateLabel,
    timeLabel,
    note: pickRandom(NOTES_BY_SCENARIO[effectiveScenario]),
    status: classification.status,
    classificationReason: classification.reason,
  };
}

export function generateBatchReadings(
  units: RefrigeratorUnit[],
  rules: FoodSafetyRule[],
  countPerUnit = 1
): TemperatureLog[] {
  const results: TemperatureLog[] = [];
  const now = Date.now();

  units.forEach((unit, uIdx) => {
    for (let i = 0; i < countPerUnit; i += 1) {
      const ts = new Date(now - (i * 15 + uIdx * 2) * 60 * 1000);
      results.push(generateSimulatedReading(unit, rules, 'auto', ts));
    }
  });

  return results.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}
