import puppeteer from 'puppeteer-core';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = path.resolve(__dirname, '../docs/screenshots_sprint3');
const BASE_URL = 'http://localhost:3000';

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runCapture() {
  console.log('🌐 Iniciando navegador Chrome headless...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,900'],
    defaultViewport: { width: 1440, height: 900 },
  });

  const page = await browser.newPage();

  async function takeShot(filename, label) {
    const outPath = path.join(OUTPUT_DIR, filename);
    await sleep(1500);
    await page.screenshot({ path: outPath, fullPage: false });
    console.log(`✅ Capturada: ${filename} - ${label}`);
  }

  try {
    // 1. Landing Page
    console.log('Navegando a Landing Page...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle2' });
    await takeShot('01_landing_page.png', 'Página de Inicio / Landing');

    // 2. Abrir Modal de Autenticación
    console.log('Abriendo modal de autenticación...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const loginBtn = btns.find((b) => b.textContent?.includes('Entrar') || b.textContent?.includes('Iniciar sesión') || b.textContent?.includes('Comenzar gratis'));
      if (loginBtn) loginBtn.click();
    });
    await sleep(800);
    await takeShot('02_auth_modal.png', 'Modal de Autenticación y Registro');

    // 3. Activar usuario demo en localStorage para ver el panel completo
    console.log('Iniciando sesión con cuenta de prueba...');
    await page.evaluate(() => {
      const demoUser = {
        id: 'usr-demo-alex-vance',
        email: 'alex.vance@impulsodiario.com',
        fullName: 'Diana Katerine Pérez',
        timezone: 'America/Bogota',
        themePreference: 'LIGHT',
        role: 'USER',
        createdAt: '2026-01-01T00:00:00.000Z',
        reminderEnabled: true,
        reminderMorningTime: '08:00',
        reminderEveningTime: '21:00',
      };
      localStorage.setItem('lm_habit_user', JSON.stringify(demoUser));
      localStorage.setItem('impulso_diario_theme', 'LIGHT');
      document.documentElement.classList.remove('dark');
    });
    await page.goto(BASE_URL, { waitUntil: 'networkidle2' });
    await sleep(1500);
    await takeShot('03_today_dashboard.png', 'Dashboard Diario / Vista de Hoy');

    // 4. Modal de Creación de Hábito
    console.log('Abriendo modal de nuevo hábito...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const addBtn = btns.find((b) => b.textContent?.includes('Nuevo hábito') || b.textContent?.includes('Crear hábito'));
      if (addBtn) addBtn.click();
    });
    await sleep(800);
    await takeShot('04_habit_modal.png', 'Modal de Creación y Edición de Hábitos');

    // Cerrar modal
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Cerrar"]');
      if (closeBtn) closeBtn.click();
    });
    await sleep(500);

    // 5. Catálogo de Hábitos (HabitsView)
    console.log('Navegando a Catálogo de Hábitos...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('button, a'));
      const tab = tabs.find((t) => t.textContent?.trim().toLowerCase() === 'hábitos');
      if (tab) tab.click();
    });
    await sleep(1200);
    await takeShot('05_habits_catalog.png', 'Catálogo de Hábitos y Categorías');

    // 6. Estadísticas y Métricas (StatsView)
    console.log('Navegando a Estadísticas...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('button, a'));
      const tab = tabs.find((t) => t.textContent?.trim().toLowerCase() === 'estadísticas');
      if (tab) tab.click();
    });
    await sleep(1500);
    await takeShot('06_stats_analytics.png', 'Estadísticas, Gráficos y Mapa de Calor');

    // 7. Retos y Desafíos (ChallengesView)
    console.log('Navegando a Retos...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('button, a'));
      const tab = tabs.find((t) => t.textContent?.trim().toLowerCase() === 'retos');
      if (tab) tab.click();
    });
    await sleep(1200);
    await takeShot('07_challenges_view.png', 'Módulo de Retos y Metas');

    // 8. Plantillas (TemplatesView)
    console.log('Navegando a Plantillas...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('button, a'));
      const tab = tabs.find((t) => t.textContent?.trim().toLowerCase() === 'plantillas');
      if (tab) tab.click();
    });
    await sleep(1200);
    await takeShot('08_templates_view.png', 'Biblioteca de Plantillas e IA');

    // 9. Perfil y Configuración (ProfileView)
    console.log('Navegando a Perfil...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('button, a'));
      const tab = tabs.find((t) => t.textContent?.trim().toLowerCase() === 'perfil');
      if (tab) tab.click();
    });
    await sleep(1200);
    await takeShot('09_profile_settings.png', 'Perfil, Widgets de Salud y Temas');

    // 10. Modo Oscuro (Bioluminiscente)
    console.log('Activando Modo Oscuro...');
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('impulso_diario_theme', 'DARK');
      const tabs = Array.from(document.querySelectorAll('button, a'));
      const tab = tabs.find((t) => t.textContent?.trim().toLowerCase() === 'hoy');
      if (tab) tab.click();
    });
    await sleep(1200);
    await takeShot('10_dark_mode.png', 'Diseño Adaptativo en Modo Oscuro');

  } catch (err) {
    console.error('Error durante captura:', err);
  } finally {
    await browser.close();
  }

  console.log('\n🎉 ¡Proceso de captura completado!');
}

runCapture().catch((err) => {
  console.error(err);
  process.exit(1);
});
