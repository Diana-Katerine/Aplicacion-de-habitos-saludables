import { Router, type Response } from 'express';
import crypto from 'node:crypto';
import { dbExecute, dbQuery, dbQueryOne } from '../db/index';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Formateador para registros de seguimiento desde MySQL
function formatLogRow(row: any) {
  let formattedDate = row.log_date;
  if (row.log_date instanceof Date) {
    formattedDate = row.log_date.toISOString().slice(0, 10);
  } else if (typeof row.log_date === 'string') {
    formattedDate = row.log_date.slice(0, 10);
  }

  return {
    id: row.id,
    habitId: row.habit_id,
    userId: row.user_id,
    logDate: formattedDate,
    completedValue: Number(row.completed_value),
    isCompleted: Boolean(row.is_completed),
    energyLevel: row.energy_level ? Number(row.energy_level) : null,
    moodTag: row.mood_tag || null,
    journalEntry: row.journal_entry || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// 1. Obtener registros de seguimiento (con filtros por habitId, startDate, endDate, date)
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const { habitId, startDate, endDate, date } = req.query;

    let sql =
      "SELECT id, habit_id, user_id, DATE_FORMAT(log_date, '%Y-%m-%d') as log_date, completed_value, is_completed, energy_level, mood_tag, journal_entry, created_at, updated_at FROM habit_logs WHERE user_id = ?";
    const params: unknown[] = [userId];

    if (habitId && typeof habitId === 'string') {
      sql += ' AND habit_id = ?';
      params.push(habitId);
    }

    if (date && typeof date === 'string') {
      sql += ' AND log_date = ?';
      params.push(date);
    } else {
      if (startDate && typeof startDate === 'string') {
        sql += ' AND log_date >= ?';
        params.push(startDate);
      }
      if (endDate && typeof endDate === 'string') {
        sql += ' AND log_date <= ?';
        params.push(endDate);
      }
    }

    sql += ' ORDER BY log_date DESC, created_at DESC';

    const rows = await dbQuery(sql, params);
    res.json({ logs: rows.map(formatLogRow) });
  } catch (err) {
    console.error('Error al consultar logs (MySQL):', err);
    res.status(500).json({ error: 'Error interno al consultar los registros de hábitos.' });
  }
});

function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

// 2. Registrar o actualizar el progreso de un hábito en una fecha (Upsert)
router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const {
      habitId,
      logDate,
      completedValue,
      isCompleted,
      energyLevel,
      moodTag,
      journalEntry,
    } = req.body || {};

    if (!habitId || typeof habitId !== 'string') {
      res.status(400).json({ error: 'El habitId es requerido.' });
      return;
    }

    if (!logDate || typeof logDate !== 'string' || !isValidCalendarDate(logDate)) {
      res.status(400).json({ error: 'Debes proporcionar una fecha calendario válida en formato YYYY-MM-DD (logDate).' });
      return;
    }

    const habit = await dbQueryOne(
      `SELECT id, target_value FROM habits WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
      [habitId, userId]
    );

    if (!habit) {
      res.status(404).json({ error: 'Hábito no encontrado o no autorizado.' });
      return;
    }

    if (completedValue !== undefined) {
      const nVal = Number(completedValue);
      if (!Number.isFinite(nVal) || nVal < 0 || nVal > 100000) {
        res.status(400).json({ error: 'El valor completado debe ser un número mayor o igual a 0.' });
        return;
      }
    }
    const value = completedValue !== undefined ? Number(completedValue) : Number(habit.target_value);
    const completed =
      isCompleted !== undefined ? (isCompleted ? 1 : 0) : value >= Number(habit.target_value) ? 1 : 0;

    let energy: number | null = null;
    if (energyLevel !== undefined && energyLevel !== null) {
      const nEnergy = Number(energyLevel);
      if (!Number.isInteger(nEnergy) || nEnergy < 1 || nEnergy > 5) {
        res.status(400).json({ error: 'El nivel de energía debe ser un número entero entre 1 y 5.' });
        return;
      }
      energy = nEnergy;
    }

    const validMoods = ['focused', 'motivated', 'calm', 'tired', 'stressed'];
    let mood: string | null = null;
    if (moodTag !== undefined && moodTag !== null && String(moodTag).trim() !== '') {
      if (!validMoods.includes(String(moodTag))) {
        res.status(400).json({ error: 'El estado de ánimo indicado no es válido.' });
        return;
      }
      mood = String(moodTag);
    }

    const journal = typeof journalEntry === 'string' ? journalEntry.trim().slice(0, 2000) : null;

    const existing = await dbQueryOne(
      `SELECT id FROM habit_logs WHERE habit_id = ? AND log_date = ? AND user_id = ?`,
      [habitId, logDate, userId]
    );

    let logId: string;

    if (existing) {
      logId = existing.id;
      await dbExecute(
        `UPDATE habit_logs
         SET completed_value = ?, is_completed = ?, energy_level = ?, mood_tag = ?, journal_entry = ?, updated_at = NOW()
         WHERE id = ? AND user_id = ?`,
        [value, completed, energy, mood, journal, logId, userId]
      );
    } else {
      logId = crypto.randomUUID();
      await dbExecute(
        `INSERT INTO habit_logs (
          id, habit_id, user_id, log_date, completed_value, is_completed, energy_level, mood_tag, journal_entry
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [logId, habitId, userId, logDate, value, completed, energy, mood, journal]
      );
    }

    const saved = await dbQueryOne(
      "SELECT id, habit_id, user_id, DATE_FORMAT(log_date, '%Y-%m-%d') as log_date, completed_value, is_completed, energy_level, mood_tag, journal_entry, created_at, updated_at FROM habit_logs WHERE id = ?",
      [logId]
    );

    res.status(existing ? 200 : 201).json({
      message: existing ? 'Registro de hábito actualizado.' : 'Registro de hábito creado.',
      log: formatLogRow(saved),
    });
  } catch (err) {
    console.error('Error al registrar habit_log (MySQL):', err);
    res.status(500).json({ error: 'Error interno al guardar el registro de seguimiento.' });
  }
});

// 3. Eliminar un registro de seguimiento
router.delete('/:id', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const { id } = req.params;

    const existing = await dbQueryOne(
      `SELECT id FROM habit_logs WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    if (!existing) {
      res.status(404).json({ error: 'Registro no encontrado o no autorizado.' });
      return;
    }

    await dbExecute('DELETE FROM habit_logs WHERE id = ? AND user_id = ?', [id, userId]);

    res.json({ message: 'Registro de seguimiento eliminado exitosamente.' });
  } catch (err) {
    console.error('Error al eliminar habit_log (MySQL):', err);
    res.status(500).json({ error: 'Error interno al eliminar el registro.' });
  }
});

export default router;
