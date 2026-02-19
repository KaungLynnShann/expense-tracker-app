import { useTheme } from '@/context/ThemeContext';
import { addTransaction, getTransactionById, updateTransaction } from '@/database/transactions';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import Toast from 'react-native-toast-message';

const AddTransactionScreen = () => {
  const db = useSQLiteContext();
  const router = useRouter();

  const [note, setNote] = useState('');
  const [cost, setCost] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [date, setDate] = useState(new Date());
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errors, setErrors] = useState({ note: false, cost: false });

  const costRef = useRef<TextInput>(null);
  const noteRef = useRef<TextInput>(null);

  const { id, mode } = useLocalSearchParams();
  const isEdit = mode === 'edit';
  const { theme } = useTheme();

  //for refresh and get id for update
  useEffect(() => {
    if (isEdit && id) {
      const fetchTransaction = async () => {
        try {
          const transaction = await getTransactionById(db, Number(id));
          if (transaction) {
            setNote(transaction.note);
            setCost(transaction.cost.toString());
            setDate(new Date(transaction.date));
            setType(transaction.type);
          }
        } catch (error) {
          Toast.show({
            type: 'error',
            text1: 'Failed to fetch transaction',
          })
        }
      };
      fetchTransaction();
    }
  }, [id, isEdit]);

  //save or update function
  const handleSave = async () => {

    if (!cost.trim()) {
      setErrors(prev => ({ ...prev, cost: true }));
      costRef.current?.focus();
      return;
    }
    if (!note.trim()) {
      setErrors(prev => ({ ...prev, note: true }));
      noteRef.current?.focus();
      return;
    }

    setIsLoading(true);

    try {
      const dateString = date.toISOString().split('T')[0];

      if (isEdit && id) {
        await updateTransaction(db, Number(id), {
          note: note,
          cost: Number(cost),
          date: dateString,
          type: type
        });
      } else {
        await addTransaction(db, note, Number(cost), dateString, type);
      }

      setIsSuccess(true);
      setTimeout(() => {
        Toast.show({
          type: 'success',
          text1: mode === 'edit' ? '✅ Updated' : '✅ Saved',
          text2: mode === 'edit' ? 'Your changes have been saved.' : 'New entry added successfully.',
          position: 'bottom',
          bottomOffset: 120,
        });
        router.back();
      }, 1000);

    } catch (error) {
      Toast.show({
        type: 'error',
        text1: mode === 'edit' ? 'updated failed' : 'save failed',
        text2: 'Something Wrong',
        position: 'bottom',
      });
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'android' ? 'height' : 'padding'}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.customHeader}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backButton, { backgroundColor: theme.background }]}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {isEdit ? 'Edit Transaction' : 'New Transaction'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Type Selector */}
        <View style={[styles.typeContainer, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[styles.typeButton, type === 'income' && { backgroundColor: theme.income }]}
            onPress={() => setType('income')}
          >
            <Text style={[styles.typeText, { color: theme.subText }, type === 'income' && { color: 'white' }]}>Income</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeButton, type === 'expense' && { backgroundColor: theme.expense }]}
            onPress={() => setType('expense')}
          >
            <Text style={[styles.typeText, { color: theme.subText }, type === 'expense' && { color: 'white' }]}>Expense</Text>
          </TouchableOpacity>
        </View>

        {/* Date Picker */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>DATE</Text>
          <TouchableOpacity
            style={[styles.datePickerCard, { backgroundColor: theme.card, borderColor: theme.card }]}
            onPress={() => setDatePickerVisibility(true)}
          >
            <View style={[styles.dateIconWrapper, { backgroundColor: theme.background }]}>
              <Ionicons name="calendar-outline" size={20} color={theme.primary} />
            </View>
            <Text style={[styles.dateValue, { color: theme.text }]}>{date.toLocaleDateString('en-GB')}</Text>
          </TouchableOpacity>
        </View>

        {/* Amount Input */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>AMOUNT (MMK)</Text>
          <TextInput
            ref={costRef}
            style={[styles.amountInput, {
              color: theme.text, borderBottomColor: theme.card,
              fontSize: errors.cost ? 16 : 32
            }]}
            placeholder={errors.cost ? "Please enter amount" : "0.00"}
            placeholderTextColor={errors.cost ? theme.danger : theme.subText}
            keyboardType="numeric"
            value={cost}
            onChangeText={(text) => {
              const cleanNumber = text.replace(/[^0-9.]/g, '');

              if (cleanNumber.split('.').length <= 2) {
                setCost(cleanNumber);
                if (cleanNumber.trim()) setErrors(prev => ({ ...prev, cost: false }));
              }
            }}
          />
        </View>

        {/* Note Input */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>DESCRIPTION</Text>
          <TextInput
            ref={noteRef}
            style={[styles.input, { color: theme.text, borderBottomColor: theme.card, fontSize: errors.note ? 12 : 18 }]}
            placeholder={errors.note ? "Description is required!" : "What is this for?"}
            placeholderTextColor={errors.note ? theme.danger : theme.subText}
            value={note}
            onChangeText={(text) => {
              setNote(text);
              if (text.trim()) setErrors(prev => ({ ...prev, note: false }));
            }}
          />
        </View>
      </ScrollView>

      {/* Save Button */}
      <View style={[styles.footer, { backgroundColor: theme.background }]}>
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: isSuccess ? theme.primary : theme.primary }]}
          onPress={handleSave}
          disabled={isLoading || isSuccess}
        >
          {isSuccess ? (
            <Ionicons name="checkmark-circle" size={26} color="white" />
          ) : (
            <Text style={[styles.saveButtonText, { color: 'white' }]}>
              {isLoading ? "Processing..." : (isEdit ? "Update Transaction" : "Save Transaction")}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={(d) => { setDate(d); setDatePickerVisibility(false); }}
        onCancel={() => setDatePickerVisibility(false)}
      />
    </KeyboardAvoidingView>
  );
};

export default AddTransactionScreen;

const styles = StyleSheet.create({
  container: { padding: 25 },
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  typeContainer: { flexDirection: 'row', borderRadius: 15, padding: 5, marginBottom: 25 },
  typeButton: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12 },
  typeText: { fontWeight: '700' },
  inputGroup: { marginBottom: 25 },
  label: { fontSize: 11, fontWeight: '800', marginBottom: 10, letterSpacing: 1 },
  datePickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 2,
    shadowOpacity: 0.05,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  dateIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  dateValue: { fontSize: 18, fontWeight: '600' },
  amountInput: {
    fontSize: 32,
    fontWeight: 'bold',
    borderBottomWidth: 2,
    paddingVertical: 10
  },
  input: {
    fontSize: 18,
    borderBottomWidth: 2,
    paddingVertical: 12
  },
  saveButton: {
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    elevation: 4,
    minHeight: 60
  },
  saveButtonText: { fontSize: 16, fontWeight: 'bold' },
  footer: { paddingHorizontal: 25, paddingBottom: 50 },
});