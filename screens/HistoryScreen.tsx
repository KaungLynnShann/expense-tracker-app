import { useTheme } from '@/context/ThemeContext';
import { deleteNote, filterNotes } from '@/database/note';
import { deleteTransaction, filterTransactions } from '@/database/transactions';
import { Ionicons } from '@expo/vector-icons';
import { useRoute } from '@react-navigation/native';
import { Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const HistoryScreen = () => {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'transaction' | 'note'>('all');

  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(lastDay);
  const [isStartPickerVisible, setStartPickerVisible] = useState(false);
  const [isEndPickerVisible, setEndPickerVisible] = useState(false);

  const db = useSQLiteContext();
  const [data, setData] = useState<any[]>([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, netBalance: 0 });
  const [expandedId, setExpandedId] = useState<number | string | null>(null);
  const route = useRoute<any>();
  const { theme, isDark } = useTheme();

  const loadHistoryData = async () => {
    try {
      const startStr = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1)
        .padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
      const endStr = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1)
        .padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
      let combined: any[] = [];

      if (activeTab === 'all' || activeTab === 'transaction') {
        const trans = await filterTransactions(db, startStr, endStr, search);
        combined = [...combined, ...trans.map(t => ({ ...(t as any), dataType: 'transaction' }))];
      }

      if (activeTab === 'all' || activeTab === 'note') {
        const notes = await filterNotes(db, startStr, endStr, search);
        combined = [...combined, ...notes.map(n => ({ ...(n as any), dataType: 'note' }))];
      }

      setData(combined.sort((a, b) => {
        const dateA = a.dataType === 'note' ? a.selectedDate : a.date;
        const dateB = b.dataType === 'note' ? b.selectedDate : b.date;
        return dateB.localeCompare(dateA);
      }));

      const transData = combined.filter(t => t.dataType === 'transaction');
      const income = transData.filter(t => t.type === 'income').reduce((sum, t) => sum + t.cost, 0);
      const expense = transData.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.cost, 0);

      setSummary({ totalIncome: income, totalExpense: expense, netBalance: income - expense });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Something wrong !',
        position: 'bottom',
      })
    }
  };

  //route from homescreen
  useEffect(() => {
    const initialTab = route.params?.initialTab;
    if (initialTab) setActiveTab(initialTab.toLowerCase());
  }, [route.params?.initialTab]);

  //for screen refresh
  useFocusEffect(
    useCallback(() => {
      loadHistoryData();
      return () => { };
    }, [db, activeTab, search, startDate, endDate])
  );

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  //for details
  const toggleSelection = (id: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(id)) { newSelection.delete(id); }
    else { newSelection.add(id); }
    setSelectedItems(newSelection);
  };

  //delete function
  const handleDeleteSelected = async () => {
    try {
      const count = selectedItems.size;
      for (const itemKey of selectedItems) {
        const [type, idString] = itemKey.split('-');
        const id = parseInt(idString, 10);
        if (type === 'transaction') await deleteTransaction(db, id);
        else await deleteNote(db, id);
      }

      Toast.show({
        type: 'success',
        text1: 'Successfully Deleted',
        text2: `🧹 ${count} items were removed from history.`,
        position: 'bottom',
        bottomOffset: 120,
        visibilityTime: 3000,
      });
      setSelectedItems(new Set());
      setIsSelectionMode(false);
      setShowDeleteConfirm(false);
      loadHistoryData();
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Delete Failed',
        text2: 'Something went wrong.',
        position: 'bottom',
      });
    }
  };

  //select all function
  const handleSelectAll = () => {
    if (selectedItems.size === data.length) {
      setSelectedItems(new Set());
    } else {
      const allIds = data.map(item => `${item.dataType}-${item.id}`);
      setSelectedItems(new Set(allIds));
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* clear All  */}
      <View style={styles.actionHeader}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>History Log</Text>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {isSelectionMode ? (
            <>
              <TouchableOpacity onPress={handleSelectAll} style={{ marginRight: 15 }}>
                <Text style={{ color: theme.primary, fontWeight: '700' }}>
                  {selectedItems.size === data.length ? 'Unselect All' : 'Select All'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setIsSelectionMode(false);
                  setSelectedItems(new Set());
                }}
                style={styles.clearBtn}
              >
                <Text style={[styles.clearBtnText, { color: theme.danger }]}>Cancel</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              onPress={() => setIsSelectionMode(true)}
              style={styles.clearBtn}
            >
              <Text style={[styles.clearBtnText, { color: theme.primary }]}>Clear All</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* date picker */}
      <View style={styles.dateRow}>
        <TouchableOpacity style={[styles.dateBox, { backgroundColor: theme.card }]} onPress={() => setStartPickerVisible(true)}>
          <View style={[styles.dateIconCircle, { backgroundColor: isDark ? '#1A332E' : '#E0F7F2' }]}>
            <Ionicons name="calendar" size={16} color={theme.primary} />
          </View>
          <View>
            <Text style={[styles.dateLabel, { color: theme.subText }]}>FROM</Text>
            <Text style={[styles.dateText, { color: theme.text }]}>{startDate.toLocaleDateString('en-GB')}</Text>
          </View>
        </TouchableOpacity>

        <Ionicons name="chevron-forward" size={20} color={theme.primary} style={{ opacity: 0.5 }} />

        <TouchableOpacity style={[styles.dateBox, { backgroundColor: theme.card }]} onPress={() => setEndPickerVisible(true)}>
          <View style={[styles.dateIconCircle, { backgroundColor: isDark ? '#1A332E' : '#E0F7F2' }]}>
            <Ionicons name="calendar" size={16} color={theme.primary} />
          </View>
          <View>
            <Text style={[styles.dateLabel, { color: theme.subText }]}>TO</Text>
            <Text style={[styles.dateText, { color: theme.text }]}>{endDate.toLocaleDateString('en-GB')}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* search bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.card, borderColor: isDark ? '#333' : '#F1F2F6' }]}>
        <Ionicons name="search" size={20} color={theme.primary} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Search items..."
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={theme.subText}
        />
      </View>

      {/* navigation for all/transction/note */}
      <View style={[styles.tabContainer, { backgroundColor: isDark ? '#1E1E1E' : '#F1F2F6' }]}>
        {['all', 'transaction', 'note'].map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab as any)}
            style={[
              styles.tabButton,
              activeTab === tab && { backgroundColor: theme.primary, elevation: 4, shadowColor: theme.primary }
            ]}
          >
            <Text style={[
              styles.tabText, { color: theme.subText },
              activeTab === tab && { color: 'white' }
            ]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* balance card in transaction tab */}
      {activeTab === 'transaction' && (
        <View style={[styles.fixedSummaryBar, { backgroundColor: theme.card, borderColor: theme.primary }]}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={[styles.summaryLabel, { color: theme.subText }]}>NET BALANCE</Text>
              <Text style={[styles.summaryAmount, { color: summary.netBalance >= 0 ? theme.income : theme.expense }]}>
                {summary.netBalance.toLocaleString()} <Text style={{ fontSize: 12, fontWeight: '600' }}>MMK</Text>
              </Text>
            </View>
            <View style={[styles.summaryIconCircle, { backgroundColor: theme.background }]}>
              <Ionicons
                name={summary.netBalance >= 0 ? "trending-up" : "trending-down"}
                size={20}
                color={summary.netBalance >= 0 ? theme.income : theme.expense}
              />
            </View>
          </View>
        </View>
      )}

      {/* datalist */}
      <View style={{ flex: 1 }}>
        <FlatList
          data={data}
          keyExtractor={(item, index) => `${item.dataType}-${item.id || index}`}
          contentContainerStyle={styles.content}
          extraData={[isSelectionMode, selectedItems]}

          //********empyty list *******/
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={60} color={theme.subText} style={{ opacity: 0.3 }} />
              <Text style={[styles.emptyText, { color: theme.text }]}>No records found</Text>
              <Text style={[styles.emptySubText, { color: theme.subText }]}>
                Try changing the date range.
              </Text>
            </View>
          )}


          renderItem={({ item }) => {
            const itemKey = `${item.dataType}-${item.id}`;
            const isSelected = isSelectionMode && selectedItems.has(itemKey);
            const isExpanded = expandedId === itemKey;

            return (
              <View style={styles.cardWrapper}>
                {isSelectionMode && (
                  <TouchableOpacity style={styles.selectionCircle} onPress={() => toggleSelection(itemKey)}>
                    <Ionicons
                      name={isSelected ? "checkbox" : "square-outline"}
                      size={24}
                      color={isSelected ? theme.danger : theme.subText}
                    />
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  activeOpacity={0.9}
                  style={{ flex: 1 }}
                  onPress={() => isSelectionMode ? toggleSelection(itemKey) : setExpandedId(isExpanded ? null : itemKey)}
                >
                  <View style={[
                    styles.historyCard,
                    { backgroundColor: theme.card },
                    item.dataType === 'note' && { borderLeftColor: theme.secondary, borderLeftWidth: 4 },

                    (isSelectionMode && isSelected) ? {
                      borderColor: theme.danger,
                      borderWidth: 1.5,
                      backgroundColor: isDark ? '#2C1A1A' : '#FFF5F5',
                      elevation: 0,
                      shadowOpacity: 0
                    } : {
                      elevation: 3,
                      shadowOpacity: isDark ? 0.2 : 0.05,
                      borderColor: 'transparent',
                      borderWidth: 0
                    }
                  ]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                      <View style={[styles.iconBox, {
                        backgroundColor: theme.background
                      }]}>
                        <Ionicons
                          name={item.dataType === 'note' ? 'document-text' : (item.type === 'income' ? 'trending-up' : 'trending-down')}
                          size={18}
                          color={item.dataType === 'note' ? theme.secondary : (item.type === 'income' ? theme.income : theme.expense)}
                        />
                      </View>

                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
                          {item.dataType === 'note' ? item.title : item.note}
                        </Text>
                        <Text style={[styles.itemDate, { color: theme.subText }]}>
                          {item.dataType === 'note' ? item.selectedDate : item.date}
                        </Text>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {item.dataType === 'transaction' && (
                          <Text style={[styles.amount, { color: item.type === 'income' ? theme.income : theme.expense }]}>
                            {item.type === 'income' ? '+' : '-'} {item.cost.toLocaleString()}
                          </Text>
                        )}
                        {!isSelectionMode && (
                          <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={16} color={theme.subText} style={{ marginLeft: 8 }} />
                        )}
                      </View>
                    </View>

                    {isExpanded && !isSelectionMode && (
                      <View style={styles.detailsSection}>
                        <View style={[styles.detailsDivider, { backgroundColor: isDark ? '#333' : '#F1F2F6' }]} />
                        {item.dataType === 'note' ? (
                          <View>
                            <Text style={[styles.detailsLabel, { color: theme.subText }]}>DETAILS</Text>
                            <Text style={[styles.detailsText, { color: theme.text }]}>{item.details || 'No details provided.'}</Text>
                            <View style={[styles.timeRow, { backgroundColor: isDark ? '#262626' : '#F8F9FA' }]}>
                              <Ionicons name="time-outline" size={12} color={theme.subText} />
                              <Text style={[styles.timeText, { color: theme.subText }]}>{item.time || 'Not set'}</Text>
                            </View>
                          </View>
                        ) : (
                          <View style={styles.transExpandedRow}>
                            <View>
                              <Text style={[styles.detailsLabel, { color: theme.subText }]}>TYPE</Text>
                              <Text style={[styles.detailsValue, { color: item.type === 'income' ? theme.income : theme.expense }]}>
                                {item.type.toUpperCase()}
                              </Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                              <Text style={[styles.detailsLabel, { color: theme.subText }]}>FULL AMOUNT</Text>
                              <Text style={[styles.detailsValue, { color: theme.text }]}>{item.cost.toLocaleString()} MMK</Text>
                            </View>
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              </View>
            );
          }}
        />

        {isSelectionMode && selectedItems.size > 0 && (
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.floatingDeleteBtn, { backgroundColor: theme.danger }]}
            onPress={() => setShowDeleteConfirm(true)}
          >
            <Ionicons name="trash" size={28} color="white" />
            <View style={[styles.badge, { backgroundColor: theme.text, borderColor: theme.card }]}>
              <Text style={styles.badgeText}>{selectedItems.size}</Text>
            </View>
          </TouchableOpacity>
        )}
      </View>

      {/* DateTimePicker Modals */}
      <DateTimePickerModal
        isVisible={isStartPickerVisible}
        mode="date"
        date={startDate}
        isDarkModeEnabled={isDark}
        onConfirm={(date) => { setStartDate(date); setStartPickerVisible(false); }}
        onCancel={() => setStartPickerVisible(false)}
      />
      <DateTimePickerModal
        isVisible={isEndPickerVisible}
        mode="date"
        date={endDate}
        isDarkModeEnabled={isDark}
        onConfirm={(date) => { setEndDate(date); setEndPickerVisible(false); }}
        onCancel={() => setEndPickerVisible(false)}
      />

      {/* Delete Dialog */}
      {showDeleteConfirm && (
        <View style={styles.overlay}>
          <View style={[styles.confirmBox, { backgroundColor: theme.card }]}>
            <Ionicons name="alert-circle" size={40} color='red' />
            <Text style={[styles.confirmTitle, { color: theme.text }]}>Are you sure?</Text>
            <Text style={[styles.confirmSub, { color: theme.subText }]}>This will permanently delete {selectedItems.size} items.</Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowDeleteConfirm(false)}>
                <Text style={[styles.cancelText, { color: theme.subText }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.finalDeleteBtn]}
                onPress={handleDeleteSelected}>
                <Text style={styles.finalDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

export default HistoryScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 20
  },
  dateBox: {
    flex: 0.45,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 16,
    elevation: 3
  },
  dateIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10
  },
  dateLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  dateText: { fontSize: 13, fontWeight: 'bold' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    borderRadius: 18,
    paddingHorizontal: 15,
    marginBottom: 20,
    borderWidth: 1
  },
  searchIcon: { marginRight: 10, opacity: 0.8 },
  searchInput: { flex: 1, height: 48, fontSize: 15 },
  tabContainer: { flexDirection: 'row', marginHorizontal: 20, borderRadius: 14, padding: 4 },
  tabButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
  tabText: { fontWeight: '700', fontSize: 13 },
  historyCard: {
    padding: 15,
    borderRadius: 20,
    marginBottom: 12,
    flexDirection: 'column',
    alignItems: 'flex-start'
  },
  iconBox: { width: 45, height: 45, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  itemTitle: { fontSize: 16, fontWeight: '700' },
  itemDate: { fontSize: 11, fontWeight: '600', marginTop: 3 },
  amount: { fontSize: 16, fontWeight: '800' },
  summaryFooter: {
    width: '92%',
    height: 75,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 20,
    position: 'absolute',
    bottom: 90,
    alignSelf: 'center',
    zIndex: 2000,
    elevation: 12,
    borderWidth: 3
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center', marginTop: 10, padding: 6, borderRadius: 8, alignSelf: 'flex-start'
  },
  timeText: { fontSize: 11, marginLeft: 5, fontWeight: '700' },
  detailsSection: { marginTop: 15, width: '100%', paddingBottom: 5 },
  detailsDivider: { width: '100%', height: 1, marginBottom: 12 },
  detailsLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8, marginBottom: 4 },
  detailsText: { fontSize: 14, lineHeight: 20 },
  detailsValue: { fontSize: 14, fontWeight: '700' },
  transExpandedRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 10
  },
  headerTitle: { fontSize: 22, fontWeight: '900' },
  clearBtn: { padding: 5 },
  clearBtnText: { fontWeight: '700' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 3000
  },
  confirmBox: { width: '85%', padding: 25, borderRadius: 25, alignItems: 'center', elevation: 20 },
  confirmTitle: { fontSize: 18, fontWeight: 'bold', marginTop: 10 },
  confirmSub: { textAlign: 'center', marginVertical: 10, lineHeight: 18 },
  confirmActions: { flexDirection: 'row', marginTop: 15 },
  cancelBtn: { flex: 1, alignItems: 'center', padding: 12 },
  cancelText: { fontWeight: 'bold' },
  finalDeleteBtn: { flex: 1, padding: 12, borderRadius: 12, alignItems: 'center' },
  finalDeleteText: { color: 'red', fontWeight: 'bold' },
  cardWrapper: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  selectionCircle: { marginRight: 12, marginBottom: 12 },
  floatingDeleteBtn: {
    position: 'absolute',
    bottom: 90,
    alignSelf: 'center',
    width: 65,
    height: 65,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 10,
    zIndex: 5000
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2
  },
  badgeText: { color: 'red', fontSize: 10, fontWeight: 'bold' },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 80
  },
  fixedSummaryBar: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 5,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 0
  },
  summaryAmount: {
    fontSize: 17,
    fontWeight: '900'
  },
  summaryIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center'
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