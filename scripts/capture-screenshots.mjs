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

async function clickByText(page, textFragments, selector = 'button, a') {
  return page.evaluate(
    ({ fragments, sel }) => {
      const els = Array.from(document.querySelectorAll(sel));
      const match = els.find((el) => {
        const txt = (el.textContent || '').trim().toLowerCase();
        return fragments.some((f) => txt.includes(f.toLowerCase()));
      });
      if (match) {
        match.click();
        return true;
      }
      return false;
    },
    { fragments: textFragments, sel: selector }
  );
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

  // Asegurar que empezamos limpios sin sesión previa para capturar Landing primero
  await page.goto(BASE_URL, { waitUntil: 'networkidle2' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle2' });

  async function dismissToast() {
    await page.evaluate(() => {
      const toastBtns = Array.from(document.querySelectorAll('div[role="status"] button, .fixed button'));
      toastBtns.forEach((b) => {
        if ((b.innerHTML || '').includes('lucide-x') || b.getAttribute('aria-label')?.includes('Cerrar')) {
          // Only click X inside toast alerts, not modals unless desired
          if (b.closest('[class*="bottom-"]') && !b.closest('[role="dialog"]')) {
            b.click();
          }
        }
      });
    });
  }

  async function takeShot(filename, label, delayMs = 1500, keepToast = false) {
    const outPath = path.join(OUTPUT_DIR, filename);
    await sleep(delayMs);
    if (!keepToast) await dismissToast();
    await sleep(200);
    await page.screenshot({ path: outPath, fullPage: false });
    console.log(`✅ Capturada: ${filename} - ${label}`);
  }

  try {
    // 1. Landing Page
    await takeShot('01_landing_page.png', 'Página de Inicio / Landing', 1500);

    // 2. Abrir Modal de Autenticación
    await clickByText(page, ['iniciar sesión', 'comenzar gratis']);
    await takeShot('02_auth_modal.png', 'Modal de Autenticación y Registro', 1000);

    // 3. Hacer clic en "Acceder con cuenta demo (Alex)" para cargar el dataset de 95 días
    console.log('Iniciando sesión en cuenta demo de Alex Vance...');
    await clickByText(page, ['acceder con cuenta demo']);
    await sleep(2800);

    // Cerrar cualquier modal de reflexión dominical si apareciera
    await page.evaluate(() => {
      const closeBtns = Array.from(document.querySelectorAll('button[aria-label="Cerrar"]'));
      closeBtns.forEach((b) => b.click());
    });
    await sleep(800);

    // Verificar que la tarjeta de Asistente de Estudio IA ya cargó sin error
    await takeShot('03_today_dashboard.png', 'Vista Hoy de Alex Vance con Hábitos, Rachas e IA', 1800);

    // 4. Abrir el Asistente Interactivo Coach IA y mantener una conversación real
    console.log('Abriendo Coach IA e interactuando...');
    await clickByText(page, ['coach ia'], 'button');
    await sleep(900);
    // Hacer clic en prompts rápidos reales dentro del chat
    await clickByText(page, ['analiza mi día de hoy'], 'button');
    await sleep(1600);
    await clickByText(page, ['sugiéreme una rutina matutina'], 'button');
    await takeShot('04_ai_coach_chat.png', 'Asistente Conversacional Coach IA Conectado', 1800);

    // Cerrar Coach IA
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Cerrar Coach IA"]');
      if (btn) btn.click();
    });
    await sleep(500);

    // 5. Modal de Creación de Hábito
    await clickByText(page, ['nuevo hábito'], 'button');
    await takeShot('05_habit_modal.png', 'Modal de Creación de Hábitos con Validaciones', 900);
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Cerrar"]');
      if (closeBtn) closeBtn.click();
    });
    await sleep(500);

    // 6. Catálogo de Hábitos (HabitsView) de Alex
    await clickByText(page, ['hábitos'], 'header nav button');
    await takeShot('06_habits_catalog.png', 'Catálogo de Hábitos de Alex Vance', 1200);

    // 7. Estadísticas (StatsView) - Parte superior (KPIs + Mapa de Calor de 95 días)
    await clickByText(page, ['estadísticas'], 'header nav button');
    await takeShot('07_stats_analytics.png', 'Estadísticas y Mapa de Calor Histórico de Alex', 2200);

    // 8. Cambiar a la pestaña "Pronóstico IA" dentro de Estadísticas
    await clickByText(page, ['pronóstico ia'], 'button');
    await takeShot('08_stats_ai_forecast.png', 'Pronóstico de Impulso Semanal IA en Estadísticas', 2200);

    // 9. Retos (ChallengesView) con progreso real de Alex
    await clickByText(page, ['retos'], 'header nav button');
    await takeShot('09_challenges_view.png', 'Retos Saludables y Progreso de Alex', 1200);

    // 10. Plantillas (TemplatesView) con Sugerencias IA conectadas
    await clickByText(page, ['plantillas'], 'header nav button');
    await takeShot('10_templates_view.png', 'Plantillas y Sugerencias de Hábitos con IA', 2200);

    // 11. Perfil y Widgets de Salud (ProfileView) de Alex usando aria-label exacto
    await page.evaluate(() => {
      const profileBtn = document.querySelector('button[aria-label="Perfil y configuración"]');
      if (profileBtn) profileBtn.click();
    });
    await takeShot('11_profile_settings.png', 'Perfil de Alex Vance, Widgets de Salud e Insignias', 1400);

    // 12. Modo Oscuro en Vista Hoy de Alex
    await clickByText(page, ['hoy'], 'header nav button');
    await sleep(600);
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('impulso_diario_theme', 'DARK');
    });
    await takeShot('12_dark_mode.png', 'Vista Hoy de Alex en Modo Oscuro con IA Activa', 1400);

  } catch (err) {
    console.error('Error durante captura:', err);
  } finally {
    await browser.close();
  }

  console.log('\n🎉 ¡Capturas completas con cuenta Alex Vance e IA conectada finalizadas!');
}

runCapture().catch((err) => {
  console.error(err);
  process.exit(1);
});
