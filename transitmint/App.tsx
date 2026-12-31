import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { darkTheme, lightTheme, ThemeMode } from './src/theme/theme';
import { INITIAL_PASSES, INITIAL_TRIPS } from './src/data/mockData';
import { INITIAL_ALERTS, INITIAL_REFRIGERATORS, INITIAL_TEMP_LOGS } from './src/data/coldChainData';
import { TabKey, TransitPass, TripLog } from './src/models/transit';
import {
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
import { BottomNav } from './src/components/BottomNav';
import { QuickTripModal } from './src/components/QuickTripModal';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { AnalyticsScreen } from './src/screens/AnalyticsScreen';
import { PassesScreen } from './src/screens/PassesScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import {
  AuthSession,
  getActiveSession,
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
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [showAddTrip, setShowAddTrip] = useState(false);

  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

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
      return;
    }
    const granted = await initializeNotifications();
    setNotificationsEnabled(granted);
    if (!granted) {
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
    setSafetyRules((prev) => {
      const next = prev.map((r) => (r.id === ruleId ? { ...r, ...patch } : r));
      reclassifyAll(next);
      return next;
    });
  };

  const handleResetRules = () => {
    setSafetyRules(DEFAULT_SAFETY_RULES);
    reclassifyAll(DEFAULT_SAFETY_RULES);
  };

  const handleSimulateSensor = (mode: SimulationScenario | 'batch') => {
    if (refrigerators.length === 0) return;
    if (mode === 'batch') {
      const batch = generateBatchReadings(refrigerators, safetyRules, 1);
      batch.forEach((reading) => handleLogTemperature(reading));
      return;
    }
    const targetUnit =
      refrigerators[Math.floor(Math.random() * refrigerators.length)];
    const simulated = generateSimulatedReading(targetUnit, safetyRules, mode);
    handleLogTemperature(simulated);
  };

  const handleAcknowledgeAlert = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
    );
  };

  const handleAddRefrigerator = (unit: RefrigeratorUnit) => {
    setRefrigerators((prev) => [unit, ...prev]);
  };

  const handleUpdateRefrigerator = (updated: RefrigeratorUnit) => {
    setRefrigerators((prev) =>
      prev.map((u) => (u.id === updated.id ? updated : u))
    );
  };

  const handleDeleteRefrigerator = (unitId: string) => {
    setRefrigerators((prev) => prev.filter((u) => u.id !== unitId));
    setAlerts((prev) => prev.filter((a) => a.unitId !== unitId));
    setTempLogs((prev) => prev.filter((l) => l.unitId !== unitId));
  };

  const handleLogTemperature = (log: TemperatureLog) => {
    setTempLogs((prev) => [log, ...prev]);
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
  };

  const handleLogout = async () => {
    await signOut();
    setSession(null);
    setStage('auth');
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
            <PassesScreen
              theme={theme}
              passes={passes}
              onToggleAutoRenew={handleToggleAutoRenew}
            />
          )}
          {activeTab === 'history' && (
            <HistoryScreen
              theme={theme}
              tempLogs={tempLogs}
              refrigerators={refrigerators}
              safetyRules={safetyRules}
              onLogTemperature={handleLogTemperature}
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
