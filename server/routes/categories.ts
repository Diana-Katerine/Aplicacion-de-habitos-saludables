import { Router, type Response } from 'express';
import { dbExecute, dbQuery } from '../db/index';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Obtener todas las categorías (globales del sistema y personalizadas del usuario)
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const rows = await dbQuery(
      `SELECT id, user_id as userId, name, icon_name as iconName, color_hex as colorHex, created_at as createdAt
       FROM categories
       WHERE user_id IS NULL OR user_id = ?
       ORDER BY id ASC`,
      [userId]
    );
    res.json({ categories: rows });
  } catch (err) {
    console.error('Error al listar categorías (MySQL):', err);
    res.status(500).json({ error: 'Error interno al consultar las categorías.' });
  }
});

// Crear una nueva categoría personalizada para el usuario autenticado
router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const { name, iconName, colorHex } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      res.status(400).json({ error: 'El nombre de la categoría es requerido.' });
      return;
    }

    const cleanName = name.trim();
    if (cleanName.length > 100) {
      res.status(400).json({ error: 'El nombre de la categoría no puede superar los 100 caracteres.' });
      return;
    }

    if (colorHex !== undefined && colorHex !== null && String(colorHex).trim() !== '') {
      if (!/^#[0-9A-Fa-f]{6}$/.test(String(colorHex).trim())) {
        res.status(400).json({ error: 'El color debe tener formato hexadecimal válido (#RRGGBB).' });
        return;
      }
    }

    const existingCat = await dbQuery(
      `SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND (user_id IS NULL OR user_id = ?)`,
      [cleanName, userId]
    );
    if (existingCat.length > 0) {
      res.status(409).json({ error: 'Ya existe una categoría con ese nombre.' });
      return;
    }

    const icon = typeof iconName === 'string' && iconName.trim() ? iconName.trim().slice(0, 50) : 'Tag';
    const color = typeof colorHex === 'string' && colorHex.trim() ? colorHex.trim().toUpperCase() : '#6B7280';

    const info = await dbExecute(
      `INSERT INTO categories (user_id, name, icon_name, color_hex)
       VALUES (?, ?, ?, ?)`,
      [userId, cleanName, icon, color]
    );

    res.status(201).json({
      message: 'Categoría creada exitosamente.',
      category: {
        id: Number(info.insertId),
        userId,
        name: cleanName,
        iconName: icon,
        colorHex: color,
      },
    });
  } catch (err) {
    console.error('Error al crear categoría (MySQL):', err);
    res.status(500).json({ error: 'Error interno al crear la categoría.' });
  }
});

export default router;
