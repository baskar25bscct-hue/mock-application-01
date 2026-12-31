import React, { useState } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { darkTheme, lightTheme, ThemeMode } from './src/theme/theme';
import { INITIAL_PASSES, INITIAL_TRIPS } from './src/data/mockData';
import { INITIAL_ALERTS, INITIAL_REFRIGERATORS } from './src/data/coldChainData';
import { TabKey, TransitPass, TripLog } from './src/models/transit';
import { RefrigeratorUnit, TempAlert } from './src/models/coldChain';
import { BottomNav } from './src/components/BottomNav';
import { QuickTripModal } from './src/components/QuickTripModal';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { PlannerScreen } from './src/screens/PlannerScreen';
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
  const [showAddTrip, setShowAddTrip] = useState(false);

  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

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
              onToggleTheme={handleToggleTheme}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onAddRefrigerator={handleAddRefrigerator}
              onUpdateRefrigerator={handleUpdateRefrigerator}
              onDeleteRefrigerator={handleDeleteRefrigerator}
              onLogout={() => void handleLogout()}
            />
          )}
          {activeTab === 'planner' && <PlannerScreen theme={theme} />}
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
              trips={trips}
              onDeleteTrip={handleDeleteTrip}
              onOpenAddTrip={() => setShowAddTrip(true)}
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
