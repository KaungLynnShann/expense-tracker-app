import { useTheme } from '@/context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import * as SQLite from 'expo-sqlite';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Notification Setup
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  } as Notifications.NotificationBehavior),
});
interface NoteCardProps {
  note: { title: string; date: string; time: string } | null;
  db: SQLite.SQLiteDatabase;
}

const NoteCard = ({ note }: NoteCardProps) => {
  const navigation = useNavigation<any>();

  const { theme } = useTheme();

  if (!note) return null;



  const today = new Date().toISOString().split('T')[0];

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => navigation.navigate('calendarRoute')}
    >
      <View style={[styles.noteCard, {
        backgroundColor: theme.card,
        borderLeftColor: theme.primary, shadowColor: theme.subText
      }]}>
        <View style={styles.topRow}>
          <Ionicons name="notifications-outline" size={14} color={theme.primary} />
          <Text style={[styles.upcomingText, { color: theme.primary }]}>UPCOMING ACTIVITY</Text>
        </View>

        <View style={styles.contentRow}>
          <Text style={[styles.noteTitle, { color: theme.text }]} numberOfLines={1}>{note.title}</Text>
          <Text style={[styles.timeText, { color: theme.text }]}>{note.time}</Text>
        </View>

        <Text style={[styles.dateText, { color: theme.subText }]}>
          {note.date === today ? 'Today' : note.date}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default NoteCard;

const styles = StyleSheet.create({
  noteCard: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 15,
    marginHorizontal: 20,
    marginVertical: 6,
    borderLeftWidth: 4,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  upcomingText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  contentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  noteTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    marginRight: 10,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '400',
  },
  dateText: {
    fontSize: 11,
    fontWeight: '500',
  },
});