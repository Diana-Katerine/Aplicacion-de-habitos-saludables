import { Router, type Response } from 'express';
import crypto from 'node:crypto';
import { dbExecute, dbQuery, dbQueryOne } from '../db/index';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Formateador para mapear filas MySQL al formato de Habit esperado
function formatHabitRow(row: any) {
  let scheduledDays: number[] = [1, 2, 3, 4, 5, 6, 7];
  try {
    if (Array.isArray(row.scheduled_days)) {
      scheduledDays = row.scheduled_days.map(Number);
    } else if (typeof row.scheduled_days === 'string') {
      scheduledDays = JSON.parse(row.scheduled_days);
    }
  } catch {
    scheduledDays = [1, 2, 3, 4, 5, 6, 7];
  }

  return {
    id: row.id,
    userId: row.user_id,
    categoryId: Number(row.category_id),
    categoryName: row.category_name || null,
    categoryIcon: row.category_icon || null,
    categoryColor: row.category_color || null,
    title: row.title,
    targetValue: Number(row.target_value),
    unitLabel: row.unit_label,
    scheduledDays,
    currentStreak: Number(row.current_streak),
    bestStreak: Number(row.best_streak),
    isActive: Boolean(row.is_active),
    reminderTime: row.reminder_time || null,
    notes: row.notes || null,
    sortOrder: Number(row.sort_order || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// 1. Listar todos los hábitos del usuario autenticado
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const { activeOnly } = req.query;

    let sql = `
      SELECT h.*, c.name as category_name, c.icon_name as category_icon, c.color_hex as category_color
      FROM habits h
      LEFT JOIN categories c ON h.category_id = c.id
      WHERE h.user_id = ? AND h.deleted_at IS NULL
    `;

    if (activeOnly === 'true' || activeOnly === '1') {
      sql += ' AND h.is_active = 1';
    }

    sql += ' ORDER BY h.sort_order ASC, h.created_at DESC';

    const rows = await dbQuery(sql, [userId]);
    res.json({ habits: rows.map(formatHabitRow) });
  } catch (err) {
    console.error('Error al obtener hábitos (MySQL):', err);
    res.status(500).json({ error: 'Error interno al consultar los hábitos.' });
  }
});

// 2. Obtener un hábito específico por ID (respetando pertenencia)
router.get('/:id', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const { id } = req.params;

    const row = await dbQueryOne(
      `SELECT h.*, c.name as category_name, c.icon_name as category_icon, c.color_hex as category_color
       FROM habits h
       LEFT JOIN categories c ON h.category_id = c.id
       WHERE h.id = ? AND h.user_id = ? AND h.deleted_at IS NULL`,
      [id, userId]
    );

    if (!row) {
      res.status(404).json({ error: 'Hábito no encontrado o no autorizado.' });
      return;
    }

    res.json({ habit: formatHabitRow(row) });
  } catch (err) {
    console.error('Error al consultar hábito por id (MySQL):', err);
    res.status(500).json({ error: 'Error interno al consultar el hábito.' });
  }
});

const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseValidScheduledDays(raw: unknown): number[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const nums = raw.map((d) => Number(d));
  if (nums.some((d) => !Number.isInteger(d) || d < 1 || d > 7)) return null;
  return Array.from(new Set(nums)).sort((a, b) => a - b);
}

// 3. Crear un nuevo hábito
router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const {
      title,
      categoryId,
      targetValue = 1,
      unitLabel = 'veces',
      scheduledDays = [1, 2, 3, 4, 5, 6, 7],
      reminderTime,
      notes,
    } = req.body || {};

    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      res.status(400).json({ error: 'El título del hábito es obligatorio.' });
      return;
    }

    const cleanTitle = title.trim();
    if (cleanTitle.length > 200) {
      res.status(400).json({ error: 'El título del hábito no puede superar los 200 caracteres.' });
      return;
    }

    if (!categoryId || isNaN(Number(categoryId))) {
      res.status(400).json({ error: 'Debes asociar una categoría válida al hábito.' });
      return;
    }

    const numericTarget = Number(targetValue);
    if (!Number.isFinite(numericTarget) || numericTarget <= 0 || numericTarget > 100000) {
      res.status(400).json({ error: 'La meta diaria debe ser un número mayor a 0.' });
      return;
    }

    if (typeof unitLabel !== 'string' || unitLabel.trim().length === 0 || unitLabel.trim().length > 50) {
      res.status(400).json({ error: 'La unidad de medida es obligatoria (máximo 50 caracteres).' });
      return;
    }

    const validDays = parseValidScheduledDays(scheduledDays);
    if (!validDays) {
      res.status(400).json({ error: 'Debes indicar al menos un día válido entre 1 (Lunes) y 7 (Domingo).' });
      return;
    }

    let cleanReminder: string | null = null;
    if (reminderTime !== undefined && reminderTime !== null && String(reminderTime).trim() !== '') {
      const trimmedTime = String(reminderTime).trim();
      if (!TIME_HHMM_REGEX.test(trimmedTime)) {
        res.status(400).json({ error: 'La hora de recordatorio debe tener formato HH:MM (00:00 a 23:59).' });
        return;
      }
      cleanReminder = trimmedTime;
    }

    const categoryExists = await dbQueryOne(
      `SELECT id FROM categories WHERE id = ? AND (user_id IS NULL OR user_id = ?)`,
      [Number(categoryId), userId]
    );

    if (!categoryExists) {
      res.status(400).json({ error: 'La categoría indicada no existe o no tienes acceso a ella.' });
      return;
    }

    const habitId = crypto.randomUUID();
    const cleanTarget = numericTarget;
    const cleanUnit = unitLabel.trim();
    const cleanDays = JSON.stringify(validDays);
    const cleanNotes = typeof notes === 'string' ? notes.trim() : null;

    await dbExecute(
      `INSERT INTO habits (
        id, user_id, category_id, title, target_value, unit_label,
        scheduled_days, is_active, reminder_time, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        habitId,
        userId,
        Number(categoryId),
        cleanTitle,
        cleanTarget,
        cleanUnit,
        cleanDays,
        cleanReminder,
        cleanNotes,
      ]
    );

    const created = await dbQueryOne(
      `SELECT h.*, c.name as category_name, c.icon_name as category_icon, c.color_hex as category_color
       FROM habits h
       LEFT JOIN categories c ON h.category_id = c.id
       WHERE h.id = ?`,
      [habitId]
    );

    res.status(201).json({
      message: 'Hábito creado correctamente.',
      habit: formatHabitRow(created),
    });
  } catch (err) {
    console.error('Error al crear hábito (MySQL):', err);
    res.status(500).json({ error: 'Error interno del servidor al crear el hábito.' });
  }
});

// 4. Actualizar un hábito existente
router.put('/:id', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const { id } = req.params;

    const current = await dbQueryOne(
      `SELECT * FROM habits WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
      [id, userId]
    );

    if (!current) {
      res.status(404).json({ error: 'Hábito no encontrado o no tienes permiso para modificarlo.' });
      return;
    }

    const {
      title,
      categoryId,
      targetValue,
      unitLabel,
      scheduledDays,
      isActive,
      reminderTime,
      notes,
      sortOrder,
    } = req.body || {};

    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim().length === 0 || title.trim().length > 200) {
        res.status(400).json({ error: 'El título del hábito debe tener entre 1 y 200 caracteres.' });
        return;
      }
    }
    const updatedTitle = typeof title === 'string' ? title.trim() : current.title;

    let updatedCategory = current.category_id;
    if (categoryId !== undefined) {
      if (isNaN(Number(categoryId))) {
        res.status(400).json({ error: 'La categoría indicada no es válida.' });
        return;
      }
      const catCheck = await dbQueryOne(
        `SELECT id FROM categories WHERE id = ? AND (user_id IS NULL OR user_id = ?)`,
        [Number(categoryId), userId]
      );
      if (!catCheck) {
        res.status(400).json({ error: 'Categoría inválida o no accesible.' });
        return;
      }
      updatedCategory = Number(categoryId);
    }

    if (targetValue !== undefined) {
      const nTarget = Number(targetValue);
      if (!Number.isFinite(nTarget) || nTarget <= 0 || nTarget > 100000) {
        res.status(400).json({ error: 'La meta diaria debe ser un número mayor a 0.' });
        return;
      }
    }
    const updatedTarget = targetValue !== undefined ? Number(targetValue) : current.target_value;

    if (unitLabel !== undefined) {
      if (typeof unitLabel !== 'string' || unitLabel.trim().length === 0 || unitLabel.trim().length > 50) {
        res.status(400).json({ error: 'La unidad de medida debe tener entre 1 y 50 caracteres.' });
        return;
      }
    }
    const updatedUnit = typeof unitLabel === 'string' ? unitLabel.trim() : current.unit_label;

    let updatedDays: string;
    if (scheduledDays !== undefined) {
      const parsedDays = parseValidScheduledDays(scheduledDays);
      if (!parsedDays) {
        res.status(400).json({ error: 'Los días programados deben ser un arreglo no vacío del 1 al 7.' });
        return;
      }
      updatedDays = JSON.stringify(parsedDays);
    } else if (typeof current.scheduled_days === 'string') {
      updatedDays = current.scheduled_days;
    } else {
      updatedDays = JSON.stringify(current.scheduled_days || [1, 2, 3, 4, 5, 6, 7]);
    }

    const updatedActive = isActive !== undefined ? (isActive ? 1 : 0) : current.is_active;
    let updatedReminder = current.reminder_time;
    if (reminderTime !== undefined) {
      if (reminderTime === null || String(reminderTime).trim() === '') {
        updatedReminder = null;
      } else {
        const trimmedTime = String(reminderTime).trim();
        if (!TIME_HHMM_REGEX.test(trimmedTime)) {
          res.status(400).json({ error: 'La hora de recordatorio debe tener formato HH:MM (00:00 a 23:59).' });
          return;
        }
        updatedReminder = trimmedTime;
      }
    }
    const updatedNotes =
      notes !== undefined ? (notes ? String(notes).trim() : null) : current.notes;
    const updatedSort =
      sortOrder !== undefined && !isNaN(Number(sortOrder)) ? Number(sortOrder) : current.sort_order;

    await dbExecute(
      `UPDATE habits
       SET title = ?, category_id = ?, target_value = ?, unit_label = ?, scheduled_days = ?,
           is_active = ?, reminder_time = ?, notes = ?, sort_order = ?, updated_at = NOW()
       WHERE id = ? AND user_id = ?`,
      [
        updatedTitle,
        updatedCategory,
        updatedTarget,
        updatedUnit,
        updatedDays,
        updatedActive,
        updatedReminder,
        updatedNotes,
        updatedSort,
        id,
        userId,
      ]
    );

    const updated = await dbQueryOne(
      `SELECT h.*, c.name as category_name, c.icon_name as category_icon, c.color_hex as category_color
       FROM habits h
       LEFT JOIN categories c ON h.category_id = c.id
       WHERE h.id = ?`,
      [id]
    );

    res.json({
      message: 'Hábito actualizado exitosamente.',
      habit: formatHabitRow(updated),
    });
  } catch (err) {
    console.error('Error al actualizar hábito (MySQL):', err);
    res.status(500).json({ error: 'Error interno al actualizar el hábito.' });
  }
});

// 5. Eliminar un hábito (eliminación lógica / soft delete)
router.delete('/:id', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const { id } = req.params;

    const habit = await dbQueryOne(
      `SELECT id FROM habits WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
      [id, userId]
    );

    if (!habit) {
      res.status(404).json({ error: 'Hábito no encontrado o ya eliminado.' });
      return;
    }

    await dbExecute(
      `UPDATE habits
       SET deleted_at = NOW(), is_active = 0, updated_at = NOW()
       WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    res.json({ message: 'Hábito eliminado correctamente.' });
  } catch (err) {
    console.error('Error al eliminar hábito (MySQL):', err);
    res.status(500).json({ error: 'Error interno al eliminar el hábito.' });
  }
});

export default router;
