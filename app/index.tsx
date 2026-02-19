import { initDB } from "@/database/db-service";
import HomeScreen from "@/screens/HomeScreen";
import { Stack } from "expo-router";
import { SQLiteProvider } from 'expo-sqlite';
import { LogBox, StyleSheet, View } from "react-native";

//for sdk 53 not support push noti
LogBox.ignoreLogs([
  '`expo-notifications` functionality is not fully supported in Expo Go',
  'expo-notifications: Android Push notifications (remote notifications) functionality provided by expo-notifications was removed from Expo Go',
  'Unable to resolve manifest assets',
]);

export default function Index() {
  return (
    <>
    <Stack.Screen options={{ headerShown: false }} />
    <SQLiteProvider databaseName="noteApp.db" onInit={initDB}>
      <View style={styles.mainWrapper}>
        <View style={styles.container}>
          <HomeScreen /> 
        </View>
      </View>
    </SQLiteProvider>
    </>
  );
}

const styles = StyleSheet.create({
  mainWrapper: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
});