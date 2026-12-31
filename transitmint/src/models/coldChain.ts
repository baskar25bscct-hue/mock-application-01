export type UnitStatus = 'optimal' | 'warning' | 'critical';

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface RefrigeratorUnit {
  id: string;
  name: string;
  location: string;
  type: 'Walk-in Cooler' | 'Transit Reefer' | 'Display Chiller' | 'Cold Storage';
  currentTempC: number;
  targetMinC: number;
  targetMaxC: number;
  humidityPct: number;
  doorOpen: boolean;
  lastUpdated: string;
  status: UnitStatus;
  historyC: number[];
}

export interface TempAlert {
  id: string;
  unitId: string;
  unitName: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  tempC: number;
  timestamp: string;
  acknowledged: boolean;
}

export interface TemperatureLog {
  id: string;
  unitId: string;
  unitName: string;
  tempC: number;
  recordedAt: string;
  dateLabel: string;
  timeLabel: string;
  note: string;
  status: UnitStatus;
  classificationReason?: string;
}

export interface FoodSafetyRule {
  id: string;
  name: string;
  unitTypes: RefrigeratorUnit['type'][];
  warningBufferC: number;
  criticalBufferC: number;
  dangerZoneMinC: number | null;
  dangerZoneMaxC: number | null;
  enabled: boolean;
}

export interface SafetyClassification {
  status: UnitStatus;
  ruleName: string;
  reason: string;
  recommendedAction: string;
}

export type ActivityCategory =
  | 'auth'
  | 'unit'
  | 'temperature'
  | 'alert'
  | 'rule'
  | 'system';

export interface ActivityEvent {
  id: string;
  category: ActivityCategory;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical';
}
