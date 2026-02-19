import { useTheme } from '@/context/ThemeContext';
import { getRecentByType } from '@/database/transactions';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const RecentTransitions = ({ db }: { db: any }) => {
  const [activeTab, setActiveTab] = useState<'income' | 'expense'>('expense');
  const [data, setData] = useState<any[]>([]);
  const navigation = useNavigation<any>();
  const { theme } = useTheme();
 
  //for refresh
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        if (db) {
          const result = await getRecentByType(db, activeTab);
          setData(result);
        }
      };

      loadData();
    }, [activeTab, db])
  );

  return (
    <View style={styles.container}>

      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Recent Transactions</Text>
        <View style={[styles.tabBar, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'income' && { backgroundColor: theme.income }]}
            onPress={() => setActiveTab('income')}
          >
            <Text style={[styles.tabText, { color: theme.subText }, activeTab === 'income' && { color: theme.card }]}>Income</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'expense' && { backgroundColor: theme.expense }]}
            onPress={() => setActiveTab('expense')}
          >
            <Text style={[styles.tabText, { color: theme.subText }, activeTab === 'expense' && { color: theme.card }]}>Expense</Text>
          </TouchableOpacity>
        </View>
      </View>
        
      <View style={styles.listContainer}>
        {data.length > 0 ? (
          data.map((item) => (
            <View key={item.id} style={[styles.itemCard, { backgroundColor: theme.card, shadowColor: theme.text }]}>
              <View style={[styles.iconCircle, { backgroundColor: theme.background }]}>
                <Text style={{ fontSize: 20 }}>{activeTab === 'income' ? '💰' : '🛒'}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 15 }}>
                <Text style={[styles.itemNote, { color: theme.text }]}>{item.note || 'No description'}</Text>
                <Text style={[styles.itemDate, { color: theme.subText }]}>{item.date}</Text>
              </View>
              <Text style={[styles.amount, { color: activeTab === 'income' ? theme.income : theme.expense }]}>
                {activeTab === 'income' ? '+' : '-'}
                {item.cost !== undefined ? Number(item.cost).toLocaleString() : '0'}
              </Text>
            </View>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={60} color={theme.subText} style={{ opacity: 0.3 }} />
            <Text style={[styles.emptyText, { color: theme.text }]}>No recent {activeTab}s found</Text>
          </View>
        )}
      </View>
      {/* view all */}
      {data.length > 0 && (
        <TouchableOpacity
          style={[styles.viewAllBtn, { backgroundColor: theme.card }]}
          onPress={() => navigation.navigate('historyRoute', { initialTab: 'Transaction' })}
        >
          <Text style={[styles.viewAllBtnText, { color: theme.primary }]}>View All</Text>
          <Ionicons name="chevron-forward" size={16} color={theme.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

export default RecentTransitions;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 15,
    marginTop: 20,
    marginBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  tab: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 8,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
  },

  listContainer: {
    flex: 1,
    marginTop: 5,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 15,
    marginBottom: 10,
    elevation: 2,
  },
  iconCircle: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemNote: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemDate: {
    fontSize: 12,
    marginTop: 2,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 15,
    marginTop: 15,
    borderRadius: 20,
    alignSelf: 'center',
  },
  viewAllBtnText: {
    fontSize: 12,
    fontWeight: '900',
    marginRight: 4,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 15,
  },
  emptySubText: {
    fontSize: 14,
    marginTop: 5,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});