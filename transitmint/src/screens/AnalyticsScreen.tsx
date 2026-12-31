import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RefrigeratorUnit, TemperatureLog } from '../models/coldChain';
import { AppTheme } from '../theme/theme';

interface AnalyticsScreenProps {
  theme: AppTheme;
  refrigerators: RefrigeratorUnit[];
  tempLogs: TemperatureLog[];
}

export const AnalyticsScreen: React.FC<AnalyticsScreenProps> = ({
  theme,
  refrigerators,
  tempLogs,
}) => {
  const c = theme.colors;
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');

  const selectedUnit = refrigerators.find((u) => u.id === selectedUnitId);

  const series = useMemo(() => {
    if (selectedUnit) {
      const unitLogs = tempLogs
        .filter((l) => l.unitId === selectedUnit.id)
        .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));

      const points =
        unitLogs.length >= 2
          ? unitLogs.map((l) => ({
              label: l.timeLabel,
              tempC: l.tempC,
              status: l.status,
            }))
          : selectedUnit.historyC.map((tempC, idx) => {
              const highDiff = tempC - selectedUnit.targetMaxC;
              const lowDiff = selectedUnit.targetMinC - tempC;
              const status =
                highDiff >= 3 || lowDiff >= 3
                  ? ('critical' as const)
                  : highDiff > 0 || lowDiff > 0
                  ? ('warning' as const)
                  : ('optimal' as const);
              return { label: `T-${selectedUnit.historyC.length - 1 - idx}`, tempC, status };
            });

      return points;
    }

    // Fleet average across units at each history index
    const maxLen = Math.max(...refrigerators.map((u) => u.historyC.length), 0);
    const fleetPoints: {
      label: string;
      tempC: number;
      status: 'optimal' | 'warning' | 'critical';
    }[] = [];

    for (let i = 0; i < maxLen; i += 1) {
      const vals = refrigerators
        .map((u) => u.historyC[i])
        .filter((v): v is number => typeof v === 'number');
      if (vals.length === 0) continue;
      const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
      const anyCrit = refrigerators.some((u) => {
        const v = u.historyC[i];
        if (typeof v !== 'number') return false;
        return v - u.targetMaxC >= 3 || u.targetMinC - v >= 3;
      });
      const anyWarn = refrigerators.some((u) => {
        const v = u.historyC[i];
        if (typeof v !== 'number') return false;
        return v > u.targetMaxC || v < u.targetMinC;
      });
      fleetPoints.push({
        label: i === maxLen - 1 ? 'Now' : `-${maxLen - 1 - i}`,
        tempC: Number(avg.toFixed(1)),
        status: anyCrit ? 'critical' : anyWarn ? 'warning' : 'optimal',
      });
    }
    return fleetPoints;
  }, [refrigerators, selectedUnit, tempLogs]);

  const stats = useMemo(() => {
    const vals = series.map((p) => p.tempC);
    if (vals.length === 0) {
      return {
        avg: 0,
        min: 0,
        max: 0,
        spread: 0,
        delta: 0,
        trend: 'Stable' as const,
        optimalCount: 0,
        warningCount: 0,
        criticalCount: 0,
        compliancePct: 100,
      };
    }

    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const delta = vals[vals.length - 1] - vals[0];
    const trend =
      delta >= 0.6 ? ('Rising' as const) : delta <= -0.6 ? ('Falling' as const) : ('Stable' as const);

    const optimalCount = series.filter((p) => p.status === 'optimal').length;
    const warningCount = series.filter((p) => p.status === 'warning').length;
    const criticalCount = series.filter((p) => p.status === 'critical').length;
    const compliancePct = Math.round((optimalCount / series.length) * 100);

    return {
      avg,
      min,
      max,
      spread: max - min,
      delta,
      trend,
      optimalCount,
      warningCount,
      criticalCount,
      compliancePct,
    };
  }, [series]);

  const chartMin = Math.min(...series.map((p) => p.tempC), 0);
  const chartMax = Math.max(...series.map((p) => p.tempC), 1);
  const chartRange = Math.max(1, chartMax - chartMin);

  const getColor = (status: 'optimal' | 'warning' | 'critical') =>
    status === 'critical' ? c.danger : status === 'warning' ? c.warning : c.success;

  const trendMeta =
    stats.trend === 'Rising'
      ? { icon: 'trending-up' as const, color: c.danger, bg: c.dangerSoft }
      : stats.trend === 'Falling'
      ? { icon: 'trending-down' as const, color: c.accent, bg: c.accentSoft }
      : { icon: 'remove-outline' as const, color: c.success, bg: c.successSoft };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.text }]}>Temp Analytics</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          Charts, averages & cold-chain trend analysis
        </Text>
      </View>

      {/* Unit Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <Pressable
          onPress={() => setSelectedUnitId('all')}
          style={[
            styles.chip,
            {
              backgroundColor: selectedUnitId === 'all' ? c.primary : c.surface,
              borderColor: selectedUnitId === 'all' ? c.primary : c.border,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              { color: selectedUnitId === 'all' ? '#FFFFFF' : c.textSecondary },
            ]}
          >
            Fleet Average
          </Text>
        </Pressable>
        {refrigerators.map((u) => {
          const active = u.id === selectedUnitId;
          return (
            <Pressable
              key={u.id}
              onPress={() => setSelectedUnitId(u.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#FFFFFF' : c.textSecondary },
                ]}
              >
                {u.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Average & KPI Cards */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.textMuted }]}>AVG TEMP</Text>
          <Text style={[styles.kpiValue, { color: c.text }]}>{stats.avg.toFixed(1)}°C</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.textMuted }]}>MIN / MAX</Text>
          <Text style={[styles.kpiValueSmall, { color: c.text }]}>
            {stats.min.toFixed(1)}° / {stats.max.toFixed(1)}°
          </Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.textMuted }]}>COMPLIANCE</Text>
          <Text
            style={[
              styles.kpiValue,
              { color: stats.compliancePct >= 80 ? c.success : c.warning },
            ]}
          >
            {stats.compliancePct}%
          </Text>
        </View>
      </View>

      {/* Bar Trend Chart */}
      <View style={[styles.chartCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.chartHeader}>
          <Text style={[styles.cardTitle, { color: c.text }]}>
            {selectedUnit ? `${selectedUnit.name} Trend` : 'Fleet Temperature Trend'}
          </Text>
          {selectedUnit && (
            <Text style={[styles.rangeHint, { color: c.textMuted }]}>
              Target {selectedUnit.targetMinC}°–{selectedUnit.targetMaxC}°C
            </Text>
          )}
        </View>

        <View style={styles.barsArea}>
          {series.map((pt, idx) => {
            const pct = 22 + ((pt.tempC - chartMin) / chartRange) * 78;
            const barColor = getColor(pt.status);
            return (
              <View key={`${pt.label}-${idx}`} style={styles.barCol}>
                <Text style={[styles.barVal, { color: c.textSecondary }]}>
                  {pt.tempC.toFixed(1)}°
                </Text>
                <View style={[styles.barTrack, { backgroundColor: c.surfaceMuted }]}>
                  <View
                    style={[
                      styles.barFill,
                      { height: `${pct}%`, backgroundColor: barColor },
                    ]}
                  />
                </View>
                <Text style={[styles.barLbl, { color: c.textMuted }]} numberOfLines={1}>
                  {pt.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Trend Analysis Summary */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.trendTop}>
          <View style={[styles.trendIcon, { backgroundColor: trendMeta.bg }]}>
            <Ionicons name={trendMeta.icon} size={20} color={trendMeta.color} />
          </View>
          <View style={styles.trendCopy}>
            <Text style={[styles.cardTitle, { color: c.text }]}>
              Trend: {stats.trend} ({stats.delta >= 0 ? '+' : ''}
              {stats.delta.toFixed(1)}°C)
            </Text>
            <Text style={[styles.trendSub, { color: c.textMuted }]}>
              Spread / volatility: {stats.spread.toFixed(1)}°C across {series.length} readings
            </Text>
          </View>
        </View>
        <Text style={[styles.insightText, { color: c.textSecondary }]}>
          {stats.trend === 'Rising'
            ? 'Temperature is climbing over the recent window. Inspect door seals, airflow, and compressor cycling.'
            : stats.trend === 'Falling'
            ? 'Cooling is recovering smoothly. Continue routine checks to avoid over-freezing below target.'
            : 'Temperature remained steady with minimal drift. Maintain current monitoring schedule.'}
        </Text>
      </View>

      {/* Safety Status Distribution */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Status Distribution</Text>
        <View style={[styles.stackedBar, { backgroundColor: c.surfaceMuted }]}>
          {stats.optimalCount > 0 && (
            <View
              style={{
                flex: stats.optimalCount,
                backgroundColor: c.success,
              }}
            />
          )}
          {stats.warningCount > 0 && (
            <View
              style={{
                flex: stats.warningCount,
                backgroundColor: c.warning,
              }}
            />
          )}
          {stats.criticalCount > 0 && (
            <View
              style={{
                flex: stats.criticalCount,
                backgroundColor: c.danger,
              }}
            />
          )}
        </View>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: c.success }]} />
            <Text style={[styles.legendText, { color: c.textSecondary }]}>
              Optimal ({stats.optimalCount})
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: c.warning }]} />
            <Text style={[styles.legendText, { color: c.textSecondary }]}>
              Warning ({stats.warningCount})
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: c.danger }]} />
            <Text style={[styles.legendText, { color: c.textSecondary }]}>
              Critical ({stats.criticalCount})
            </Text>
          </View>
        </View>
      </View>

      {/* Unit Averages Comparison */}
      <Text style={[styles.sectionTitle, { color: c.text }]}>Unit Averages</Text>
      <View style={[styles.tableCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        {refrigerators.map((u, idx) => {
          const avg =
            u.historyC.reduce((s, v) => s + v, 0) / Math.max(1, u.historyC.length);
          const diff =
            u.historyC.length >= 2
              ? u.historyC[u.historyC.length - 1] - u.historyC[0]
              : 0;
          const color = getColor(u.status);
          return (
            <Pressable
              key={u.id}
              onPress={() => setSelectedUnitId(u.id)}
              style={[
                styles.tableRow,
                idx < refrigerators.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: c.border,
                },
              ]}
            >
              <View style={styles.unitCol}>
                <Text style={[styles.unitName, { color: c.text }]} numberOfLines={1}>
                  {u.name}
                </Text>
                <Text style={[styles.unitMeta, { color: c.textMuted }]}>
                  Target {u.targetMinC}° to {u.targetMaxC}°C
                </Text>
              </View>
              <View style={styles.avgCol}>
                <Text style={[styles.avgText, { color }]}>{avg.toFixed(1)}°C</Text>
                <Text style={[styles.deltaText, { color: c.textMuted }]}>
                  {diff >= 0.5 ? '↑' : diff <= -0.5 ? '↓' : '→'} {diff >= 0 ? '+' : ''}
                  {diff.toFixed(1)}°
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 28,
    gap: 14,
  },
  header: {
    marginTop: 4,
    gap: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  kpiCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  kpiValueSmall: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 3,
  },
  chartCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  rangeHint: {
    fontSize: 11,
    fontWeight: '600',
  },
  barsArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 150,
    gap: 6,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    gap: 5,
  },
  barVal: {
    fontSize: 9,
    fontWeight: '700',
  },
  barTrack: {
    flex: 1,
    width: '68%',
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barLbl: {
    fontSize: 10,
    fontWeight: '600',
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 10,
  },
  trendTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  trendIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trendCopy: {
    flex: 1,
    gap: 2,
  },
  trendSub: {
    fontSize: 12,
  },
  insightText: {
    fontSize: 13,
    lineHeight: 19,
  },
  stackedBar: {
    height: 12,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 2,
  },
  tableCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 10,
  },
  unitCol: {
    flex: 1,
    gap: 2,
  },
  unitName: {
    fontSize: 14,
    fontWeight: '700',
  },
  unitMeta: {
    fontSize: 11,
  },
  avgCol: {
    alignItems: 'flex-end',
    gap: 1,
  },
  avgText: {
    fontSize: 15,
    fontWeight: '800',
  },
  deltaText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
