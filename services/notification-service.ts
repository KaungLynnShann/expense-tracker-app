import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';
import { Platform } from 'react-native';
import Toast from 'react-native-toast-message';

export const scheduleNoteNotification = async (note: any) => {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('note-alerts', {
        name: 'Note Alerts',
        importance: Notifications.AndroidImportance.MAX,
      });
    }

    const timeParts = note.time.match(/(\d+):(\d+)\s*(AM|PM)/i);

    let hours = parseInt(timeParts[1], 10);
    const minutes = parseInt(timeParts[2], 10);
    const modifier = timeParts[3].toUpperCase();

    if (modifier === 'PM' && hours !== 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;

    const dateStr = note.date || note.selectedDate;
    const formattedDate = dateStr.includes('/') ? dateStr.split('/').reverse().join('-') : dateStr;

    //actual time
    const actualEventTime = new Date(`${formattedDate}T${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`);

    if (isNaN(actualEventTime.getTime())) {
      return;
    }

    // noti send early 15 min
    let finalNotiTime = new Date(actualEventTime.getTime() - 15 * 60000);
    const now = new Date();

    // if noti send time less than 15 min 
    if (finalNotiTime <= now) {
      finalNotiTime = new Date(now.getTime() + 20000);
    }

    //noti send sort
    const notiIdentifier = String(note.id);

    //noti format
    await Notifications.scheduleNotificationAsync({
      identifier: notiIdentifier,
      content: {
        title: "Upcoming Activity! 🔔",
        body: `Don't forget "${note.title}" at ${note.time}`,
        priority: Notifications.AndroidNotificationPriority.MAX,
        sound: true,
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: finalNotiTime,
        channelId: 'note-alerts',
      } as any,
    });

    Toast.show({
      type: 'success',
      text1: 'Reminder Set! ⏰',
      text2: `Notify at ${finalNotiTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      position: 'bottom',
    });

  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Server Error',
      position: 'bottom',
    })
  }
};