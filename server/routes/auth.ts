import { Router, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import { dbExecute, dbQueryOne } from '../db/index';
import { hashPassword, verifyPassword, generateToken } from '../auth/security';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Registro de nuevos usuarios en MySQL
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, fullName, timezone, themePreference } = req.body || {};

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Debes proporcionar un correo electrónico válido.' });
      return;
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }

    if (!fullName || typeof fullName !== 'string' || fullName.trim().length === 0) {
      res.status(400).json({ error: 'Debes proporcionar tu nombre completo.' });
      return;
    }

    if (fullName.trim().length > 150) {
      res.status(400).json({ error: 'El nombre completo no puede superar los 150 caracteres.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    const existing = await dbQueryOne('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing) {
      res.status(409).json({ error: 'El correo electrónico ya se encuentra registrado.' });
      return;
    }

    const userId = crypto.randomUUID();
    const passwordHash = hashPassword(password);
    const tz = typeof timezone === 'string' && timezone.trim() ? timezone.trim().slice(0, 64) : 'UTC';
    const theme = themePreference === 'LIGHT' ? 'LIGHT' : 'DARK';

    await dbExecute(
      `INSERT INTO users (id, email, password_hash, full_name, timezone, theme_preference, role)
       VALUES (?, ?, ?, ?, ?, ?, 'USER')`,
      [userId, cleanEmail, passwordHash, fullName.trim(), tz, theme]
    );

    const token = generateToken({ id: userId, email: cleanEmail, role: 'USER' });

    res.status(201).json({
      message: 'Usuario registrado exitosamente.',
      token,
      user: {
        id: userId,
        email: cleanEmail,
        fullName: fullName.trim(),
        timezone: tz,
        themePreference: theme,
        role: 'USER',
      },
    });
  } catch (err) {
    console.error('Error en register (MySQL):', err);
    res.status(500).json({ error: 'Error interno del servidor al procesar el registro.' });
  }
});

// Inicio de sesión contra MySQL
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      res.status(400).json({ error: 'Debes indicar correo y contraseña.' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({ error: 'El formato del correo electrónico no es válido.' });
      return;
    }
    const userRow = await dbQueryOne('SELECT * FROM users WHERE email = ?', [cleanEmail]);

    if (!userRow || !verifyPassword(String(password), userRow.password_hash)) {
      res.status(401).json({ error: 'Credenciales inválidas. Verifica tu correo y contraseña.' });
      return;
    }

    const token = generateToken({ id: userRow.id, email: userRow.email, role: userRow.role });

    res.json({
      message: 'Inicio de sesión exitoso.',
      token,
      user: {
        id: userRow.id,
        email: userRow.email,
        fullName: userRow.full_name,
        timezone: userRow.timezone,
        themePreference: userRow.theme_preference,
        role: userRow.role,
      },
    });
  } catch (err) {
    console.error('Error en login (MySQL):', err);
    res.status(500).json({ error: 'Error interno del servidor al iniciar sesión.' });
  }
});

// Perfil del usuario autenticado
router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const userRow = await dbQueryOne(
      'SELECT id, email, full_name, timezone, theme_preference, role, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (!userRow) {
      res.status(404).json({ error: 'Usuario no encontrado.' });
      return;
    }

    res.json({
      user: {
        id: userRow.id,
        email: userRow.email,
        fullName: userRow.full_name,
        timezone: userRow.timezone,
        themePreference: userRow.theme_preference,
        role: userRow.role,
        createdAt: userRow.created_at,
      },
    });
  } catch (err) {
    console.error('Error en get /me (MySQL):', err);
    res.status(500).json({ error: 'Error al obtener la información de perfil.' });
  }
});

// Actualizar perfil del usuario autenticado en MySQL
router.put('/me', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.sub;
    const { fullName, timezone, themePreference } = req.body || {};

    const current = await dbQueryOne(
      'SELECT id, email, full_name, timezone, theme_preference, role, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (!current) {
      res.status(404).json({ error: 'Usuario no encontrado.' });
      return;
    }

    const nextFullName =
      fullName !== undefined ? String(fullName).trim() : String(current.full_name);
    if (!nextFullName || nextFullName.length > 150) {
      res.status(400).json({ error: 'El nombre completo debe tener entre 1 y 150 caracteres.' });
      return;
    }

    const nextTimezone =
      timezone !== undefined ? String(timezone).trim() : String(current.timezone || 'UTC');
    if (!nextTimezone || nextTimezone.length > 64) {
      res.status(400).json({ error: 'La zona horaria no es válida.' });
      return;
    }

    let nextTheme = current.theme_preference || 'LIGHT';
    if (themePreference !== undefined) {
      if (themePreference !== 'DARK' && themePreference !== 'LIGHT') {
        res.status(400).json({ error: 'Preferencia de tema inválida (use DARK o LIGHT).' });
        return;
      }
      nextTheme = themePreference;
    }

    await dbExecute(
      'UPDATE users SET full_name = ?, timezone = ?, theme_preference = ? WHERE id = ?',
      [nextFullName, nextTimezone, nextTheme, userId]
    );

    res.json({
      message: 'Perfil actualizado en MySQL correctamente.',
      user: {
        id: current.id,
        email: current.email,
        fullName: nextFullName,
        timezone: nextTimezone,
        themePreference: nextTheme,
        role: current.role,
        createdAt: current.created_at,
      },
    });
  } catch (err) {
    console.error('Error en put /me (MySQL):', err);
    res.status(500).json({ error: 'Error interno al actualizar el perfil.' });
  }
});

// Restablecimiento de contraseña en base de datos MySQL (HU #7)
router.post('/reset-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, newPassword } = req.body || {};

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Debes indicar un correo electrónico válido.' });
      return;
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const userRow = await dbQueryOne('SELECT id FROM users WHERE email = ?', [cleanEmail]);

    if (userRow) {
      const passwordHash = hashPassword(newPassword);
      await dbExecute(
        'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
        [passwordHash, userRow.id]
      );
    }

    res.json({ message: 'Contraseña actualizada correctamente.' });
  } catch (err) {
    console.error('Error en reset-password (MySQL):', err);
    res.status(500).json({ error: 'Error interno al restablecer la contraseña.' });
  }
});

export default router;
