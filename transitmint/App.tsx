import React, { useState } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { darkTheme, lightTheme, ThemeMode } from './src/theme/theme';
import { INITIAL_PASSES, INITIAL_TRIPS } from './src/data/mockData';
import { TabKey, TransitPass, TripLog } from './src/models/transit';
import { BottomNav } from './src/components/BottomNav';
import { QuickTripModal } from './src/components/QuickTripModal';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { PlannerScreen } from './src/screens/PlannerScreen';
import { PassesScreen } from './src/screens/PassesScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';

type AppStage = 'splash' | 'onboarding' | 'main';

export default function App() {
  const systemScheme = useColorScheme();
  const [stage, setStage] = useState<AppStage>('splash');
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    systemScheme === 'dark' ? 'dark' : 'light'
  );
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [passes, setPasses] = useState<TransitPass[]>(INITIAL_PASSES);
  const [trips, setTrips] = useState<TripLog[]>(INITIAL_TRIPS);
  const [showAddTrip, setShowAddTrip] = useState(false);

  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const activePass = passes.find((p) => p.status === 'active') ?? passes[0];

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

  if (stage === 'splash') {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <SplashScreen onFinish={() => setStage('onboarding')} />
      </SafeAreaProvider>
    );
  }

  if (stage === 'onboarding') {
    return (
      <SafeAreaProvider>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <OnboardingScreen theme={theme} onComplete={() => setStage('main')} />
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
              activePass={activePass}
              trips={trips}
              monthlyBudget={120}
              onToggleTheme={handleToggleTheme}
              onOpenAddTrip={() => setShowAddTrip(true)}
              onNavigate={setActiveTab}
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
