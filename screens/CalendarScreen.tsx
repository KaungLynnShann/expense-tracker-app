import { useTheme } from '@/context/ThemeContext';
import { deleteNote, filterNotes } from '@/database/note';
import { deleteTransaction, filterTransactions } from '@/database/transactions';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import moment from 'moment';
import React, { useCallback, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CalendarStrip from 'react-native-calendar-strip';
import { GestureHandlerRootView, RectButton } from 'react-native-gesture-handler';
import Swipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const CalendarScreen = () => {
    const db = useSQLiteContext();
    const [selectedDate, setSelectedDate] = useState(moment());
    const [filter, setFilter] = useState<'all' | 'transaction' | 'note'>('all');
    const [combinedData, setCombinedData] = useState<any[]>([]);
    const [summary, setSummary] = useState({ income: 0, expense: 0 });
    const router = useRouter();
    const rowRefs = useRef<Map<number | string, SwipeableMethods>>(new Map());
    let swipeableRow: any;
    const [expandedId, setExpandedId] = useState<number | string | null>(null);
    const { theme } = useTheme();
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<any | null>(null);
    const insets = useSafeAreaInsets();

    const loadData = async (date: any) => {
        const dateString = date.format('YYYY-MM-DD');
        try {
            const trans = await filterTransactions(db, '', '', undefined, dateString, undefined);
            const notes = await filterNotes(db, '', '', undefined, dateString);

            const inc = trans.filter((t: any) => t.type === 'income').reduce((sum, t: any) => sum + t.cost, 0);
            const exp = trans.filter((t: any) => t.type === 'expense').reduce((sum, t: any) => sum + t.cost, 0);
            setSummary({ income: inc, expense: exp } as any);

            const formattedTrans = trans.map((t: any) => ({ ...t, dataType: 'transaction' }));
            const formattedNotes = notes.map((n: any) => ({ ...n, dataType: 'note' }));
            setCombinedData([...formattedTrans, ...formattedNotes].sort((a, b) => b.id - a.id));
        } catch (e) {
            Toast.show({
                type: 'error',
                text1: 'Server Error For Fetching',
            })
        }
    };

    //refresh
    useFocusEffect(
        useCallback(() => {
            loadData(selectedDate);

            return () => { };
        }, [selectedDate, db])
    );

    // Filter Logic
    const displayData = combinedData.filter(item =>
        filter === 'all' ? true : item.dataType === filter
    );
    //DELETE FOR NOTE AND TRANSACTION-----------------------------

    const confirmDelete = (item: any) => {
        setItemToDelete(item);
        setShowDeleteConfirm(true);
    };

    const executeDelete = async () => {
        const typeLabel = itemToDelete.dataType === 'note' ? 'Note' : 'Transaction';
        if (!itemToDelete) return;

        try {
            if (itemToDelete.dataType === 'note') {
                const notiId = String(itemToDelete.id);

                await Notifications.cancelScheduledNotificationAsync(notiId);//if delete noti cancel

                await deleteNote(db, itemToDelete.id);
            } else {
                await deleteTransaction(db, itemToDelete.id);
            }

            Toast.show({
                type: 'success',
                text1: `🗑️ ${typeLabel} Deleted`,
                text2: 'The record has been permanently removed.',
                position: 'bottom',
                bottomOffset: 120,
            });
            loadData(selectedDate);
            setShowDeleteConfirm(false);
            setItemToDelete(null);
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Delete Failed',
                text2: 'Could not remove the item.',
                position: 'bottom',
            });
        }
    };

    //if click edit route to note page or transaction
    const handleEdit = async (item: any) => {

        if (item.dataType === 'note') {
            router.push({
                pathname: '/addNote',
                params: { id: item.id, mode: 'edit' }
            })
        }
        else {
            router.push({
                pathname: '/addTransaction',
                params: { id: item.id, mode: 'edit' }
            })
        }

    }
    //swipeable for delete function
    const renderRightActions = (item: any) => (
        <TouchableOpacity
            style={[styles.deleteAction, { backgroundColor: theme.danger }]}
            onPress={() => confirmDelete(item)}
        >
            <Ionicons name="trash-outline" size={24} color="white" />
        </TouchableOpacity>
    );
    //swipeable for edit function
    const renderLeftActions = (item: any) => (
        <TouchableOpacity style={[styles.editAction, { backgroundColor: theme.edit }]} onPress={() => {
            if (swipeableRow) swipeableRow.close();
            handleEdit(item)
        }
        }>
            <Ionicons name="create-outline" size={24} color="white" />
        </TouchableOpacity>
    );

    return (
        // to catch gesture signal
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaView style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
                <Stack.Screen options={{ headerShown: false }} />

                {/* calendar design */}
                <CalendarStrip
                    scrollable
                    style={{ height: 100, paddingBottom: 10 }}
                    selectedDate={selectedDate}
                    onDateSelected={(d) => setSelectedDate(d)}
                    highlightDateContainerStyle={{ backgroundColor: theme.primary, borderRadius: 12 }}

                    calendarHeaderStyle={{ color: theme.text, fontSize: 16, marginBottom: 10 }}
                    dateNumberStyle={{ color: theme.text }}
                    dateNameStyle={{ color: theme.text, fontSize: 10 }}
                    highlightDateNumberStyle={{ color: theme.text }}
                    highlightDateNameStyle={{ color: theme.text }}

                    iconContainer={{ flex: 0.1 }}
                    iconLeftStyle={{ tintColor: theme.text }}
                    iconRightStyle={{ tintColor: theme.text }}
                />
                {/* income/expense card */}
                <View style={[styles.summaryCard, { backgroundColor: theme.card }]}>
                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: theme.text }]}>INCOME</Text>
                        <Text style={[styles.summaryValue, { color: theme.income }]}>+ {summary.income.toLocaleString()}</Text>
                    </View>
                    <View style={[styles.divider, { backgroundColor: theme.background }]} />
                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: theme.text }]}>EXPENSE</Text>
                        <Text style={[styles.summaryValue, { color: theme.expense }]}>- {summary.expense.toLocaleString()}</Text>
                    </View>
                </View>
                {/* navigation tab */}
                <View style={styles.filterRow}>
                    {(['all', 'transaction', 'note'] as const).map((f) => (
                        <TouchableOpacity
                            key={f}
                            onPress={() => setFilter(f)}
                            style={[styles.chip, { backgroundColor: theme.card, borderColor: theme.background },
                            filter === f && { borderColor: theme.primary, backgroundColor: theme.primary }]}
                        >
                            <Text style={[styles.chipText, { color: theme.text }, filter === f
                                && { color: theme.card }]}>
                                {f.charAt(0).toUpperCase() + f.slice(1)}{f === 'all' ? '' : 's'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* datalist */}
                <FlatList
                    data={displayData}
                    keyExtractor={(item, index) => `${item.dataType}-${item.id || index}`}
                    contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 80 + (insets.bottom > 0 ? insets.bottom : 20) }}

                    /***********empty list *********/
                    ListEmptyComponent={() => (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="receipt-outline" size={60} color={theme.subText} style={{ opacity: 0.3 }} />
                            <Text style={[styles.emptyText, { color: theme.text }]}> No record for that day</Text>
                        </View>
                    )}

                    renderItem={({ item }) => {
                        let rowRef: any;
                        const isExpanded = expandedId === (item.id.toString() + item.dataType);

                        return (
                            //  swipeable use left rigt move for delete and edit
                            <Swipeable
                                ref={((ref: any) => {
                                    if (ref) {
                                        rowRefs.current.set(item.id, ref);
                                        rowRef = ref;
                                    }
                                }) as any}
                                renderLeftActions={() => (
                                    <View style={{ width: 75, marginBottom: 12 }}>
                                        <RectButton
                                            style={[styles.editAction, { backgroundColor: theme.edit }]}
                                            onPress={() => {
                                                rowRefs.current.get(item.id)?.close();
                                                handleEdit(item);
                                            }}
                                        >
                                            <Ionicons name="create-outline" size={24} color='white' />
                                            <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold', marginTop: 2 }}>Edit</Text>
                                        </RectButton>
                                    </View>
                                )}
                                renderRightActions={() => renderRightActions(item)}
                            >
                                <TouchableOpacity
                                    activeOpacity={0.9}
                                    onPress={() => setExpandedId(isExpanded ? null : (item.id + item.dataType))}
                                >
                                    <View style={[
                                        styles.card, { backgroundColor: theme.card },
                                        item.dataType === 'note' && { borderLeftWidth: 4, borderLeftColor: theme.secondary },
                                        isExpanded && { elevation: 6, shadowOpacity: 0.15 }
                                    ]}>

                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <View style={[styles.iconBox, {
                                                backgroundColor: item.dataType === 'note' ? theme.background :
                                                    (item.type === 'income' ? theme.background : theme.background)
                                            }]}>
                                                <Ionicons
                                                    name={item.dataType === 'note' ? 'document-text' :
                                                        (item.type === 'income' ? 'trending-up' : 'trending-down')}
                                                    size={18}
                                                    color={item.dataType === 'note' ? theme.secondary :
                                                        (item.type === 'income' ? theme.income : theme.expense)}
                                                />
                                            </View>

                                            <View style={{ flex: 1, marginLeft: 12 }}>
                                                <Text style={[styles.itemTitle, { color: theme.text }]}>{item.dataType === 'note' ? item.title : item.note}</Text>
                                                <Text style={[styles.itemSub, { color: theme.subText }]}>
                                                    {item.dataType === 'note' ? '' : item.type.toUpperCase()}</Text>
                                            </View>

                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                {item.dataType === 'transaction' && (
                                                    <Text style={[styles.amount, { color: item.type === 'income' ? theme.income : theme.expense }]}>
                                                        {item.cost.toLocaleString()}
                                                    </Text>
                                                )}
                                                <Ionicons
                                                    name={isExpanded ? "chevron-up" : "chevron-down"}
                                                    size={16}
                                                    color="#B2BEC3"
                                                    style={{ marginLeft: 8 }}
                                                />
                                            </View>
                                        </View>

                                        {/* if click show details*/}
                                        {isExpanded && (
                                            <View style={styles.detailsSection}>
                                                <View style={[styles.detailsDivider, { backgroundColor: theme.background }]} />

                                                {item.dataType === 'note' ? (
                                                    <View>
                                                        <Text style={[styles.detailsLabel, { color: theme.subText }]}>DETAILS</Text>
                                                        <Text style={[styles.detailsText, { color: theme.text }]}>
                                                            {item.details || 'No details added.'}
                                                        </Text>
                                                        <View style={styles.timeRow}>
                                                            <Ionicons name="time-outline" size={12} color="#636E72" />
                                                            <Text style={[styles.timeText, { color: theme.text }]}>{item.time || 'Not set'}</Text>
                                                        </View>
                                                    </View>
                                                ) : (
                                                    <View style={styles.transExpandedRow}>
                                                        <View style={{ flex: 1 }}>
                                                            <Text style={[styles.detailsLabel, { color: theme.subText }]}>TYPE</Text>
                                                            <Text style={[styles.detailsValue, { color: item.type === 'income' ? '#00B894' : '#FF7675' }]}>
                                                                {item.type.toUpperCase()}
                                                            </Text>
                                                        </View>
                                                        <View style={{ flex: 1, alignItems: 'flex-end' }}>
                                                            <Text style={[styles.detailsLabel, { color: theme.subText }]}>AMOUNT</Text>
                                                            <Text style={[styles.detailsValue, { color: theme.text }]}>
                                                                {item.cost.toLocaleString()} MMK</Text>
                                                        </View>
                                                    </View>
                                                )}
                                            </View>
                                        )}
                                    </View>
                                </TouchableOpacity>
                            </Swipeable>
                        );
                    }}
                />
                {/* delete dialog */}
                {showDeleteConfirm && (
                    <View style={styles.overlay}>
                        <View style={[styles.confirmBox, { backgroundColor: theme.card }]}>
                            <Ionicons name="alert-circle" size={45} color={theme.danger} />
                            <Text style={[styles.confirmTitle, { color: theme.text }]}>Are you sure?</Text>
                            <Text style={[styles.confirmSub, { color: theme.subText }]}>
                                This will permanently delete this {itemToDelete?.dataType}.
                            </Text>
                            <View style={styles.confirmActions}>
                                <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowDeleteConfirm(false)}>
                                    <Text style={[styles.cancelText, { color: theme.subText }]}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.finalDeleteBtn]}
                                    onPress={executeDelete}
                                >
                                    <Text style={[styles.finalDeleteText, { color: theme.danger }]}>Delete</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}
            </SafeAreaView>
        </GestureHandlerRootView>
    );
};

export default CalendarScreen;

const styles = StyleSheet.create({
    container: { flex: 1 },
    summaryCard: {
        flexDirection: 'row',
        marginHorizontal: 20,
        marginVertical: 10,
        padding: 15,
        borderRadius: 20,
        elevation: 3,
        shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 2 },
    },
    summaryItem: { flex: 1, alignItems: 'center' },
    summaryLabel: {
        fontSize: 9, fontWeight: '800',
        letterSpacing: 1
    },
    summaryValue: { fontSize: 15, fontWeight: '800', marginTop: 4 },
    divider: {
        width: 1,
        height: '80%',
    },
    filterRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 15, marginTop: 5 },
    chip: {
        paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 10, borderWidth: 1,
    },
    chipText: {
        fontSize: 12, fontWeight: '700',
    },
    iconBox: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    itemTitle: {
        fontSize: 15, fontWeight: '700',
        color: '#2D3436'
    },
    itemSub: {
        fontSize: 10,
        fontWeight: '800',
        marginTop: 2
    },
    amount: { fontSize: 15, fontWeight: '800' },
    editAction: {
        justifyContent: 'center',
        alignItems: 'center',
        width: 60,
        height: '100%',
        borderRadius: 18,
        marginBottom: 12,
        marginLeft: 10,
    },
    deleteAction: {
        justifyContent: 'center',
        alignItems: 'center',
        width: 60,
        borderRadius: 18,
        marginBottom: 10,
        marginLeft: -15,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    expandedCard: {
        borderColor: '#E0E0E0',
        borderWidth: 1,
        elevation: 5,
    },
    detailsContainer: {
        marginTop: 15,
        paddingTop: 10,
    },
    detailsDivider: {
        height: 1,
        marginBottom: 12,
    },

    detailsText: {
        fontSize: 14,
        lineHeight: 20,
    },
    timeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
    },
    timeText: {
        fontSize: 12,
        marginLeft: 4,
        fontWeight: '600',
    },
    card: {
        padding: 15,
        borderRadius: 18,
        marginBottom: 10,
        minHeight: 70,
    },
    detailsSection: {
        marginTop: 15,
        width: '100%',
    },

    detailsLabel: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.8,
        marginBottom: 4,
    },

    detailsValue: {
        fontSize: 14,
        fontWeight: '700',
    },
    transExpandedRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
    },
    confirmBox: {
        width: '80%',
        padding: 25,
        borderRadius: 25,
        alignItems: 'center',
    },
    confirmTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 15,
    },
    confirmSub: {
        fontSize: 14,
        textAlign: 'center',
        marginTop: 8,
        marginBottom: 25,
    },
    confirmActions: {
        flexDirection: 'row',
        gap: 15,
    },
    cancelBtn: {
        paddingVertical: 12,
        paddingHorizontal: 25,
    },
    finalDeleteBtn: {
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 12,
    },
    finalDeleteText: {
        color: 'white',
        fontWeight: 'bold',
    },
    cancelText: {
        fontWeight: '600',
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