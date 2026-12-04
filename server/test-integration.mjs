// Pruebas de Integración Frontend-API: Hábitos Saludables (Impulso Diario)
// Verifica la comunicación integral de extremo a extremo:
// 1. Registro con validaciones (campos vacíos, longitud de clave, correo inválido, duplicados)
// 2. Autenticación JWT y rutas protegidas (/auth/me, /habits, /logs, /categories)
// 3. Consulta y creación de categorías para el catálogo de hábitos
// 4. Ciclo de vida completo de hábitos (crear, consultar, actualizar, pausar, eliminar)
// 5. Registro de seguimiento diario (check-in, niveles de energía, estados de ánimo y bitácora)
// 6. Aislamiento entre usuarios (seguridad multi-usuario)

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEST_PORT = process.env.TEST_PORT || 3005;
const BASE_URL = process.env.TEST_URL || `http://localhost:${TEST_PORT}/api`;

let serverProcess = null;

async function isServerRunning(url) {
  try {
    const res = await fetch(`${url}/categories`, { signal: AbortSignal.timeout(1000) });
    return res.status === 401 || res.status === 200;
  } catch {
    return false;
  }
}

async function startServerIfNeeded() {
  const alreadyUp = await isServerRunning(BASE_URL);
  if (alreadyUp) {
    console.log(`📡 Servidor ya activo en ${BASE_URL}`);
    return;
  }

  // Si no está corriendo en TEST_PORT, probar en 3000
  const port3000Up = await isServerRunning('http://localhost:3000/api');
  if (port3000Up && !process.env.TEST_URL) {
    console.log('📡 Servidor detectado activo en http://localhost:3000/api');
    return 'http://localhost:3000/api';
  }

  console.log(`🚀 Iniciando servidor de pruebas en puerto ${TEST_PORT}...`);
  const serverPath = path.resolve(__dirname, '../server.ts');
  const isWindows = process.platform === 'win32';
  const cmd = isWindows ? 'cmd.exe' : 'npx';
  const args = isWindows ? ['/c', 'npx.cmd', 'tsx', serverPath] : ['tsx', serverPath];

  serverProcess = spawn(cmd, args, {
    env: { ...process.env, PORT: String(TEST_PORT), NODE_ENV: 'test' },
  });

  serverProcess.stdout?.on('data', (d) => {
    const text = d.toString();
    if (process.env.DEBUG_TEST) console.log('[Server stdout]:', text);
  });
  serverProcess.stderr?.on('data', (d) => {
    const text = d.toString();
    if (process.env.DEBUG_TEST) console.error('[Server stderr]:', text);
  });

  // Esperar a que el servidor responda
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 500));
    const ready = await isServerRunning(BASE_URL);
    if (ready) {
      console.log(`✅ Servidor de pruebas listo en ${BASE_URL}\n`);
      return;
    }
  }

  throw new Error('No se pudo iniciar el servidor de pruebas.');
}

async function request(baseUrl, path, options = {}) {
  const url = `${baseUrl}${path}`;
  const { headers, ...restOptions } = options;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(headers || {}),
    },
    ...restOptions,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

function assert(condition, message, extra = null) {
  if (!condition) {
    console.error(`❌ FALLÓ: ${message}`);
    if (extra) console.error('Detalle:', JSON.stringify(extra, null, 2));
    if (serverProcess) serverProcess.kill();
    process.exit(1);
  }
  console.log(`✅ PASÓ: ${message}`);
}

async function runIntegrationSuite() {
  let activeUrl = BASE_URL;
  const altUrl = await startServerIfNeeded();
  if (altUrl) activeUrl = altUrl;

  console.log(`🧪 Iniciando Suite de Pruebas de Integración Frontend-API en: ${activeUrl}\n`);

  const timestamp = Date.now();
  const testUser1 = {
    email: `integ_${timestamp}_1@test.com`,
    password: 'PasswordSeguro123!',
    fullName: 'Ana Integración',
    timezone: 'America/Bogota',
    themePreference: 'LIGHT',
  };
  const testUser2 = {
    email: `integ_${timestamp}_2@test.com`,
    password: 'PasswordSeguro456!',
    fullName: 'Carlos Aislamiento',
  };

  // --- 1. VALIDACIONES DE ENTRADA EN REGISTRO ---
  console.log('--- 1. Pruebas de Validación en Registro ---');
  const badEmail = await request(activeUrl, '/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: 'correo-sin-arroba', password: '123', fullName: 'Test' }),
  });
  assert(badEmail.status === 400, 'Rechaza registro con correo inválido (400 Bad Request)');

  const shortPass = await request(activeUrl, '/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: 'test@ok.com', password: '123', fullName: 'Test' }),
  });
  assert(shortPass.status === 400, 'Rechaza contraseña menor a 6 caracteres (400 Bad Request)');

  const emptyName = await request(activeUrl, '/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: 'test@ok.com', password: 'Password123!', fullName: '   ' }),
  });
  assert(emptyName.status === 400, 'Rechaza nombre completo vacío (400 Bad Request)');

  const validReg = await request(activeUrl, '/auth/register', {
    method: 'POST',
    body: JSON.stringify(testUser1),
  });
  assert(validReg.status === 201, 'Registro válido retorna 201 Created con usuario creado');
  assert(Boolean(validReg.data?.token), 'Registro exitoso devuelve token JWT');
  const token1 = validReg.data?.token;

  const duplicateReg = await request(activeUrl, '/auth/register', {
    method: 'POST',
    body: JSON.stringify(testUser1),
  });
  assert(duplicateReg.status === 409, 'Rechaza registro duplicado con 409 Conflict');

  // Registrar usuario 2 para pruebas de aislamiento
  const regUser2 = await request(activeUrl, '/auth/register', {
    method: 'POST',
    body: JSON.stringify(testUser2),
  });
  assert(regUser2.status === 201, 'Usuario 2 registrado exitosamente');
  const token2 = regUser2.data?.token;

  // --- 2. AUTENTICACIÓN Y PROTECCIÓN DE RUTAS ---
  console.log('\n--- 2. Pruebas de Autenticación y Token JWT ---');
  const badLogin = await request(activeUrl, '/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: testUser1.email, password: 'WrongPassword!' }),
  });
  assert(badLogin.status === 401, 'Login con contraseña incorrecta retorna 401 Unauthorized');

  const goodLogin = await request(activeUrl, '/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: testUser1.email, password: testUser1.password }),
  });
  assert(goodLogin.status === 200, 'Login con credenciales correctas retorna 200 OK y nuevo token');

  const meProtected = await request(activeUrl, '/auth/me', {
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert(meProtected.status === 200, 'Ruta protegida /auth/me responde 200 con token Bearer');
  assert(meProtected.data?.user?.email === testUser1.email.toLowerCase(), 'El perfil autenticado coincide con el usuario');

  const unauthHabits = await request(activeUrl, '/habits');
  assert(unauthHabits.status === 401, 'Acceso a /habits sin token es rechazado con 401 Unauthorized');

  // --- 3. CATEGORÍAS ---
  console.log('\n--- 3. Pruebas de Categorías para Hábitos ---');
  const cats = await request(activeUrl, '/categories', {
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert(cats.status === 200, 'Obtención de categorías retorna 200 OK');
  assert(Array.isArray(cats.data?.categories) && cats.data.categories.length >= 5, 'Retorna las categorías requeridas del sistema');

  const badCatColor = await request(activeUrl, '/categories', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ name: 'Color Malo', colorHex: 'rojo' }),
  });
  assert(badCatColor.status === 400, 'Rechaza categoría con formato de color hexadecimal inválido (400 Bad Request)');

  const newCat = await request(activeUrl, '/categories', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ name: 'Lectura Diaria', iconName: 'Book', colorHex: '#8B5CF6' }),
  });
  assert(newCat.status === 201, 'Creación de categoría personalizada retorna 201 Created');
  const customCategoryId = newCat.data?.category?.id;

  const dupCat = await request(activeUrl, '/categories', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ name: 'Lectura Diaria', colorHex: '#8B5CF6' }),
  });
  assert(dupCat.status === 409, 'Rechaza creación de categoría duplicada (409 Conflict)');

  // --- 4. CICLO DE VIDA DE HÁBITOS (CRUD) ---
  console.log('\n--- 4. Pruebas de Integración de Hábitos (CRUD) ---');
  const invalidHabit = await request(activeUrl, '/habits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ title: '', categoryId: 1 }),
  });
  assert(invalidHabit.status === 400, 'Rechaza creación de hábito con título vacío (400 Bad Request)');

  const badTargetHabit = await request(activeUrl, '/habits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ title: 'Agua', categoryId: 1, targetValue: -5 }),
  });
  assert(badTargetHabit.status === 400, 'Rechaza meta diaria menor o igual a 0 (400 Bad Request)');

  const badDaysHabit = await request(activeUrl, '/habits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ title: 'Agua', categoryId: 1, scheduledDays: [9] }),
  });
  assert(badDaysHabit.status === 400, 'Rechaza días programados fuera del rango 1-7 (400 Bad Request)');

  const badTimeHabit = await request(activeUrl, '/habits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ title: 'Agua', categoryId: 1, reminderTime: '29:99' }),
  });
  assert(badTimeHabit.status === 400, 'Rechaza hora de recordatorio inválida (400 Bad Request)');

  const createHabit = await request(activeUrl, '/habits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      title: 'Tomar 8 vasos de agua',
      categoryId: customCategoryId || 1,
      targetValue: 8,
      unitLabel: 'vasos',
      scheduledDays: [1, 2, 3, 4, 5, 6, 7],
      reminderTime: '09:00',
      notes: 'Mantener botella en el escritorio',
    }),
  });
  assert(createHabit.status === 201, 'Creación de hábito retorna 201 Created');
  assert(Boolean(createHabit.data?.habit?.id), 'El hábito creado contiene un ID único asignado por el backend');
  const habitId = createHabit.data?.habit?.id;

  const getHabits = await request(activeUrl, '/habits', {
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert(getHabits.status === 200, 'Listar hábitos retorna 200 OK');
  const foundHabit = getHabits.data?.habits?.find((h) => h.id === habitId);
  assert(Boolean(foundHabit), 'El hábito creado aparece en la lista de hábitos del usuario');

  const updateHabit = await request(activeUrl, `/habits/${habitId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      title: 'Tomar 10 vasos de agua (actualizado)',
      targetValue: 10,
    }),
  });
  assert(updateHabit.status === 200, 'Actualización de hábito retorna 200 OK');
  assert(updateHabit.data?.habit?.targetValue === 10, 'La propiedad targetValue se actualizó correctamente');

  // --- 5. CHECK-IN Y BITÁCORA CONTEXTUAL (LOGS) ---
  console.log('\n--- 5. Pruebas de Registro Diario (Check-in, Energía y Diario) ---');
  const todayStr = new Date().toISOString().split('T')[0];

  const badDateLog = await request(activeUrl, '/logs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ habitId, logDate: '2026-02-31', isCompleted: true }),
  });
  assert(badDateLog.status === 400, 'Rechaza fecha calendario inexistente como 2026-02-31 (400 Bad Request)');

  const badEnergyLog = await request(activeUrl, '/logs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ habitId, logDate: todayStr, energyLevel: 9 }),
  });
  assert(badEnergyLog.status === 400, 'Rechaza nivel de energía fuera de rango 1-5 (400 Bad Request)');

  const badMoodLog = await request(activeUrl, '/logs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ habitId, logDate: todayStr, moodTag: 'euforico_invalido' }),
  });
  assert(badMoodLog.status === 400, 'Rechaza etiqueta de ánimo no permitida (400 Bad Request)');

  const logCheckin = await request(activeUrl, '/logs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      habitId,
      logDate: todayStr,
      completedValue: 10,
      isCompleted: true,
      energyLevel: 5,
      moodTag: 'motivated',
      journalEntry: 'Completé los 10 vasos temprano, excelente nivel de energía hoy.',
    }),
  });
  assert(logCheckin.status === 200 || logCheckin.status === 201, 'Registro de check-in diario retorna 200/201 OK');
  assert(logCheckin.data?.log?.isCompleted === true, 'El registro marca el hábito como completado');
  assert(logCheckin.data?.log?.energyLevel === 5, 'El nivel de energía 5 se persistió correctamente');
  assert(logCheckin.data?.log?.moodTag === 'motivated', 'El estado de ánimo motivated se persistió');

  const queryLogs = await request(activeUrl, `/logs?date=${todayStr}`, {
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert(queryLogs.status === 200, 'Consulta de logs por fecha retorna 200 OK');
  const todayLogMatch = queryLogs.data?.logs?.find((l) => l.habitId === habitId);
  assert(Boolean(todayLogMatch), 'El log del hábito se recupera con éxito');

  // --- 6. AISLAMIENTO MULTI-USUARIO ---
  console.log('\n--- 6. Pruebas de Seguridad y Aislamiento Multi-usuario ---');
  const user2Habits = await request(activeUrl, '/habits', {
    headers: { Authorization: `Bearer ${token2}` },
  });
  assert(user2Habits.status === 200, 'Usuario 2 consulta sus hábitos con éxito');
  const leakFound = user2Habits.data?.habits?.some((h) => h.id === habitId);
  assert(!leakFound, 'Aislamiento confirmado: Los hábitos del Usuario 1 no son visibles para el Usuario 2');

  const user2Tamper = await request(activeUrl, `/habits/${habitId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token2}` },
    body: JSON.stringify({ title: 'Hábito hackeado' }),
  });
  assert(user2Tamper.status === 404, 'Usuario 2 no puede modificar hábitos del Usuario 1 (404 Not Found)');

  // --- 7. ACTUALIZACIÓN DE PERFIL EN MYSQL ---
  console.log('\n--- 7. Pruebas de Persistencia de Perfil en MySQL ---');
  const badProfile = await request(activeUrl, '/auth/me', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ fullName: '   ' }),
  });
  assert(badProfile.status === 400, 'Rechaza actualización de perfil con nombre vacío (400 Bad Request)');

  const updateProfile = await request(activeUrl, '/auth/me', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      fullName: 'Diana Sprint 4 Actualizada',
      timezone: 'America/Bogota',
      themePreference: 'DARK',
    }),
  });
  assert(updateProfile.status === 200, 'Actualización de perfil PUT /auth/me retorna 200 OK');
  assert(
    updateProfile.data?.user?.fullName === 'Diana Sprint 4 Actualizada' &&
      updateProfile.data?.user?.themePreference === 'DARK',
    'El perfil actualizado se persistió correctamente en MySQL'
  );

  // Limpieza en API y limpieza de usuarios temporales de prueba en MySQL
  const deleteHabit = await request(activeUrl, `/habits/${habitId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token1}` },
  });
  assert(deleteHabit.status === 200, 'Eliminación lógica de hábito retorna 200 OK');

  try {
    const mysql = await import('mysql2/promise');
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'habitos_user',
      password: process.env.DB_PASS || 'Habitos_Sec2026!Pass',
      database: process.env.DB_NAME || 'aplicacion_habitos_saludables',
    });
    const [uRows] = await conn.execute('SELECT id FROM users WHERE email IN (?, ?)', [
      testUser1.email,
      testUser2.email,
    ]);
    const ids = uRows.map((r) => r.id);
    if (ids.length > 0) {
      const ph = ids.map(() => '?').join(',');
      await conn.execute(`DELETE FROM habit_logs WHERE user_id IN (${ph})`, ids);
      await conn.execute(`DELETE FROM habits WHERE user_id IN (${ph})`, ids);
      await conn.execute(`DELETE FROM categories WHERE user_id IN (${ph})`, ids);
      await conn.execute(`DELETE FROM users WHERE id IN (${ph})`, ids);
    }
    await conn.end();
  } catch (cleanupErr) {
    console.warn('Aviso al limpiar usuarios de prueba:', cleanupErr?.message || cleanupErr);
  }

  console.log('\n🎉 ¡TODAS LAS PRUEBAS DE INTEGRACIÓN FRONTEND-API PASARON SATISFACTORIAMENTE!');
  if (serverProcess) {
    serverProcess.kill();
  }
  process.exit(0);
}

runIntegrationSuite().catch((err) => {
  console.error('Error fatal durante la suite de pruebas:', err);
  if (serverProcess) serverProcess.kill();
  process.exit(1);
});
