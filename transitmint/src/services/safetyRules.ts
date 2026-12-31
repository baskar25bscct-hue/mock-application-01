import {
  FoodSafetyRule,
  RefrigeratorUnit,
  SafetyClassification,
} from '../models/coldChain';

export const DEFAULT_SAFETY_RULES: FoodSafetyRule[] = [
  {
    id: 'rule-chilled',
    name: 'HACCP Chilled Foods',
    unitTypes: ['Walk-in Cooler', 'Transit Reefer', 'Display Chiller'],
    warningBufferC: 0.0,
    criticalBufferC: 3.0,
    dangerZoneMinC: 5.0,
    dangerZoneMaxC: 60.0,
    enabled: true,
  },
  {
    id: 'rule-frozen',
    name: 'HACCP Deep Freeze',
    unitTypes: ['Cold Storage'],
    warningBufferC: 0.5,
    criticalBufferC: 3.0,
    dangerZoneMinC: -12.0,
    dangerZoneMaxC: null,
    enabled: true,
  },
];

export function getRuleForUnit(
  unit: RefrigeratorUnit,
  rules: FoodSafetyRule[]
): FoodSafetyRule | undefined {
  return rules.find((r) => r.enabled && r.unitTypes.includes(unit.type));
}

export function classifyTemperatureReading(
  tempC: number,
  unit: RefrigeratorUnit,
  rules: FoodSafetyRule[]
): SafetyClassification {
  const rule = getRuleForUnit(unit, rules);
  const warningBuffer = rule ? rule.warningBufferC : 0;
  const criticalBuffer = rule ? rule.criticalBufferC : 3;
  const ruleName = rule ? rule.name : 'Target Range Fallback';

  const highDiff = tempC - unit.targetMaxC;
  const lowDiff = unit.targetMinC - tempC;

  // Check absolute food safety danger zone first if configured on active rule.
  if (
    rule &&
    rule.dangerZoneMinC !== null &&
    tempC >= rule.dangerZoneMinC &&
    (rule.dangerZoneMaxC === null || tempC <= rule.dangerZoneMaxC) &&
    tempC > unit.targetMaxC + criticalBuffer
  ) {
    return {
      status: 'critical',
      ruleName,
      reason: `In danger zone (≥${rule.dangerZoneMinC.toFixed(1)}°C) and ${highDiff.toFixed(1)}°C above max.`,
      recommendedAction: 'Quarantine affected stock and inspect refrigeration immediately.',
    };
  }

  if (highDiff >= criticalBuffer) {
    return {
      status: 'critical',
      ruleName,
      reason: `${highDiff.toFixed(1)}°C above max target (${unit.targetMaxC}°C).`,
      recommendedAction: 'Move perishables to backup cooling and dispatch maintenance.',
    };
  }

  if (lowDiff >= criticalBuffer) {
    return {
      status: 'critical',
      ruleName,
      reason: `${lowDiff.toFixed(1)}°C below min target (${unit.targetMinC}°C).`,
      recommendedAction: 'Check thermostat calibration to prevent freeze damage.',
    };
  }

  if (highDiff > warningBuffer) {
    return {
      status: 'warning',
      ruleName,
      reason: `${highDiff.toFixed(1)}°C above target range (${unit.targetMaxC}°C).`,
      recommendedAction: 'Verify door seal and re-check temperature in 15 minutes.',
    };
  }

  if (lowDiff > warningBuffer) {
    return {
      status: 'warning',
      ruleName,
      reason: `${lowDiff.toFixed(1)}°C below target range (${unit.targetMinC}°C).`,
      recommendedAction: 'Monitor unit cooling cycle and verify sensor placement.',
    };
  }

  if (unit.doorOpen) {
    return {
      status: 'warning',
      ruleName,
      reason: 'Door sensor open — temperature drift risk.',
      recommendedAction: 'Close door firmly and re-verify reading.',
    };
  }

  return {
    status: 'optimal',
    ruleName,
    reason: `Compliant with ${ruleName} (${unit.targetMinC}°C–${unit.targetMaxC}°C).`,
    recommendedAction: 'No action required.',
  };
}
