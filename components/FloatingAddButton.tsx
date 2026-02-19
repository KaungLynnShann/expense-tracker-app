import { useTheme } from '@/context/ThemeContext';
import { usePathname, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { FAB, Portal } from 'react-native-paper';

const FloatingAddButton = () => {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
   const { theme } = useTheme();
  if (pathname.includes('addNote') || pathname.includes('addTransaction')) return null;

  return (
    // for floating button 
    <Portal>
      <FAB.Group
        open={open}
        visible
        color='white'
        icon={open ? 'close' : 'plus'}
        backdropColor="rgba(0, 0, 0, 0.4)"
        actions={[
          {
            icon: 'cash-edit',
            label: 'Transaction',
            labelTextColor : 'white',
            color: theme.income,
            onPress: () => router.push('/addTransaction'),
            labelStyle: styles.labelShadow,
          },
          {
            icon: 'note-text-outline',
            label: 'Note',
            labelTextColor : 'white',
            color: theme.secondary,
            onPress: () => router.push('/addNote'),
            labelStyle: styles.labelShadow,
          },
        ]}
        onStateChange={({ open }) => setOpen(open)}
        fabStyle={{ backgroundColor: theme.primary, borderRadius: 50 ,marginBottom: 80,marginRight: 10}}
      />
    </Portal>
  );
};

const styles = StyleSheet.create({
  labelShadow: {
    fontSize: 16,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.75)', 
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 5, 
  },
});

export default FloatingAddButton;