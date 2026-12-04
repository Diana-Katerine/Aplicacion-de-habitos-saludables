import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';

const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = Number(process.env.DB_PORT) || 3306;
const DB_NAME = process.env.DB_NAME || 'aplicacion_habitos_saludables';
const DB_USER = process.env.DB_USER || 'habitos_user';
const DB_PASS = process.env.DB_PASS ?? 'Habitos_Sec2026!Pass';

export const pool: Pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASS,
  database: DB_NAME,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'Z',
});

export async function dbQuery<T extends RowDataPacket = RowDataPacket>(
  sql: string,
  params: any[] = []
): Promise<T[]> {
  const [rows] = await pool.execute<T[]>(sql, params);
  return rows;
}

export async function dbQueryOne<T extends RowDataPacket = RowDataPacket>(
  sql: string,
  params: any[] = []
): Promise<T | undefined> {
  const rows = await dbQuery<T>(sql, params);
  return rows[0];
}

export async function dbExecute(
  sql: string,
  params: any[] = []
): Promise<ResultSetHeader> {
  const [result] = await pool.execute<ResultSetHeader>(sql, params);
  return result;
}

export async function initDatabase(): Promise<void> {
  // Verificar conexión a MySQL
  await pool.query('SELECT 1');

  // Asegurar tablas principales en MySQL (utf8mb4, InnoDB)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(36) NOT NULL,
      email VARCHAR(255) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      full_name VARCHAR(150) NOT NULL,
      timezone VARCHAR(64) DEFAULT 'UTC',
      theme_preference ENUM('DARK', 'LIGHT') DEFAULT 'LIGHT',
      role ENUM('USER', 'ADMIN') DEFAULT 'USER',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_users_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT AUTO_INCREMENT NOT NULL,
      user_id VARCHAR(36) DEFAULT NULL,
      name VARCHAR(100) NOT NULL,
      icon_name VARCHAR(50) NOT NULL,
      color_hex VARCHAR(10) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_categories_user (user_id),
      CONSTRAINT fk_categories_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS habits (
      id VARCHAR(36) NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      category_id INT NOT NULL,
      title VARCHAR(200) NOT NULL,
      target_value DECIMAL(10,2) NOT NULL DEFAULT 1.00,
      unit_label VARCHAR(50) NOT NULL DEFAULT 'veces',
      scheduled_days JSON NOT NULL,
      current_streak INT NOT NULL DEFAULT 0,
      best_streak INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      reminder_time VARCHAR(5) DEFAULT NULL,
      notes TEXT DEFAULT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      deleted_at DATETIME DEFAULT NULL,
      PRIMARY KEY (id),
      KEY idx_habits_user_active (user_id, is_active),
      KEY idx_habits_category (category_id),
      KEY idx_habits_deleted (deleted_at),
      CONSTRAINT fk_habits_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT fk_habits_category FOREIGN KEY (category_id)
        REFERENCES categories (id) ON DELETE RESTRICT ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS habit_logs (
      id VARCHAR(36) NOT NULL,
      habit_id VARCHAR(36) NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      log_date DATE NOT NULL,
      completed_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
      is_completed TINYINT(1) NOT NULL DEFAULT 0,
      energy_level TINYINT DEFAULT NULL,
      mood_tag ENUM('focused', 'motivated', 'calm', 'tired', 'stressed') DEFAULT NULL,
      journal_entry TEXT DEFAULT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_habit_logs_habit_date (habit_id, log_date),
      KEY idx_habit_logs_user_date (user_id, log_date),
      KEY idx_habit_logs_habit_date (habit_id, log_date),
      CONSTRAINT fk_habit_logs_habit FOREIGN KEY (habit_id)
        REFERENCES habits (id) ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT fk_habit_logs_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Asegurar las 7 categorías base compatibles con las plantillas del frontend
  await pool.query(`
    INSERT IGNORE INTO categories (id, user_id, name, icon_name, color_hex) VALUES
    (1, NULL, 'Salud y Fitness', 'Activity', '#10B981'),
    (2, NULL, 'Nutrición', 'Apple', '#F59E0B'),
    (3, NULL, 'Bienestar Mental', 'Brain', '#8B5CF6'),
    (4, NULL, 'Productividad y Estudio', 'Zap', '#3B82F6'),
    (5, NULL, 'Sueño y Descanso', 'Moon', '#6366F1'),
    (6, NULL, 'Aprendizaje', 'BookOpen', '#EC4899'),
    (7, NULL, 'Hidratación', 'Droplets', '#0EA5E9');
  `);

  console.log(`✅ Conectado a MySQL (${DB_NAME} en ${DB_HOST}:${DB_PORT})`);
}
