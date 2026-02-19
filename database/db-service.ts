import * as SQLite from 'expo-sqlite';
import Toast from 'react-native-toast-message';

export const initDB = async (db: SQLite.SQLiteDatabase) => {
  try {

    db.execSync(`
          PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      details TEXT NOT NULL,
      selectedDate TEXT NOT NULL  CHECK (
        selectedDate GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
      ),
      time TEXT
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      note TEXT NOT NULL,
      cost REAL NOT NULL,
      date TEXT NOT NULL CHECK (
        date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
    ),
      type TEXT NOT NULL CHECK (type IN ('income', 'expense'))
    );
  `);

  } catch (error) {
     Toast.show({
          type: 'error',
          text1: 'Error initializing database',
        });
  }
}