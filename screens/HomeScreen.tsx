import { BalanceCard } from '@/components/BalanceCard';
import NoteCard from '@/components/NoteCard';
import OverviewGraph from '@/components/OverviewGraph';
import RecentTransitions from '@/components/RecentTransitions';
import { useTheme } from '@/context/ThemeContext';
import { getUpcomingNote } from '@/database/note';
import { getBalanceData, getGraphData } from '@/database/transactions';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';


const HomeScreen = () => {
  const db = useSQLiteContext();
  const [graphData, setGraphData] = useState<any[]>([]);
  const [balance, setBalance] = useState({ income: 0, expense: 0 });
  const [nextNote, setNextNote] = useState<{ title: string, date: string, time: string } | null>(null);
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();

  useFocusEffect(
    useCallback(() => {

      const refreshData = async () => {
        await loadData();
      };

      refreshData();
    }, [db])
  );

  const loadData = async () => {
    if (!db) return;

    try {
      const data = await getGraphData(db);
      setGraphData([...data]);

      const balanceData = await getBalanceData(db);
      setBalance(balanceData);

      const recentNote = await getUpcomingNote(db);
      setNextNote(recentNote);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Failed to load data',
        text2: 'Try againg',
        position: 'bottom',
      });
    }
  };

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ScrollView style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top }}
        contentContainerStyle={{
          paddingBottom: 40,
        }}>
        <OverviewGraph rawData={graphData} />
        <BalanceCard
          income={balance.income}
          expense={balance.expense}
        />
        <NoteCard note={nextNote} db={db} />
        <RecentTransitions db={db} />
      </ScrollView>
    </>
  );
};

export default HomeScreen;