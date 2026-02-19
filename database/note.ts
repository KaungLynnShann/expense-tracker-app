import * as SQLite from 'expo-sqlite';
import Toast from 'react-native-toast-message';

export interface Note {
  id: number;
  title: string;
  details: string;
  selectedDate: string;
  time: string;
}

//**************************** INSERT NOTE TO DATABASE *************** */
export const addNote = async (db: SQLite.SQLiteDatabase, title: string, details: string, selectedDate: string, time: string) => {
  const statement = await db.prepareAsync(
    'INSERT INTO notes (title, details, selectedDate,time) VALUES (?, ?, ?, ?);'
  );
  try {
    const result = await statement.executeAsync([String(title), String(details), String(selectedDate), String(time)]);
    return result;
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Sever Error',
    })
    throw error;
  } finally {
    await statement.finalizeAsync();
  }
};

//**************************** UPDATE NOTE *************** */
export const updateNote = async (db: SQLite.SQLiteDatabase, id: number,
  updates: { title?: string, details?: string, date?: string, time?: string }) => {
  let query = 'UPDATE notes SET ';
  let params: any[] = [];
  let sets: string[] = [];

  if (updates.title !== undefined) {
    sets.push('title = ?');
    params.push(updates.title);
  }
  if (updates.details !== undefined) {
    sets.push('details = ?');
    params.push(updates.details);
  }
  if (updates.date !== undefined) {
    sets.push('selectedDate = ?');
    params.push(updates.date);
  }
  if (updates.time !== undefined) {
    sets.push('time = ?');
    params.push(updates.time);
  }

  if (sets.length === 0) return;

  query += sets.join(', ') + ' WHERE id = ?';
  params.push(id);

  try {
    await db.runAsync(query, params);
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Sever Error',
    })
  }
};

//**************************** DELETE NOTE *************** */
export const deleteNote = async (db: SQLite.SQLiteDatabase, id: number) => {
  const statement = await db.prepareAsync(
    'DELETE FROM notes WHERE id = ?;'
  );
  try {
    await statement.executeAsync([id]);
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Sever Error',
    })
    throw error;
  } finally {
    await statement.finalizeAsync();
  }
};

//**************************** FETCH ALL NOTES *************** */
export const filterNotes = async (db: SQLite.SQLiteDatabase, startDate: string, endDate: string, title?: string, date?: string) => {
  try {
    let query = 'SELECT * FROM notes WHERE 1=1';
    let params: any[] = [];

    if (startDate && endDate) {
      query += ' AND selectedDate BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    if (title && title.trim() !== "") {
      query += ' AND (title LIKE ? OR details LIKE ?)';
      params.push(`%${title}%`, `%${title}%`);
    }

    if (date && date.trim() !== "") {
      query += ' AND selectedDate = ?';
      params.push(date);
    }

    query += ' ORDER BY selectedDate DESC';
    const results = await db.getAllAsync(query, params);
    return results;
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Sever Error',
    })
    return [];
  }
};

//**************************** FETCH WITH ID  *********************** */
export const getNoteById = async (db: SQLite.SQLiteDatabase, id: number | string): Promise<Note | null> => {
  try {
    const result = await db.getFirstAsync<Note>('SELECT * FROM notes WHERE id = ?', [id]);
    return result;
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Sever Error',
    })
    return null;
  }
}
//**************************** FETCH RECENT NOTES *************** */

export const getUpcomingNote = async (db: SQLite.SQLiteDatabase) => {
  const now = new Date();
  const currentDate = now.toISOString().split('T')[0]; // YYYY-MM-DD

  const currentTime = now.getHours().toString().padStart(2, '0') + ":" +
    now.getMinutes().toString().padStart(2, '0');

  const result = await db.getFirstAsync<{ title: string, time: string, date: string }>(`
    SELECT title, time, selectedDate 
    FROM notes 
    WHERE 
      selectedDate > ? 
      OR 
      (selectedDate = ? AND 
        (
          CASE 
            /* PM ဖြစ်ပြီး 12:00 မဟုတ်ရင် 12 ပေါင်းမယ် (ဥပမာ 1:00 PM -> 13:00) */
            WHEN time LIKE '%PM' AND substr(time, 1, instr(time, ':')-1) != '12' 
              THEN printf('%02d', CAST(substr(time, 1, instr(time, ':')-1) AS INT) + 12) || substr(time, instr(time, ':'), 3)
            /* AM ဖြစ်ပြီး 12:00 ဖြစ်ရင် 00 ပြောင်းမယ် (ဥပမာ 12:00 AM -> 00:00) */
            WHEN time LIKE '%AM' AND substr(time, 1, instr(time, ':')-1) = '12' 
              THEN '00' || substr(time, instr(time, ':'), 3)
            /* ကျန်တဲ့အချိန်တွေကို ရှေ့မှာ 0 ဖြည့်မယ် (ဥပမာ 7:30 AM -> 07:30) */
            ELSE 
              printf('%02d', CAST(substr(time, 1, instr(time, ':')-1) AS INT)) || substr(time, instr(time, ':'), 3)
          END
        ) >= ?
      )
    ORDER BY 
      selectedDate ASC, 
      CASE 
        WHEN time LIKE '%PM' AND substr(time, 1, instr(time, ':')-1) != '12' 
          THEN CAST(substr(time, 1, instr(time, ':')-1) AS INT) + 12
        WHEN time LIKE '%AM' AND substr(time, 1, instr(time, ':')-1) = '12' 
          THEN 0
        ELSE CAST(substr(time, 1, instr(time, ':')-1) AS INT)
      END ASC,
      substr(time, instr(time, ':')+1, 2) ASC
    LIMIT 1
  `, [currentDate, currentDate, currentTime]);

  return result;
};