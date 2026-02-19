import * as SQLite from 'expo-sqlite';
import Toast from 'react-native-toast-message';

//**************************** INSERT TO DATABASE *************** */
export const addTransaction = async (db: SQLite.SQLiteDatabase,note : String, cost : Number, date : String, type : 'expense' | 'income') => {
  const statement = await db.prepareAsync(
    'INSERT INTO transactions (note, cost, date, type) VALUES (?, ?, ?, ?);'
  );

  try {
    await statement.executeAsync([String(note), Number(cost), String(date), String(type)]);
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


//**************************** UPDATE TRANSACTION *************** */
export const updateTransaction = async ( db: SQLite.SQLiteDatabase,
  id: number, 
  updates: { note?: string, cost?: number, date?: string, type?: 'income' | 'expense' }
) => {
  let query = 'UPDATE transactions SET ';
  let params: any[] = [];
  let sets: string[] = [];

  if (updates.note !== undefined) {
    sets.push('note = ?');
    params.push(updates.note);
  }
  if (updates.cost !== undefined) {
    sets.push('cost = ?');
    params.push(updates.cost);
  }
  if (updates.date !== undefined) {
    sets.push('date = ?');
    params.push(updates.date);
  }
  if (updates.type !== undefined) {
    sets.push('type = ?');
    params.push(updates.type);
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

//**************************** DELETE TRANSACTION *************** */
export const deleteTransaction = async (db: SQLite.SQLiteDatabase, id: number) => {

  const statement = await db.prepareAsync(
    'DELETE FROM transactions WHERE id = ?;'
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

//**************************** FETCH ALL TRANSACTIONS *************** */
export const filterTransactions = async (db: SQLite.SQLiteDatabase,startDate: string, endDate: string, noteSearch?: string,
   date?: string, type?: string) => {
  try {
    let query = 'SELECT * FROM transactions WHERE 1=1';
    let params: any[] = [];

      if (startDate && endDate) {
      query += ' AND date BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    if (noteSearch &&noteSearch.trim() !== "") {
      query += ' AND (note LIKE ? OR type LIKE ?)';
      params.push(`%${noteSearch}%`,`%${noteSearch}%`);
    }

    if (date && date.trim() !== "") {
      query += ' AND date = ?';
      params.push(date);
    }

    if (type && type.trim() !== "") {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY date DESC';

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
export const getTransactionById = async (db: any, id: number | string) => {
  try {
    const result = await db.getFirstAsync('SELECT * FROM transactions WHERE id = ?', [id]);
    return result;
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Sever Error',
    })
    return null;
  }
};

//**************************** FETCH FOR GRAPH DATA *************** */

export const getGraphData = async (db: SQLite.SQLiteDatabase) => {
  try {
    const result = await db.getAllAsync(`
      SELECT 
        strftime('%m', date) as month, 
        SUM(CASE WHEN type = 'income' THEN cost ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN cost ELSE 0 END) as expense
      FROM transactions 
      WHERE date >= date('now', '-6 month') 
      GROUP BY month 
      ORDER BY date ASC
    `);
    return result;
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Sever Error',
    })
    return [];
  }
};

//**************************** BALANCE DIFFERENT BETWEEN INCOME AND EXPENSE *************** */

export const getBalanceData = async (db: SQLite.SQLiteDatabase) => {
  const result = await db.getFirstAsync<{ income: number, expense: number }>(`
    SELECT 
      SUM(CASE WHEN type = 'income' THEN cost ELSE 0 END) as income,
      SUM(CASE WHEN type = 'expense' THEN cost ELSE 0 END) as expense
    FROM transactions
    WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now')
  `);
  return {
    income: result?.income || 0,
    expense: result?.expense || 0
  };
};

//**************************** LIMIT 3 RECENT TRANSACTIONS BY TYPE *************** */

export const getRecentByType = async (db: SQLite.SQLiteDatabase, type: 'income' | 'expense') => {
  return await db.getAllAsync(`
    SELECT * FROM transactions 
    WHERE type = ? 
    ORDER BY date DESC, id DESC 
    LIMIT 3
  `, [type]);
};