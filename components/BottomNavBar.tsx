import { useTheme } from '@/context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BottomNavBar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  if (pathname.includes('addNote') || pathname.includes('addTransaction')) return null;

  const tabs = [
    { name: 'Home', icon: 'home', route: '/' },
    { name: 'Calendar', icon: 'calendar', route: '/calendarRoute' },
    { name: 'History', icon: 'time', route: '/historyRoute' },
  ];
  const { theme, isDark } = useTheme();

  return (
    <View style={[styles.navBar, {
      backgroundColor: isDark ? '#262626' : '#E5E4E2',
      paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
      height: 60 + (insets.bottom > 0 ? insets.bottom : 10)
    }]}>
      {tabs.map((tab) => {
        const isActive = pathname === tab.route;
        return (
          <TouchableOpacity
            key={tab.name}
            onPress={() => router.push(tab.route as any)}
            style={styles.tab}
          >
            <Ionicons
              name={isActive ? (tab.icon as any) : `${tab.icon}-outline`}
              size={24}
              color={isActive ? theme.primary : theme.text}
            />
            <Text style={[styles.label, { color: isActive ? theme.primary : theme.text }]}>
              {tab.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  navBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
    elevation: 8,
    paddingBottom: 15,
    justifyContent: 'space-around',
    alignItems: 'center',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  tab: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  label: { fontSize: 11, fontWeight: '600', marginTop: 4 },
});

export default BottomNavBar;