import React from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RefrigeratorUnit, TempAlert } from '../models/coldChain';
import { AppTheme } from '../theme/theme';
import { TempSparkline } from './TempSparkline';

interface RefrigeratorDetailModalProps {
  unit: RefrigeratorUnit | null;
  alerts: TempAlert[];
  theme: AppTheme;
  canManageUnits: boolean;
  onClose: () => void;
  onEdit: (unit: RefrigeratorUnit) => void;
  onLogTemp: (unit: RefrigeratorUnit) => void;
  onDelete: (unitId: string) => void;
}

export const RefrigeratorDetailModal: React.FC<RefrigeratorDetailModalProps> = ({
  unit,
  alerts,
  theme,
  canManageUnits,
  onClose,
  onEdit,
  onLogTemp,
  onDelete,
}) => {
  const c = theme.colors;
  if (!unit) return null;

  const statusStyle =
    unit.status === 'critical'
      ? { color: c.danger, bg: c.dangerSoft, label: 'Critical' }
      : unit.status === 'warning'
      ? { color: c.warning, bg: c.warningSoft, label: 'Warning' }
      : { color: c.success, bg: c.successSoft, label: 'Optimal' };

  const unitAlerts = alerts.filter((a) => a.unitId === unit.id);
  const minHist = Math.min(...unit.historyC);
  const maxHist = Math.max(...unit.historyC);

  const confirmDelete = () => {
    Alert.alert(
      'Delete Refrigerator',
      `Remove "${unit.name}" and its alerts from your monitor?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDelete(unit.id);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal visible={Boolean(unit)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: c.surface }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />

          <View style={styles.header}>
            <View style={styles.titleCol}>
              <View style={[styles.statusPill, { backgroundColor: statusStyle.bg }]}>
                <View style={[styles.dot, { backgroundColor: statusStyle.color }]} />
                <Text style={[styles.statusText, { color: statusStyle.color }]}>
                  {statusStyle.label}
                </Text>
              </View>
              <Text style={[styles.title, { color: c.text }]}>{unit.name}</Text>
              <Text style={[styles.subtitle, { color: c.textMuted }]}>
                {unit.location} · {unit.type}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: c.surfaceMuted }]}
            >
              <Ionicons name="close" size={18} color={c.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* Temperature Hero */}
            <View style={[styles.heroCard, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
              <View>
                <Text style={[styles.heroLabel, { color: c.textMuted }]}>CURRENT TEMPERATURE</Text>
                <Text
                  style={[
                    styles.heroTemp,
                    { color: unit.status === 'optimal' ? c.text : statusStyle.color },
                  ]}
                >
                  {unit.currentTempC.toFixed(1)}°C
                </Text>
                <Text style={[styles.heroRange, { color: c.textSecondary }]}>
                  Target: {unit.targetMinC}°C to {unit.targetMaxC}°C
                </Text>
              </View>
              <TempSparkline
                values={unit.historyC}
                color={statusStyle.color}
                trackColor={c.surface}
              />
            </View>

            {/* Telemetry Grid */}
            <View style={styles.grid}>
              <View style={[styles.metricBox, { backgroundColor: c.surfaceMuted }]}>
                <Ionicons name="water-outline" size={18} color={c.accent} />
                <Text style={[styles.metricVal, { color: c.text }]}>{unit.humidityPct}%</Text>
                <Text style={[styles.metricLbl, { color: c.textMuted }]}>Humidity</Text>
              </View>
              <View style={[styles.metricBox, { backgroundColor: c.surfaceMuted }]}>
                <Ionicons
                  name={unit.doorOpen ? 'lock-open-outline' : 'lock-closed-outline'}
                  size={18}
                  color={unit.doorOpen ? c.warning : c.success}
                />
                <Text
                  style={[
                    styles.metricVal,
                    { color: unit.doorOpen ? c.warning : c.text },
                  ]}
                >
                  {unit.doorOpen ? 'Open' : 'Closed'}
                </Text>
                <Text style={[styles.metricLbl, { color: c.textMuted }]}>Door Sensor</Text>
              </View>
              <View style={[styles.metricBox, { backgroundColor: c.surfaceMuted }]}>
                <Ionicons name="analytics-outline" size={18} color={c.primary} />
                <Text style={[styles.metricVal, { color: c.text }]}>
                  {minHist.toFixed(1)}° / {maxHist.toFixed(1)}°
                </Text>
                <Text style={[styles.metricLbl, { color: c.textMuted }]}>Recent Min/Max</Text>
              </View>
            </View>

            {/* Unit Alerts */}
            <Text style={[styles.sectionLabel, { color: c.textMuted }]}>
              RECENT ALERTS ({unitAlerts.length})
            </Text>
            {unitAlerts.length > 0 ? (
              unitAlerts.map((a) => (
                <View
                  key={a.id}
                  style={[styles.alertRow, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}
                >
                  <Ionicons
                    name={a.severity === 'critical' ? 'alert-circle' : a.severity === 'warning' ? 'warning' : 'information-circle'}
                    size={18}
                    color={a.severity === 'critical' ? c.danger : a.severity === 'warning' ? c.warning : c.accent}
                  />
                  <View style={styles.alertInfo}>
                    <Text style={[styles.alertTitle, { color: c.text }]}>{a.title}</Text>
                    <Text style={[styles.alertSub, { color: c.textMuted }]}>
                      {a.timestamp} · {a.tempC.toFixed(1)}°C
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={[styles.emptyAlerts, { color: c.textMuted }]}>
                No alerts recorded for this unit.
              </Text>
            )}

            {/* Action Buttons */}
            <Pressable
              onPress={() => {
                const target = unit;
                onClose();
                onLogTemp(target);
              }}
              style={({ pressed }) => [
                styles.logBtn,
                { backgroundColor: c.primarySoft, borderColor: c.primary, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Ionicons name="thermometer-outline" size={18} color={c.primary} />
              <Text style={[styles.logBtnText, { color: c.primary }]}>Record Temperature</Text>
            </Pressable>

            {canManageUnits ? (
              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => {
                    const target = unit;
                    onClose();
                    onEdit(target);
                  }}
                  style={({ pressed }) => [
                    styles.editBtn,
                    { backgroundColor: c.primary, opacity: pressed ? 0.9 : 1 },
                  ]}
                >
                  <Ionicons name="create-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.editText}>Edit Unit</Text>
                </Pressable>

                <Pressable
                  onPress={confirmDelete}
                  style={({ pressed }) => [
                    styles.deleteBtn,
                    {
                      backgroundColor: c.dangerSoft,
                      borderColor: c.danger,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <Ionicons name="trash-outline" size={18} color={c.danger} />
                  <Text style={[styles.deleteText, { color: c.danger }]}>Delete</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={[styles.emptyAlerts, { color: c.textMuted }]}>
                Administrator permission required to edit or delete this unit.
              </Text>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 16, 14, 0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
    maxHeight: '88%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  titleCol: {
    flex: 1,
    gap: 4,
  },
  statusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: 14,
    paddingBottom: 8,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  heroLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  heroTemp: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.9,
    marginVertical: 2,
  },
  heroRange: {
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
  },
  metricBox: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '800',
  },
  metricLbl: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginTop: 2,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  alertInfo: {
    flex: 1,
    gap: 2,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  alertSub: {
    fontSize: 11,
  },
  emptyAlerts: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 4,
  },
  logBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  editBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
  },
  editText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  deleteText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
