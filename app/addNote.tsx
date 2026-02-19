import { useTheme } from '@/context/ThemeContext';
import { addNote, getNoteById, updateNote } from '@/database/note';
import { scheduleNoteNotification } from '@/services/notification-service';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import {
    KeyboardAvoidingView, Platform, ScrollView, StyleSheet,
    Text, TextInput, TouchableOpacity, View
} from 'react-native';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import Toast from 'react-native-toast-message';


const AddNote = () => {
    const db = useSQLiteContext();
    const router = useRouter();

    const [title, setTitle] = useState('');
    const [details, setDetails] = useState('');
    const [date, setDate] = useState(new Date());
    const [displayTime, setDisplayTime] = useState('');

    const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
    const [isTimePickerVisible, setTimePickerVisibility] = useState(false);


    const { id, mode } = useLocalSearchParams() // for update details show
    const isEdit = mode === 'edit';// for update details show 

    const { theme } = useTheme();
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const [errors, setErrors] = useState({ title: false, details: false });

    const titleRef = useRef<TextInput>(null);
    const detailsRef = useRef<TextInput>(null);

    //for refresh and get id for update
    useEffect(() => {
        if (isEdit && id) {
            const fetchNote = async () => {
                if (isEdit && id)
                    try {
                        const note = await getNoteById(db, Number(id));
                        if (note) {
                            setTitle(note.title);
                            setDetails(note.details);
                            setDate(new Date(note.selectedDate));
                            setDisplayTime(note.time);
                        }
                        else {
                            const now = new Date();
                            const currentTime = now.toLocaleTimeString('en-US',
                                { hour: '2-digit', minute: '2-digit', hour12: true });
                            setDisplayTime(currentTime.toUpperCase());
                        }
                    } catch (error) {
                        Toast.show({
                            type: 'error',
                            text1: 'Failed to fetch transaction',
                        })
                    }
            };
            fetchNote();
        }

    }, [id, isEdit]);

    //confirm time
    const handleConfirmTime = (selectedTime: Date) => {
        const updatedDate = new Date(date);
        updatedDate.setHours(selectedTime.getHours());
        updatedDate.setMinutes(selectedTime.getMinutes());

        const formattedTime = updatedDate.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        }).toUpperCase();

        setDate(updatedDate);
        setDisplayTime(formattedTime);
        setTimePickerVisibility(false);
    };

    //save or update function
    const handleSave = async () => {
        if (!title.trim()) {
            setErrors(prev => ({ ...prev, title: true }));
            titleRef.current?.focus();
            return;
        }

        if (!details.trim()) {
            setErrors(prev => ({ ...prev, details: true }));
            detailsRef.current?.focus();
            return;
        }
        setIsLoading(true);
        try {
            const dateString = date.toISOString().split('T')[0];
            const timeString = date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            }).toUpperCase();

            let finalId = id;

            if (isEdit && id) {

                const oldNotiId = String(id);
                await Notifications.cancelScheduledNotificationAsync(oldNotiId);//if edit noti cancel

                await updateNote(db, Number(id), {
                    title: title,
                    details: details,
                    date: dateString,
                    time: displayTime

                });
            }
            else {
                const result = await addNote(db, title, details, dateString, timeString);
                finalId =String(result.lastInsertRowId);
            }

            //noti send
            const noteForNoti = {
                // id: id || Date.now().toString(),
                id: finalId,
                title,
                date: dateString,
                time: isEdit ? displayTime : timeString
            };

            await scheduleNoteNotification(noteForNoti);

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
                text1: mode === 'edit' ? 'Updated failed' : 'Save failed',
                text2: 'Something Wrong',
                position: 'bottom',
            });
        }
        finally {
            setIsLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'android' ? 'height' : 'padding'}
            style={[styles.container, { backgroundColor: theme.background }]}
        >
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.customHeader}>
                <TouchableOpacity onPress={() => router.back()}
                    style={[styles.backButton, { backgroundColor: theme.background }]}>
                    <Ionicons name="chevron-back" size={24} color={theme.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: theme.text }]}>{isEdit ? 'Edit Note' : 'New Note'}</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

                {/* Date & Time Row*/}
                <View style={styles.dateTimeRow}>
                    <TouchableOpacity
                        style={[styles.miniCard,
                        {
                            backgroundColor: theme.card, shadowColor: theme.text,
                            borderColor: theme.card
                        }]}
                        onPress={() => setDatePickerVisibility(true)}
                    >
                        <View style={[styles.iconWrapper, { backgroundColor: theme.background }]}>
                            <Ionicons name="calendar" size={18} color={theme.primary} />
                        </View>
                        <View style={styles.cardInfo}>
                            <Text style={[styles.cardLabel, { color: theme.subText }]}>DATE</Text>
                            <Text style={[styles.cardValue, { color: theme.text }]}>{date.toLocaleDateString('en-GB')}</Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.miniCard,
                        {
                            marginLeft: 15, backgroundColor: theme.card, borderColor: theme.card,
                            shadowColor: theme.text
                        }]}
                        onPress={() => setTimePickerVisibility(true)}
                    >
                        <View style={[styles.iconWrapper, { backgroundColor: theme.background }]}>
                            <Ionicons name="time" size={18} color={theme.primary} />
                        </View>
                        <View style={styles.cardInfo}>
                            <Text style={[styles.cardLabel, { color: theme.subText }]}>TIME</Text>
                            <Text style={[styles.cardValue, { color: theme.text }]}>
                                {displayTime || date.toLocaleTimeString('en-US',
                                    { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()}
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Title Input */}
                <View style={styles.inputGroup}>
                    <Text style={[styles.fieldLabel, { color: theme.text }]}>TITLE</Text>
                    <TextInput
                        ref={titleRef}
                        placeholder={errors.title ? "Please enter a title" : "What's on your mind?"}
                        style={[
                            styles.titleInput,
                            {
                                color: theme.text,
                                borderBottomColor: theme.card
                            }
                        ]}
                        value={title}
                        onChangeText={(text) => {
                            setTitle(text);
                            if (text.trim()) setErrors(prev => ({ ...prev, title: false }));
                        }}
                        placeholderTextColor={errors.title ? theme.danger : theme.subText}
                    />
                </View>

                {/* Notification Info Text  */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: -10 }}>
                    <Ionicons name="information-circle-outline" size={15} color={theme.primary} />
                    <Text style={{
                        fontSize: 11,
                        color: theme.subText,
                        marginLeft: 5,
                        fontStyle: 'italic',
                        fontWeight: '500'
                    }}>
                        Notification will be sent 15 mins before the activity.
                    </Text>
                </View>

                {/* Details Input */}
                <View style={styles.inputGroup}>
                    <Text style={[styles.fieldLabel, { color: theme.text }]}>DETAILS</Text>
                    <TextInput
                        ref={detailsRef}
                        placeholder={errors.details ? "Notes detail is required!" : "Write your thoughts here..."}
                        style={[
                            styles.detailsInput,
                            {
                                color: theme.subText,
                                borderBottomColor: theme.card
                            }
                        ]}
                        multiline
                        value={details}
                        onChangeText={(text) => {
                            setDetails(text);
                            if (text.trim()) setErrors(prev => ({ ...prev, details: false }));
                        }}
                        textAlignVertical="top"
                        placeholderTextColor={errors.details ? theme.danger : theme.subText}
                    />
                </View>
            </ScrollView>

            {/* Save Button */}
            <View style={[styles.footer, { backgroundColor: theme.background }]}>
                <TouchableOpacity
                    style={[styles.saveButton,
                    { backgroundColor: isSuccess ? theme.primary : theme.primary, shadowColor: theme.primary }
                    ]}
                    onPress={handleSave}
                    disabled={isLoading || isSuccess}
                >
                    {isSuccess ? (
                        <Ionicons name="checkmark-circle" size={24} color="white" />
                    ) : (
                        <Text style={[styles.saveButtonText, { color: 'white' }]}>

                            {isLoading ? "Processing..." : (isEdit ? "Update Note" : "Save Note")}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>

            {/* Modals */}
            <DateTimePickerModal
                isVisible={isDatePickerVisible}
                mode="date"
                onConfirm={(d) => { setDate(d); setDatePickerVisibility(false); }}
                onCancel={() => setDatePickerVisibility(false)}
            />
            <DateTimePickerModal
                isVisible={isTimePickerVisible}
                mode="time"
                is24Hour={false}
                locale="en_US"
                onConfirm={handleConfirmTime}
                onCancel={() => setTimePickerVisibility(false)}
            />
        </KeyboardAvoidingView>
    );
};

export default AddNote;

const styles = StyleSheet.create({
    container: { flex: 1 },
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
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
    },
    content: { paddingHorizontal: 25, paddingTop: 20, paddingBottom: 40 },
    dateTimeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 30,
    },
    miniCard: {
        flex: 1,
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
    iconWrapper: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardInfo: { marginLeft: 10 },
    cardLabel: {
        fontSize: 9,
        fontWeight: '800', letterSpacing: 0.5
    },
    cardValue: {
        fontSize: 14,
        fontWeight: 'bold'
    },
    inputGroup: { marginBottom: 25 },
    fieldLabel: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 10,
    },
    titleInput: {
        fontSize: 20,
        fontWeight: '700',
        borderBottomWidth: 1.5,
        paddingVertical: 10,
    },
    detailsInput: {
        fontSize: 16,
        borderBottomWidth: 1.5,
        minHeight: 120,
        paddingVertical: 10,
    },
    saveButton: {
        paddingVertical: 16,
        borderRadius: 18,
        alignItems: 'center',
        marginTop: 10,
        elevation: 4,
        shadowOpacity: 0.3,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 5 },
    },
    saveButtonText: {
        fontSize: 15,
        fontWeight: 'bold'
    },
    footer: {
        paddingHorizontal: 25,
        paddingBottom: 50,
    },
});