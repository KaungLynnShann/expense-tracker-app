import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

export const BalanceCard = ({ income, expense }: { income: number, expense: number }) => {
    const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

    return (
        <View style={styles.card}>

            <View style={styles.headerRow}>
                <Text style={styles.monthText}>{currentMonth}</Text>
                <View style={styles.totalLabel}>
                    <Text style={styles.labelText}>Total Balance</Text>
                </View>
            </View>

            <Text style={styles.balance}>
                {(income - expense).toLocaleString()} <Text style={styles.currency}>MMK</Text>
            </Text>

            <View style={styles.separator} />
            <View style={styles.statsRow}>
                <View style={styles.statItem}>
                    <View style={styles.iconCircle}>
                        <Ionicons name="arrow-down" size={16} color="#00B894" />
                    </View>
                    <View>
                        <Text style={styles.statLabel}>INCOME</Text>
                        <Text style={styles.incomeAmount}>+{income.toLocaleString()}</Text>
                    </View>
                </View>

                <View style={styles.statItem}>
                    <View style={[styles.iconCircle, { backgroundColor: '#FF7675' }]}>
                        <Ionicons name="arrow-up" size={16} color="#FFF" />
                    </View>
                    <View>
                        <Text style={styles.statLabel}>EXPENSE</Text>
                        <Text style={styles.expenseAmount}>-{expense.toLocaleString()}</Text>
                    </View>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#00B894',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 20,
        marginHorizontal: 20,
        marginVertical: 8,
        elevation: 8,
        shadowColor: '#00B894',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6
    },
    monthText: { color: '#E0F7F2', fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
    totalLabel: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    labelText: { color: '#FFF', fontSize: 11, fontWeight: '600' },
    balance: {
        color: '#FFF',
        fontSize: 28,
        fontWeight: '800',
        textAlign: 'right',
        marginBottom: 12
    },
    currency: { fontSize: 14, fontWeight: '400', opacity: 0.8 },
    separator: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.15)',
        marginBottom: 12
    },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
    statItem: { flexDirection: 'row', alignItems: 'center' },
    iconCircle: {
        width: 28,
        height: 28,
        backgroundColor: '#FFF',
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8
    },
    statLabel: { color: '#E0F7F2', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
    incomeAmount: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },
    expenseAmount: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },
});