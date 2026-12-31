export type TransitMode = 'metro' | 'bus' | 'rail' | 'ferry';

export type TabKey = 'home' | 'planner' | 'passes' | 'history';

export type PassStatus = 'active' | 'expiring' | 'expired';

export interface TransitPass {
  id: string;
  name: string;
  code: string;
  mode: TransitMode | 'all';
  zone: string;
  price: number;
  startDate: string;
  endDate: string;
  daysLeft: number;
  ridesUsed: number;
  ridesLimit: number | null; // null = unlimited
  status: PassStatus;
  autoRenew: boolean;
}

export interface TripLog {
  id: string;
  route: string;
  from: string;
  to: string;
  mode: TransitMode;
  fare: number;
  savedWithPass: number;
  dateLabel: string;
  timeLabel: string;
  usedPassName?: string;
}

export interface RoutePreset {
  id: string;
  label: string;
  from: string;
  to: string;
  mode: TransitMode;
  fare: number;
}
