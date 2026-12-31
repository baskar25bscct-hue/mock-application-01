import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { darkTheme, lightTheme, ThemeMode } from './src/theme/theme';
import { INITIAL_PASSES, INITIAL_TRIPS } from './src/data/mockData';
import { INITIAL_ALERTS, INITIAL_REFRIGERATORS, INITIAL_TEMP_LOGS } from './src/data/coldChainData';
import { TabKey, TransitPass, TripLog } from './src/models/transit';
import {
  ActivityCategory,
  ActivityEvent,
  FoodSafetyRule,
  RefrigeratorUnit,
  TempAlert,
  TemperatureLog,
} from './src/models/coldChain';
import {
  DEFAULT_SAFETY_RULES,
  classifyTemperatureReading,
} from './src/services/safetyRules';
import {
  SimulationScenario,
  generateBatchReadings,
  generateSimulatedReading,
} from './src/services/sensorSimulator';
import {
  initializeNotifications,
  sendTemperatureAlertNotification,
} from './src/services/notificationService';
import {
  INITIAL_ACTIVITY_EVENTS,
  createActivityEvent,
} from './src/services/activityLog';
import { exportTemperatureReportPdf } from './src/services/pdfReportService';
import { exportTemperatureRecordsExcel } from './src/services/excelReportService';
import {
  apiAcknowledgeAlert,
  apiCreateActivityEvent,
  apiCreateAlert,
  apiCreateRefrigerator,
  apiCreateTemperatureLog,
  apiDeleteRefrigerator,
  apiResetSafetyRules,
  apiUpdateRefrigerator,
  apiUpdateSafetyRule,
  fetchBootstrapData,
} from './src/services/apiClient';
import { BottomNav } from './src/components/BottomNav';
import { QuickTripModal } from './src/components/QuickTripModal';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { AnalyticsScreen } from './src/screens/AnalyticsScreen';
import { ActivityScreen } from './src/screens/ActivityScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import {
  AuthSession,
  getActiveSession,
  hasPermission,
  isOnboardingComplete,
  markOnboardingComplete,
  signOut,
} from './src/services/authService';

type AppStage = 'splash' | 'onboarding' | 'auth' | 'main';

export default function App() {
  const systemScheme = useColorScheme();
  const [stage, setStage] = useState<AppStage>('splash');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    systemScheme === 'dark' ? 'dark' : 'light'
  );
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [passes, setPasses] = useState<TransitPass[]>(INITIAL_PASSES);
  const [trips, setTrips] = useState<TripLog[]>(INITIAL_TRIPS);
  const [refrigerators, setRefrigerators] = useState<RefrigeratorUnit[]>(INITIAL_REFRIGERATORS);
  const [alerts, setAlerts] = useState<TempAlert[]>(INITIAL_ALERTS);
  const [tempLogs, setTempLogs] = useState<TemperatureLog[]>(INITIAL_TEMP_LOGS);
  const [safetyRules, setSafetyRules] = useState<FoodSafetyRule[]>(DEFAULT_SAFETY_RULES);
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>(INITIAL_ACTIVITY_EVENTS);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [showAddTrip, setShowAddTrip] = useState(false);

  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  useEffect(() => {
    if (stage !== 'main') return;
    let active = true;
    void fetchBootstrapData()
      .then((data) => {
        if (!active) return;
        setRefrigerators(data.refrigerators);
        setTempLogs(data.tempLogs);
        setAlerts(data.alerts);
        setSafetyRules(data.safetyRules);
        setActivityEvents(data.activityEvents);
        setApiOnline(true);
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });
    return () => {
      active = false;
    };
  }, [stage]);
  const userRole = session?.role ?? 'user';
  const canManageUnits = hasPermission(userRole, 'manage_units');
  const canManageRules = hasPermission(userRole, 'manage_rules');
  const canSimulate = hasPermission(userRole, 'simulate_sensor');
  const canViewAudit = hasPermission(userRole, 'view_activity_log');

  const denyAdminAction = (action: string) => {
    recordActivity('auth', 'Permission Denied', `Regular User attempted: ${action}.`, 'warning');
    Alert.alert('Administrator Only', `Only Administrators can ${action}.`);
  };

  const recordActivity = (
    category: ActivityCategory,
    title: string,
    description: string,
    severity: ActivityEvent['severity'] = 'info',
    actorOverride?: string
  ) => {
    const evt = createActivityEvent({
      category,
      title,
      description,
      actor: actorOverride ?? session?.name ?? 'System',
      severity,
    });
    setActivityEvents((prev) => [evt, ...prev]);
    void apiCreateActivityEvent(evt).catch(() => undefined);
  };

  useEffect(() => {
    if (stage !== 'main') return;
    let active = true;
    void initializeNotifications().then((granted) => {
      if (active) setNotificationsEnabled(granted);
    });
    return () => {
      active = false;
    };
  }, [stage]);

  const handleToggleNotifications = async () => {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      recordActivity('system', 'Alert Notifications Disabled', 'Mobile push alerts turned off by user.');
      return;
    }
    const granted = await initializeNotifications();
    setNotificationsEnabled(granted);
    if (granted) {
      recordActivity('system', 'Alert Notifications Enabled', 'High-priority cold-chain alerts active.');
    } else {
      Alert.alert(
        'Notifications Disabled',
        'Enable notification permissions in Android Settings to receive critical temperature alerts.'
      );
    }
  };

  const reclassifyAll = (nextRules: FoodSafetyRule[]) => {
    setRefrigerators((prev) => {
      const updatedUnits = prev.map((u) => ({
        ...u,
        status: classifyTemperatureReading(u.currentTempC, u, nextRules).status,
      }));
      setTempLogs((prevLogs) =>
        prevLogs.map((log) => {
          const unit = updatedUnits.find((u) => u.id === log.unitId);
          if (!unit) return log;
          const cls = classifyTemperatureReading(log.tempC, unit, nextRules);
          return { ...log, status: cls.status, classificationReason: cls.reason };
        })
      );
      return updatedUnits;
    });
  };

  const handleUpdateRule = (ruleId: string, patch: Partial<FoodSafetyRule>) => {
    if (!canManageRules) {
      denyAdminAction('modify food safety rules');
      return;
    }
    setSafetyRules((prev) => {
      const target = prev.find((r) => r.id === ruleId);
      const next = prev.map((r) => (r.id === ruleId ? { ...r, ...patch } : r));
      reclassifyAll(next);
      void apiUpdateSafetyRule(ruleId, patch).catch(() => undefined);
      if (target) {
        recordActivity(
          'rule',
          'Food Safety Rule Updated',
          `Modified "${target.name}" and re-classified all refrigerator readings.`
        );
      }
      return next;
    });
  };

  const handleResetRules = () => {
    if (!canManageRules) {
      denyAdminAction('reset food safety rules');
      return;
    }
    setSafetyRules(DEFAULT_SAFETY_RULES);
    reclassifyAll(DEFAULT_SAFETY_RULES);
    void apiResetSafetyRules().catch(() => undefined);
    recordActivity('rule', 'Food Safety Rules Reset', 'Restored default HACCP thresholds.');
  };

  const handleSimulateSensor = (mode: SimulationScenario | 'batch') => {
    if (!canSimulate) {
      denyAdminAction('simulate sensor readings');
      return;
    }
    if (refrigerators.length === 0) return;
    if (mode === 'batch') {
      const batch = generateBatchReadings(refrigerators, safetyRules, 1);
      batch.forEach((reading) => handleLogTemperature(reading));
      recordActivity(
        'system',
        'Sensor Simulation Batch',
        `Generated ${batch.length} test readings across all refrigerators.`
      );
      return;
    }
    const targetUnit =
      refrigerators[Math.floor(Math.random() * refrigerators.length)];
    const simulated = generateSimulatedReading(targetUnit, safetyRules, mode);
    handleLogTemperature(simulated);
    recordActivity(
      'system',
      'Simulated Sensor Reading',
      `Triggered ${mode} telemetry test for ${targetUnit.name} (${simulated.tempC.toFixed(1)}°C).`,
      simulated.status === 'critical' ? 'critical' : simulated.status === 'warning' ? 'warning' : 'info'
    );
  };

  const handleAcknowledgeAlert = (alertId: string) => {
    const target = alerts.find((a) => a.id === alertId);
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
    );
    void apiAcknowledgeAlert(alertId).catch(() => undefined);
    if (target) {
      recordActivity(
        'alert',
        'Alert Acknowledged',
        `Acknowledged "${target.title}" for ${target.unitName}.`
      );
    }
  };

  const handleAddRefrigerator = (unit: RefrigeratorUnit) => {
    if (!canManageUnits) {
      denyAdminAction('add refrigerators');
      return;
    }
    setRefrigerators((prev) => [unit, ...prev]);
    void apiCreateRefrigerator(unit).catch(() => undefined);
    recordActivity(
      'unit',
      'Refrigerator Added',
      `Added ${unit.name} (${unit.type}) at ${unit.location}.`
    );
  };

  const handleUpdateRefrigerator = (updated: RefrigeratorUnit) => {
    const classified = classifyTemperatureReading(
      updated.currentTempC,
      updated,
      safetyRules
    );
    const normalized: RefrigeratorUnit = {
      ...updated,
      status: classified.status,
      lastUpdated: 'Just now',
    };

    setRefrigerators((prev) =>
      prev.map((u) => (u.id === normalized.id ? normalized : u))
    );
    // Propagate unit name & re-classified status to existing logs and alerts.
    setTempLogs((prev) =>
      prev.map((log) => {
        if (log.unitId !== normalized.id) return log;
        const cls = classifyTemperatureReading(log.tempC, normalized, safetyRules);
        return {
          ...log,
          unitName: normalized.name,
          status: cls.status,
          classificationReason: cls.reason,
        };
      })
    );
    setAlerts((prev) =>
      prev.map((alert) =>
        alert.unitId === normalized.id
          ? { ...alert, unitName: normalized.name }
          : alert
      )
    );
    void apiUpdateRefrigerator(normalized).catch(() => undefined);
    recordActivity(
      'unit',
      'Refrigerator Updated',
      `Updated ${normalized.name} (${normalized.currentTempC.toFixed(1)}°C, target ${normalized.targetMinC}°C–${normalized.targetMaxC}°C).`
    );
  };

  const handleDeleteRefrigerator = (unitId: string) => {
    if (!canManageUnits) {
      denyAdminAction('delete refrigerators');
      return;
    }
    const target = refrigerators.find((u) => u.id === unitId);
    setRefrigerators((prev) => prev.filter((u) => u.id !== unitId));
    setAlerts((prev) => prev.filter((a) => a.unitId !== unitId));
    setTempLogs((prev) => prev.filter((l) => l.unitId !== unitId));
    void apiDeleteRefrigerator(unitId).catch(() => undefined);
    if (target) {
      recordActivity(
        'unit',
        'Refrigerator Deleted',
        `Removed ${target.name} and its linked alerts/logs.`,
        'warning'
      );
    }
  };

  const handleLogTemperature = (log: TemperatureLog) => {
    setTempLogs((prev) => [log, ...prev]);
    void apiCreateTemperatureLog(log).catch(() => undefined);
    recordActivity(
      'temperature',
      'Temperature Recorded',
      `${log.unitName}: ${log.tempC.toFixed(1)}°C (${log.dateLabel} ${log.timeLabel}).`,
      log.status === 'critical' ? 'critical' : log.status === 'warning' ? 'warning' : 'info'
    );
    setRefrigerators((prev) =>
      prev.map((u) =>
        u.id === log.unitId
          ? {
              ...u,
              currentTempC: log.tempC,
              status: log.status,
              lastUpdated: `${log.timeLabel}`,
              historyC: [...u.historyC.slice(-6), log.tempC],
            }
          : u
      )
    );
    if (log.status === 'warning' || log.status === 'critical') {
      const newAlert: TempAlert = {
        id: `alt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        unitId: log.unitId,
        unitName: log.unitName,
        title:
          log.status === 'critical'
            ? 'Critical Temperature Excursion'
            : 'Temperature Out of Range',
        message: `Recorded ${log.tempC.toFixed(1)}°C at ${log.dateLabel} ${log.timeLabel}. ${log.note}`,
        severity: log.status === 'critical' ? 'critical' : 'warning',
        tempC: log.tempC,
        timestamp: 'Just now',
        acknowledged: false,
      };
      setAlerts((prev) => [newAlert, ...prev]);
      void apiCreateAlert(newAlert).catch(() => undefined);
      if (notificationsEnabled) {
        void sendTemperatureAlertNotification(newAlert);
      }
    }
  };

  const handleToggleTheme = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleAddTrip = (trip: TripLog) => {
    setTrips((prev) => [trip, ...prev]);
    if (trip.usedPassName) {
      setPasses((prev) =>
        prev.map((p) =>
          p.name === trip.usedPassName ? { ...p, ridesUsed: p.ridesUsed + 1 } : p
        )
      );
    }
  };

  const handleDeleteTrip = (id: string) => {
    setTrips((prev) => prev.filter((t) => t.id !== id));
  };

  const handleToggleAutoRenew = (passId: string) => {
    setPasses((prev) =>
      prev.map((p) => (p.id === passId ? { ...p, autoRenew: !p.autoRenew } : p))
    );
  };

  const handleSplashFinish = async () => {
    const existingSession = await getActiveSession();
    if (existingSession) {
      setSession(existingSession);
      setStage('main');
      return;
    }
    const onboarded = await isOnboardingComplete();
    setStage(onboarded ? 'auth' : 'onboarding');
  };

  const handleOnboardingComplete = async () => {
    await markOnboardingComplete();
    setStage('auth');
  };

  const handleAuthenticated = (nextSession: AuthSession) => {
    setSession(nextSession);
    setActiveTab('home');
    setStage('main');
    recordActivity(
      'auth',
      'User Signed In',
      `${nextSession.email} authenticated via encrypted session.`,
      'info',
      nextSession.name
    );
  };

  const handleExportPdf = async (logs: TemperatureLog[], filterLabel: string) => {
    const result = await exportTemperatureReportPdf({
      operatorName: session?.name ?? 'TransitMint Operator',
      refrigerators,
      tempLogs: logs,
      alerts,
      filterLabel,
    });
    recordActivity(
      'system',
      'PDF Report Generated',
      `Exported ${logs.length} readings (${filterLabel}).`
    );
    if (!result.shared) {
      Alert.alert('PDF Saved', `Report created at:\n${result.uri}`);
    }
  };

  const handleExportExcel = async (logs: TemperatureLog[], filterLabel: string) => {
    const result = await exportTemperatureRecordsExcel({
      operatorName: session?.name ?? 'TransitMint Operator',
      refrigerators,
      tempLogs: logs,
      alerts,
      filterLabel,
    });
    recordActivity(
      'system',
      'Excel Spreadsheet Exported',
      `Exported ${logs.length} readings to .xlsx (${filterLabel}).`
    );
    if (!result.shared) {
      Alert.alert('Excel Saved', `Spreadsheet created at:\n${result.uri}`);
    }
  };

  const handleLogout = async () => {
    const actor = session?.name ?? 'User';
    await signOut();
    setSession(null);
    setStage('auth');
    recordActivity('auth', 'User Signed Out', 'Encrypted session token cleared.', 'info', actor);
  };

  if (stage === 'splash') {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <SplashScreen onFinish={() => void handleSplashFinish()} />
      </SafeAreaProvider>
    );
  }

  if (stage === 'onboarding') {
    return (
      <SafeAreaProvider>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <OnboardingScreen theme={theme} onComplete={() => void handleOnboardingComplete()} />
      </SafeAreaProvider>
    );
  }

  if (stage === 'auth') {
    return (
      <SafeAreaProvider>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <AuthScreen
          theme={theme}
          onAuthenticated={handleAuthenticated}
          onToggleTheme={handleToggleTheme}
        />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.root, { backgroundColor: theme.colors.bg }]}
      >
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />

        <View style={styles.screenArea}>
          {activeTab === 'home' && (
            <DashboardScreen
              theme={theme}
              userName={session?.name}
              userRole={userRole}
              canManageUnits={canManageUnits}
              canManageRules={canManageRules}
              canSimulate={canSimulate}
              apiOnline={apiOnline}
              refrigerators={refrigerators}
              alerts={alerts}
              tempLogs={tempLogs}
              safetyRules={safetyRules}
              notificationsEnabled={notificationsEnabled}
              onToggleNotifications={() => void handleToggleNotifications()}
              onToggleTheme={handleToggleTheme}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onAddRefrigerator={handleAddRefrigerator}
              onUpdateRefrigerator={handleUpdateRefrigerator}
              onDeleteRefrigerator={handleDeleteRefrigerator}
              onLogTemperature={handleLogTemperature}
              onSimulateSensor={handleSimulateSensor}
              onUpdateRule={handleUpdateRule}
              onResetRules={handleResetRules}
              onLogout={() => void handleLogout()}
            />
          )}
          {activeTab === 'planner' && (
            <AnalyticsScreen
              theme={theme}
              refrigerators={refrigerators}
              tempLogs={tempLogs}
            />
          )}
          {activeTab === 'passes' && (
            <ActivityScreen
              theme={theme}
              events={activityEvents}
              canViewAudit={canViewAudit}
            />
          )}
          {activeTab === 'history' && (
            <HistoryScreen
              theme={theme}
              tempLogs={tempLogs}
              refrigerators={refrigerators}
              safetyRules={safetyRules}
              onLogTemperature={handleLogTemperature}
              onExportPdf={handleExportPdf}
              onExportExcel={handleExportExcel}
            />
          )}
        </View>

        <BottomNav theme={theme} activeTab={activeTab} onSelect={setActiveTab} />

        <QuickTripModal
          visible={showAddTrip}
          theme={theme}
          onClose={() => setShowAddTrip(false)}
          onSave={handleAddTrip}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  screenArea: {
    flex: 1,
  },
});
