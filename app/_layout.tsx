import BottomNavBar from "@/components/BottomNavBar";
import FloatingAddButton from "@/components/FloatingAddButton";
import { ThemeProvider } from "@/context/ThemeContext";
import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { PaperProvider } from "react-native-paper";
import Toast, { BaseToast, ErrorToast } from 'react-native-toast-message';

export default function RootLayout() {
  const toastConfig = {
  success: (props: any) => (
    <BaseToast
      {...props}
      style={{ 
        borderLeftColor: '#2ecc71',
        backgroundColor: '#fff', 
        borderRadius: 15,
        height: 70,
        width: '90%',
        elevation: 10,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        marginTop: 10
      }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{
        fontSize: 16,
        fontWeight: 'bold',
        color: '#2c3e50'
      }}
      text2Style={{
        fontSize: 13,
        color: '#7f8c8d'
      }}
    />
  ),
  error: (props: any) => (
    <ErrorToast
      {...props}
      style={{ borderLeftColor: '#e74c3c', borderRadius: 15, width: '90%' }}
      text1Style={{ fontSize: 16, fontWeight: 'bold' }}
      text2Style={{ fontSize: 13 }}
    />
  )
};
  return (
    <>
      <ThemeProvider>
        <PaperProvider>
          <SQLiteProvider databaseName="noteApp.db">
            <Stack />
            <FloatingAddButton />
            <BottomNavBar />
          </SQLiteProvider>
        </PaperProvider>
      </ThemeProvider>
      <Toast config={toastConfig} />
    </>
  )
}
