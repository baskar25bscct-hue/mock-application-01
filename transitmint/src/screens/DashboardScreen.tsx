import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  FoodSafetyRule,
  RefrigeratorUnit,
  TempAlert,
  TemperatureLog,
  UnitStatus,
} from '../models/coldChain';
import { AppTheme } from '../theme/theme';
import { TempSparkline } from '../components/TempSparkline';
import { RefrigeratorFormModal } from '../components/RefrigeratorFormModal';
import { RefrigeratorDetailModal } from '../components/RefrigeratorDetailModal';
import { LogTempModal } from '../components/LogTempModal';
import { SafetyRulesModal } from '../components/SafetyRulesModal';
import { SimulationScenario } from '../services/sensorSimulator';
import { UserRole } from '../services/authService';

interface DashboardScreenProps {
  theme: AppTheme;
  userName?: string;
  userRole: UserRole;
  canManageUnits: boolean;
  canManageRules: boolean;
  canSimulate: boolean;
  apiOnline: boolean;
  refrigerators: RefrigeratorUnit[];
  alerts: TempAlert[];
  tempLogs: TemperatureLog[];
  safetyRules: FoodSafetyRule[];
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  onToggleTheme: () => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onAddRefrigerator: (unit: RefrigeratorUnit) => void;
  onUpdateRefrigerator: (unit: RefrigeratorUnit) => void;
  onDeleteRefrigerator: (unitId: string) => void;
  onLogTemperature: (log: TemperatureLog) => void;
  onSimulateSensor: (mode: SimulationScenario | 'batch') => void;
  onUpdateRule: (ruleId: string, patch: Partial<FoodSafetyRule>) => void;
  onResetRules: () => void;
  onLogout: () => void;
}

const STATUS_FILTERS: { key: 'all' | UnitStatus; label: string }[] = [
  { key: 'all', label: 'All Units' },
  { key: 'optimal', label: 'Optimal' },
  { key: 'warning', label: 'Warning' },
  { key: 'critical', label: 'Critical' },
];

const TYPE_FILTERS: ('all' | RefrigeratorUnit['type'])[] = [
  'all',
  'Walk-in Cooler',
  'Transit Reefer',
  'Display Chiller',
  'Cold Storage',
];

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  theme,
  userName,
  userRole,
  canManageUnits,
  canManageRules,
  canSimulate,
  apiOnline,
  refrigerators,
  alerts,
  tempLogs,
  safetyRules,
  notificationsEnabled,
  onToggleNotifications,
  onToggleTheme,
  onAcknowledgeAlert,
  onAddRefrigerator,
  onUpdateRefrigerator,
  onDeleteRefrigerator,
  onLogTemperature,
  onSimulateSensor,
  onUpdateRule,
  onResetRules,
  onLogout,
}) => {
  const c = theme.colors;
  const [statusFilter, setStatusFilter] = useState<'all' | UnitStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | RefrigeratorUnit['type']>('all');
  const [doorOpenOnly, setDoorOpenOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingUnit, setEditingUnit] = useState<RefrigeratorUnit | null>(null);
  const [logModalVisible, setLogModalVisible] = useState(false);
  const [logUnitId, setLogUnitId] = useState<string | null>(null);
  const [rulesVisible, setRulesVisible] = useState(false);
  const firstName = userName?.trim().split(' ')[0] || 'Operator';
  const selectedUnit = selectedUnitId
    ? refrigerators.find((u) => u.id === selectedUnitId) ?? null
    : null;

  const openAddModal = () => {
    setEditingUnit(null);
    setFormVisible(true);
  };

  const openEditModal = (unit: RefrigeratorUnit) => {
    setEditingUnit(unit);
    setFormVisible(true);
  };

  const openLogModal = (unit?: RefrigeratorUnit) => {
    setLogUnitId(unit?.id ?? refrigerators[0]?.id ?? null);
    setLogModalVisible(true);
  };

  const handleSaveUnit = (unit: RefrigeratorUnit, isEdit: boolean) => {
    if (isEdit) {
      onUpdateRefrigerator(unit);
    } else {
      onAddRefrigerator(unit);
    }
  };

  const activeAlerts = alerts.filter((a) => !a.acknowledged);
  const criticalCount = activeAlerts.filter((a) => a.severity === 'critical').length;
  const avgTemp =
    refrigerators.length > 0
      ? refrigerators.reduce((sum, u) => sum + u.currentTempC, 0) / refrigerators.length
      : 0;

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return refrigerators.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (typeFilter !== 'all' && u.type !== typeFilter) return false;
      if (doorOpenOnly && !u.doorOpen) return false;
      if (q) {
        const hay = `${u.name} ${u.location} ${u.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [doorOpenOnly, refrigerators, searchQuery, statusFilter, typeFilter]);

  const filteredDashboardLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tempLogs.filter((log) => {
      if (statusFilter !== 'all' && log.status !== statusFilter) return false;
      if (q) {
        const hay = `${log.unitName} ${log.note} ${log.dateLabel} ${log.classificationReason ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, statusFilter, tempLogs]);

  const hasFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    typeFilter !== 'all' ||
    doorOpenOnly;

  const clearUnitFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setDoorOpenOnly(false);
  };

  const getStatusStyle = (status: UnitStatus) => {
    if (status === 'critical') {
      return { color: c.danger, bg: c.dangerSoft, label: 'Critical' };
    }
    if (status === 'warning') {
      return { color: c.warning, bg: c.warningSoft, label: 'Warning' };
    }
    return { color: c.success, bg: c.successSoft, label: 'Optimal' };
  };

  const getSeverityStyle = (severity: TempAlert['severity']) => {
    if (severity === 'critical') {
      return { color: c.danger, bg: c.dangerSoft, icon: 'alert-circle' as const };
    }
    if (severity === 'warning') {
      return { color: c.warning, bg: c.warningSoft, icon: 'warning' as const };
    }
    return { color: c.accent, bg: c.accentSoft, icon: 'information-circle' as const };
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of TransitMint?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: onLogout },
    ]);
  };

  const openSimulatorMenu = () => {
    if (refrigerators.length === 0) return;
    Alert.alert(
      'Simulate Sensor Reading',
      'Generate mock telemetry to test charts, food safety rules, and alerts.',
      [
        { text: 'Random Reading', onPress: () => onSimulateSensor('auto') },
        { text: 'Warning Spike', onPress: () => onSimulateSensor('warning') },
        { text: 'Critical Excursion', onPress: () => onSimulateSensor('critical') },
        { text: 'Batch (All Units)', onPress: () => onSimulateSensor('batch') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.greetingRow}>
            <Text style={[styles.greeting, { color: c.textMuted }]}>Good morning, {firstName}</Text>
            <View
              style={[
                styles.rolePill,
                { backgroundColor: userRole === 'admin' ? c.primarySoft : c.surfaceMuted },
              ]}
            >
              <Text
                style={[
                  styles.rolePillText,
                  { color: userRole === 'admin' ? c.primary : c.textSecondary },
                ]}
              >
                {userRole === 'admin' ? 'ADMIN' : 'USER'}
              </Text>
            </View>
            <View
              style={[
                styles.rolePill,
                { backgroundColor: apiOnline ? c.successSoft : c.surfaceMuted },
              ]}
            >
              <Text
                style={[
                  styles.rolePillText,
                  { color: apiOnline ? c.success : c.textMuted },
                ]}
              >
                {apiOnline ? 'API LIVE' : 'OFFLINE'}
              </Text>
            </View>
          </View>
          <Text style={[styles.brand, { color: c.text }]}>Cold-Chain Monitor</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={onToggleNotifications}
            accessibilityLabel="Toggle alert notifications"
            style={[
              styles.iconButton,
              {
                backgroundColor: notificationsEnabled ? c.primarySoft : c.surface,
                borderColor: notificationsEnabled ? c.primary : c.border,
              },
            ]}
          >
            <Ionicons
              name={notificationsEnabled ? 'notifications' : 'notifications-off-outline'}
              size={18}
              color={notificationsEnabled ? c.primary : c.textMuted}
            />
          </Pressable>
          {canManageRules && (
            <Pressable
              onPress={() => setRulesVisible(true)}
              accessibilityLabel="Configure food safety rules"
              style={[styles.iconButton, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Ionicons name="shield-checkmark-outline" size={19} color={c.primary} />
            </Pressable>
          )}
          <Pressable
            onPress={onToggleTheme}
            accessibilityLabel="Toggle light or dark theme"
            style={[styles.iconButton, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <Ionicons
              name={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
              size={19}
              color={c.text}
            />
          </Pressable>
          <Pressable
            onPress={confirmLogout}
            accessibilityLabel="Sign out"
            style={[styles.iconButton, { backgroundColor: c.surface, borderColor: c.border }]}
          >
            <Ionicons name="log-out-outline" size={19} color={c.danger} />
          </Pressable>
        </View>
      </View>

      {/* Active Critical/Warning Banner */}
      {activeAlerts.length > 0 && (
        <View
          style={[
            styles.alertBanner,
            {
              backgroundColor: criticalCount > 0 ? c.dangerSoft : c.warningSoft,
              borderColor: criticalCount > 0 ? c.danger : c.warning,
            },
          ]}
        >
          <Ionicons
            name={criticalCount > 0 ? 'alert-circle' : 'warning'}
            size={20}
            color={criticalCount > 0 ? c.danger : c.warning}
          />
          <View style={styles.bannerCopy}>
            <Text
              style={[
                styles.bannerTitle,
                { color: criticalCount > 0 ? c.danger : c.warning },
              ]}
            >
              {activeAlerts.length} Active Temperature Alert{activeAlerts.length === 1 ? '' : 's'}
            </Text>
            <Text style={[styles.bannerSub, { color: c.textSecondary }]} numberOfLines={1}>
              {activeAlerts[0].unitName}: {activeAlerts[0].title}
            </Text>
          </View>
        </View>
      )}

      {/* KPI Strip */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.statIconWrap, { backgroundColor: c.primarySoft }]}>
            <Ionicons name="snow-outline" size={16} color={c.primary} />
          </View>
          <Text style={[styles.statValue, { color: c.text }]}>{refrigerators.length}</Text>
          <Text style={[styles.statLabel, { color: c.textMuted }]}>Units Online</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.statIconWrap, { backgroundColor: c.accentSoft }]}>
            <Ionicons name="thermometer-outline" size={16} color={c.accent} />
          </View>
          <Text style={[styles.statValue, { color: c.text }]}>
            {avgTemp.toFixed(1)}°C
          </Text>
          <Text style={[styles.statLabel, { color: c.textMuted }]}>Fleet Avg</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View
            style={[
              styles.statIconWrap,
              { backgroundColor: activeAlerts.length > 0 ? c.dangerSoft : c.successSoft },
            ]}
          >
            <Ionicons
              name={activeAlerts.length > 0 ? 'warning-outline' : 'checkmark-circle-outline'}
              size={16}
              color={activeAlerts.length > 0 ? c.danger : c.success}
            />
          </View>
          <Text
            style={[
              styles.statValue,
              { color: activeAlerts.length > 0 ? c.danger : c.success },
            ]}
          >
            {activeAlerts.length}
          </Text>
          <Text style={[styles.statLabel, { color: c.textMuted }]}>Active Alerts</Text>
        </View>
      </View>

      {/* Refrigerators Section */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Refrigerators</Text>
        <View style={styles.headerBtnGroup}>
          {canSimulate && (
            <Pressable
              onPress={openSimulatorMenu}
              disabled={refrigerators.length === 0}
              accessibilityLabel="Simulate sensor reading"
              style={[
                styles.logTempChip,
                {
                  backgroundColor: c.accentSoft,
                  opacity: refrigerators.length === 0 ? 0.5 : 1,
                },
              ]}
            >
              <Ionicons name="pulse-outline" size={14} color={c.accent} />
              <Text style={[styles.logTempChipText, { color: c.accent }]}>Simulate</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => openLogModal()}
            disabled={refrigerators.length === 0}
            style={[
              styles.logTempChip,
              {
                backgroundColor: c.primarySoft,
                opacity: refrigerators.length === 0 ? 0.5 : 1,
              },
            ]}
          >
            <Ionicons name="thermometer-outline" size={14} color={c.primary} />
            <Text style={[styles.logTempChipText, { color: c.primary }]}>Log Temp</Text>
          </Pressable>
          {canManageUnits && (
            <Pressable
              onPress={openAddModal}
              style={[styles.addUnitBtn, { backgroundColor: c.primary }]}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.addUnitText}>Add Unit</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBox, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search-outline" size={18} color={c.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search refrigerators, locations, or readings..."
          placeholderTextColor={c.textMuted}
          style={[styles.searchInput, { color: c.text }]}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={c.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {STATUS_FILTERS.map((f) => {
          const active = f.key === statusFilter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setStatusFilter(f.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? '#FFFFFF' : c.textSecondary },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <Pressable
          onPress={() => setDoorOpenOnly((v) => !v)}
          style={[
            styles.filterChip,
            {
              backgroundColor: doorOpenOnly ? c.warningSoft : c.surface,
              borderColor: doorOpenOnly ? c.warning : c.border,
            },
          ]}
        >
          <Text
            style={[
              styles.filterText,
              { color: doorOpenOnly ? c.warning : c.textSecondary },
            ]}
          >
            Door Open Only
          </Text>
        </Pressable>
        {TYPE_FILTERS.map((t) => {
          const active = typeFilter === t;
          return (
            <Pressable
              key={t}
              onPress={() => setTypeFilter(t)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? c.primarySoft : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? c.primary : c.textSecondary },
                ]}
              >
                {t === 'all' ? 'All Types' : t}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {hasFilters && (
        <Pressable onPress={clearUnitFilters} style={styles.clearFiltersBtn}>
          <Ionicons name="refresh-outline" size={14} color={c.primary} />
          <Text style={[styles.clearFiltersText, { color: c.primary }]}>
            Clear filters ({filteredUnits.length} units)
          </Text>
        </Pressable>
      )}

      <View style={styles.unitsList}>
        {filteredUnits.map((unit) => {
          const st = getStatusStyle(unit.status);
          return (
            <Pressable
              key={unit.id}
              onPress={() => setSelectedUnitId(unit.id)}
              style={({ pressed }) => [
                styles.unitCard,
                {
                  backgroundColor: c.surface,
                  borderColor: unit.status === 'critical' ? c.danger : c.border,
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
            >
              <View style={styles.unitTop}>
                <View style={styles.unitInfo}>
                  <Text style={[styles.unitName, { color: c.text }]}>{unit.name}</Text>
                  <Text style={[styles.unitLoc, { color: c.textMuted }]}>
                    {unit.location} · {unit.type}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                  <View style={[styles.statusDot, { backgroundColor: st.color }]} />
                  <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                </View>
              </View>

              <View style={styles.tempRow}>
                <View style={styles.tempMain}>
                  <Text style={[styles.tempValue, { color: unit.status === 'optimal' ? c.text : st.color }]}>
                    {unit.currentTempC.toFixed(1)}°C
                  </Text>
                  <Text style={[styles.tempRange, { color: c.textMuted }]}>
                    Target: {unit.targetMinC}°C to {unit.targetMaxC}°C
                  </Text>
                </View>
                <TempSparkline
                  values={unit.historyC}
                  color={st.color}
                  trackColor={c.surfaceMuted}
                />
              </View>

              <View style={[styles.unitFooter, { borderTopColor: c.border }]}>
                <View style={styles.metaChip}>
                  <Ionicons name="water-outline" size={14} color={c.textMuted} />
                  <Text style={[styles.metaText, { color: c.textSecondary }]}>
                    {unit.humidityPct}% RH
                  </Text>
                </View>
                <View style={styles.metaChip}>
                  <Ionicons
                    name={unit.doorOpen ? 'lock-open-outline' : 'lock-closed-outline'}
                    size={14}
                    color={unit.doorOpen ? c.warning : c.success}
                  />
                  <Text
                    style={[
                      styles.metaText,
                      { color: unit.doorOpen ? c.warning : c.textSecondary },
                    ]}
                  >
                    {unit.doorOpen ? 'Door Open' : 'Door Closed'}
                  </Text>
                </View>
                <Text style={[styles.updatedText, { color: c.textMuted }]}>
                  {unit.lastUpdated}
                </Text>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    openEditModal(unit);
                  }}
                  hitSlop={6}
                  accessibilityLabel={`Edit ${unit.name}`}
                  style={[styles.cardEditBtn, { backgroundColor: c.primarySoft }]}
                >
                  <Ionicons name="create-outline" size={14} color={c.primary} />
                  <Text style={[styles.cardEditText, { color: c.primary }]}>Edit</Text>
                </Pressable>
              </View>
            </Pressable>
          );
        })}

        {filteredUnits.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Ionicons name="snow-outline" size={30} color={c.textMuted} />
            <Text style={[styles.emptyTitle, { color: c.text }]}>No refrigerators found</Text>
            <Text style={[styles.emptySub, { color: c.textMuted }]}>
              Tap "+ Add Unit" to register a refrigerator or change your filter.
            </Text>
            {hasFilters && (
              <Pressable
                onPress={clearUnitFilters}
                style={[styles.resetEmptyBtn, { backgroundColor: c.primarySoft }]}
              >
                <Text style={[styles.resetEmptyText, { color: c.primary }]}>Reset Filters</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* Alerts Feed */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Temperature Alerts</Text>
        <Text style={[styles.sectionCount, { color: activeAlerts.length > 0 ? c.danger : c.success }]}>
          {activeAlerts.length > 0 ? `${activeAlerts.length} open` : 'All clear'}
        </Text>
      </View>

      <View style={styles.alertsList}>
        {alerts.map((alert) => {
          const sv = getSeverityStyle(alert.severity);
          return (
            <View
              key={alert.id}
              style={[
                styles.alertCard,
                {
                  backgroundColor: c.surface,
                  borderColor: c.border,
                  opacity: alert.acknowledged ? 0.68 : 1,
                },
              ]}
            >
              <View style={[styles.alertIcon, { backgroundColor: sv.bg }]}>
                <Ionicons name={sv.icon} size={19} color={sv.color} />
              </View>
              <View style={styles.alertBody}>
                <View style={styles.alertTitleRow}>
                  <Text style={[styles.alertTitle, { color: c.text }]} numberOfLines={1}>
                    {alert.title}
                  </Text>
                  <Text style={[styles.alertTemp, { color: sv.color }]}>
                    {alert.tempC.toFixed(1)}°C
                  </Text>
                </View>
                <Text style={[styles.alertMeta, { color: c.textMuted }]}>
                  {alert.unitName} · {alert.timestamp}
                </Text>
                <Text style={[styles.alertMsg, { color: c.textSecondary }]}>
                  {alert.message}
                </Text>
                {!alert.acknowledged ? (
                  <Pressable
                    onPress={() => onAcknowledgeAlert(alert.id)}
                    style={[styles.ackBtn, { backgroundColor: c.primarySoft }]}
                  >
                    <Ionicons name="checkmark-done-outline" size={14} color={c.primary} />
                    <Text style={[styles.ackText, { color: c.primary }]}>Acknowledge</Text>
                  </Pressable>
                ) : (
                  <Text style={[styles.ackedLabel, { color: c.textMuted }]}>
                    ✓ Acknowledged
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>

      {/* Temperature Logs Section */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Temperature Logs</Text>
        <Text style={[styles.sectionCount, { color: c.textMuted }]}>
          {filteredDashboardLogs.length} matching
        </Text>
      </View>

      <View style={styles.logsList}>
        {filteredDashboardLogs.slice(0, 6).map((log) => {
          const st = getStatusStyle(log.status);
          return (
            <View
              key={log.id}
              style={[styles.logCard, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={[styles.logTempBadge, { backgroundColor: st.bg }]}>
                <Text style={[styles.logTempText, { color: st.color }]}>
                  {log.tempC.toFixed(1)}°
                </Text>
              </View>
              <View style={styles.logBody}>
                <Text style={[styles.logUnit, { color: c.text }]} numberOfLines={1}>
                  {log.unitName}
                </Text>
                <Text style={[styles.logMeta, { color: c.textMuted }]}>
                  {log.dateLabel} · {log.timeLabel}
                </Text>
                <Text style={[styles.logNote, { color: c.textSecondary }]} numberOfLines={2}>
                  {log.note}
                </Text>
                {log.classificationReason ? (
                  <Text style={[styles.logReason, { color: st.color }]} numberOfLines={1}>
                    {log.classificationReason}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      <RefrigeratorDetailModal
        unit={selectedUnit}
        alerts={alerts}
        theme={theme}
        canManageUnits={canManageUnits}
        onClose={() => setSelectedUnitId(null)}
        onEdit={openEditModal}
        onLogTemp={openLogModal}
        onDelete={onDeleteRefrigerator}
      />

      <RefrigeratorFormModal
        visible={formVisible}
        theme={theme}
        safetyRules={safetyRules}
        initialUnit={editingUnit}
        onClose={() => setFormVisible(false)}
        onSave={handleSaveUnit}
      />

      <LogTempModal
        visible={logModalVisible}
        theme={theme}
        refrigerators={refrigerators}
        safetyRules={safetyRules}
        defaultUnitId={logUnitId}
        onClose={() => setLogModalVisible(false)}
        onSave={onLogTemperature}
      />

      <SafetyRulesModal
        visible={rulesVisible}
        theme={theme}
        rules={safetyRules}
        onClose={() => setRulesVisible(false)}
        onUpdateRule={onUpdateRule}
        onResetDefaults={onResetRules}
      />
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '500',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rolePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  rolePillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  brand: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  bannerCopy: {
    flex: 1,
    gap: 2,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  bannerSub: {
    fontSize: 12,
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  statIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '700',
  },
  addUnitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addUnitText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  headerBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logTempChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  logTempChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  logsList: {
    gap: 9,
  },
  logCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  logTempBadge: {
    minWidth: 54,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logTempText: {
    fontSize: 14,
    fontWeight: '800',
  },
  logBody: {
    flex: 1,
    gap: 2,
  },
  logUnit: {
    fontSize: 14,
    fontWeight: '700',
  },
  logMeta: {
    fontSize: 11,
    fontWeight: '600',
  },
  logNote: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  logReason: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
  filterRow: {
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  clearFiltersBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clearFiltersText: {
    fontSize: 12,
    fontWeight: '700',
  },
  resetEmptyBtn: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  resetEmptyText: {
    fontSize: 12,
    fontWeight: '700',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  unitsList: {
    gap: 12,
  },
  unitCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  unitTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  unitInfo: {
    flex: 1,
    gap: 2,
  },
  unitName: {
    fontSize: 16,
    fontWeight: '700',
  },
  unitLoc: {
    fontSize: 12,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  tempMain: {
    gap: 2,
  },
  tempValue: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  tempRange: {
    fontSize: 12,
    fontWeight: '500',
  },
  unitFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  updatedText: {
    marginLeft: 'auto',
    fontSize: 11,
    fontWeight: '500',
  },
  cardEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  cardEditText: {
    fontSize: 11,
    fontWeight: '700',
  },
  alertsList: {
    gap: 10,
  },
  alertCard: {
    flexDirection: 'row',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
  },
  alertIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBody: {
    flex: 1,
    gap: 4,
  },
  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  alertTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  alertTemp: {
    fontSize: 13,
    fontWeight: '800',
  },
  alertMeta: {
    fontSize: 11,
    fontWeight: '600',
  },
  alertMsg: {
    fontSize: 12,
    lineHeight: 17,
  },
  ackBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 4,
  },
  ackText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ackedLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
