import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabKey } from '../models/transit';
import { AppTheme } from '../theme/theme';

interface BottomNavProps {
  theme: AppTheme;
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
}

const TABS: {
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'planner', label: 'Analytics', icon: 'bar-chart-outline', activeIcon: 'bar-chart' },
  { key: 'passes', label: 'Passes', icon: 'wallet-outline', activeIcon: 'wallet' },
  { key: 'history', label: 'History', icon: 'time-outline', activeIcon: 'time' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ theme, activeTab, onSelect }) => {
  const insets = useSafeAreaInsets();
  const c = theme.colors;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      {TABS.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onSelect(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={styles.tabButton}
          >
            <View
              style={[
                styles.iconPill,
                isActive && { backgroundColor: c.primarySoft },
              ]}
            >
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={21}
                color={isActive ? c.primary : c.textMuted}
              />
            </View>
            <Text
              style={[
                styles.label,
                {
                  color: isActive ? c.primary : c.textMuted,
                  fontWeight: isActive ? '700' : '500',
                },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 10,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconPill: {
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: 999,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
