import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCREENSHOTS_DIR = path.resolve(__dirname, '../docs/screenshots_sprint3');
const OUTPUT_HTML = path.resolve(__dirname, '../PRESENTACION_SENA_FICHA_3413988.html');

function imgDataUri(filename) {
  const fullPath = path.join(SCREENSHOTS_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    console.warn(`⚠️ Imagen no encontrada: ${filename}`);
    return '';
  }
  const b64 = fs.readFileSync(fullPath).toString('base64');
  return `data:image/png;base64,${b64}`;
}

const imgs = {
  landing: imgDataUri('01_landing_page.png'),
  auth: imgDataUri('02_auth_modal.png'),
  today: imgDataUri('03_today_dashboard.png'),
  aiChat: imgDataUri('04_ai_coach_chat.png'),
  habitModal: imgDataUri('05_habit_modal.png'),
  catalog: imgDataUri('06_habits_catalog.png'),
  stats: imgDataUri('07_stats_analytics.png'),
  statsAi: imgDataUri('08_stats_ai_forecast.png'),
  challenges: imgDataUri('09_challenges_view.png'),
  templates: imgDataUri('10_templates_view.png'),
  profile: imgDataUri('11_profile_settings.png'),
  dark: imgDataUri('12_dark_mode.png'),
};

const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sustentación SENA Ficha 3413988 — Impulso Diario</title>
  <style>
    :root {
      --sena-green: #39A900;
      --emerald: #059669;
      --teal: #0D9488;
      --cyan: #0284C7;
      --slate-950: #0B0F17;
      --slate-900: #0F172A;
      --slate-800: #1E293B;
      --slate-600: #475569;
      --slate-400: #94A3B8;
      --slate-200: #E2E8F0;
      --slate-50: #F8FAFC;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: #0B0F17;
      color: #0F172A;
      overflow: hidden;
      height: 100vh;
      width: 100vw;
      user-select: none;
    }

    .deck {
      position: relative;
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px 18px 68px 18px;
    }

    .slide {
      display: none;
      width: 100%;
      max-width: 1280px;
      height: 100%;
      max-height: 760px;
      background: #FFFFFF;
      border-radius: 22px;
      box-shadow: 0 25px 70px rgba(0, 0, 0, 0.45);
      padding: 36px 46px;
      overflow-y: auto;
      position: relative;
      animation: fadeSlide 0.28s ease-out;
    }

    .slide.active {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .slide.cover {
      background: radial-gradient(circle at top right, #ECFDF5 0%, #FFFFFF 55%, #F0FDFA 100%);
      border: 2px solid #A7F3D0;
      justify-content: center;
      text-align: center;
    }

    @keyframes fadeSlide {
      from { opacity: 0; transform: translateY(10px) scale(0.99); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .slide-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #E2E8F0;
      padding-bottom: 12px;
      margin-bottom: 18px;
      gap: 12px;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      background: #ECFDF5;
      color: var(--emerald);
      border: 1px solid #A7F3D0;
    }

    .badge.sena {
      background: #F0FDF4;
      color: #166534;
      border-color: #86EFAC;
    }

    h1 {
      font-size: 38px;
      line-height: 1.15;
      color: #0F172A;
      font-weight: 800;
      letter-spacing: -0.02em;
    }

    h2 {
      font-size: 26px;
      line-height: 1.2;
      color: #0F172A;
      font-weight: 800;
      letter-spacing: -0.015em;
    }

    h3 {
      font-size: 16px;
      font-weight: 700;
      color: var(--emerald);
      margin-bottom: 8px;
    }

    p, li {
      font-size: 14.5px;
      line-height: 1.5;
      color: #334155;
    }

    .accent {
      background: linear-gradient(90deg, var(--emerald), var(--teal), var(--cyan));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 22px;
      align-items: stretch;
      flex: 1;
    }

    .grid-2-wide {
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
      gap: 22px;
      align-items: center;
      flex: 1;
    }

    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      flex: 1;
    }

    .card {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 16px 18px;
    }

    .card.highlight {
      background: #ECFDF5;
      border-color: #A7F3D0;
    }

    .card.why {
      background: #EFF6FF;
      border-color: #BFDBFE;
    }

    .card.why h3 { color: #1D4ED8; }

    .card ul {
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    table.compare {
      width: 100%;
      border-collapse: collapse;
      font-size: 13.5px;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #E2E8F0;
    }

    table.compare th {
      background: var(--emerald);
      color: #FFFFFF;
      text-align: left;
      padding: 10px 12px;
      font-weight: 700;
    }

    table.compare td {
      padding: 9px 12px;
      border-top: 1px solid #E2E8F0;
      vertical-align: top;
      color: #1E293B;
    }

    table.compare tr:nth-child(even) td {
      background: #F8FAFC;
    }

    .shot-frame {
      background: #0F172A;
      border-radius: 14px;
      padding: 8px;
      border: 1px solid #CBD5E1;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .shot-frame img {
      width: 100%;
      max-height: 360px;
      object-fit: contain;
      border-radius: 8px;
      cursor: zoom-in;
      background: #FFFFFF;
    }

    .shot-caption {
      font-size: 12px;
      color: #CBD5E1;
      margin-top: 6px;
      text-align: center;
    }

    .dual-shots {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .dual-shots img {
      max-height: 220px;
    }

    .cover-meta {
      margin: 26px auto 0 auto;
      display: inline-grid;
      grid-template-columns: repeat(2, minmax(220px, 1fr));
      gap: 12px 28px;
      background: #FFFFFF;
      border: 1px solid #D1FAE5;
      padding: 18px 28px;
      border-radius: 16px;
      text-align: left;
      box-shadow: 0 8px 24px rgba(5, 150, 105, 0.08);
    }

    .cover-meta div span {
      display: block;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748B;
      font-weight: 700;
    }

    .cover-meta div strong {
      font-size: 15px;
      color: #0F172A;
    }

    .slide-footer {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #64748B;
    }

    /* Controls Bar */
    .controls {
      position: fixed;
      bottom: 12px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 23, 42, 0.92);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.12);
      padding: 8px 14px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      gap: 10px;
      z-index: 50;
      color: #F8FAFC;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    }

    .controls button {
      background: #1E293B;
      color: #F8FAFC;
      border: 1px solid #334155;
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .controls button:hover:not(:disabled) {
      background: var(--emerald);
      border-color: var(--emerald);
    }

    .controls button:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .counter {
      font-size: 13px;
      font-weight: 700;
      min-width: 66px;
      text-align: center;
      color: #A7F3D0;
    }

    .progress-bar {
      position: fixed;
      top: 0;
      left: 0;
      height: 4px;
      background: linear-gradient(90deg, var(--sena-green), var(--emerald), var(--cyan));
      transition: width 0.25s ease;
      z-index: 60;
    }

    /* Grid Overview Modal */
    .overview {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(11, 15, 23, 0.95);
      z-index: 100;
      padding: 32px;
      overflow-y: auto;
    }

    .overview.open { display: block; }

    .overview-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      max-width: 1200px;
      margin: 0 auto 20px auto;
      color: #FFFFFF;
    }

    .overview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 16px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .ov-card {
      background: #1E293B;
      border: 1px solid #334155;
      border-radius: 14px;
      padding: 16px;
      color: #F8FAFC;
      cursor: pointer;
      transition: transform 0.15s, border-color 0.15s;
    }

    .ov-card:hover, .ov-card.current {
      border-color: #10B981;
      transform: translateY(-2px);
    }

    .ov-card .num {
      font-size: 11px;
      font-weight: 800;
      color: #34D399;
      text-transform: uppercase;
      margin-bottom: 6px;
    }

    .ov-card .title {
      font-size: 15px;
      font-weight: 700;
      line-height: 1.3;
    }

    /* Lightbox */
    .lightbox {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.88);
      z-index: 120;
      align-items: center;
      justify-content: center;
      padding: 24px;
      cursor: zoom-out;
    }

    .lightbox.open { display: flex; }
    .lightbox img {
      max-width: 94vw;
      max-height: 90vh;
      border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
    }

    @media (max-width: 900px) {
      .grid-2, .grid-2-wide, .grid-3, .dual-shots { grid-template-columns: 1fr; }
      .slide { padding: 22px; }
      h1 { font-size: 26px; }
      h2 { font-size: 20px; }
    }
  </style>
</head>
<body>
  <div class="progress-bar" id="progressBar"></div>

  <main class="deck" id="deck">

    <!-- SLIDE 1: PORTADA -->
    <section class="slide cover active" data-title="Portada Institucional SENA">
      <div style="margin-bottom: 18px;">
        <span class="badge sena">Servicio Nacional de Aprendizaje · SENA · Regional Huila</span>
      </div>
      <h1>Sistema Integrado de <span class="accent">Hábitos Saludables</span></h1>
      <p style="font-size: 20px; font-weight: 600; color: #0D9488; margin-top: 10px;">
        "Impulso Diario" — Sustentación General del Proyecto &amp; Decisiones Técnicas
      </p>
      <p style="max-width: 740px; margin: 16px auto 0 auto; color: #475569; font-size: 15px;">
        Aplicación web full-stack con base de datos relacional MySQL, API RESTful con JWT, analítica visual e Inteligencia Artificial híbrida para construir constancia diaria.
      </p>

      <div class="cover-meta">
        <div><span>Aprendiz / Autora</span><strong>Diana Katerine Pérez Gualy</strong></div>
        <div><span>Programa de Formación</span><strong>Tecnólogo en Análisis y Desarrollo de Software</strong></div>
        <div><span>Ficha</span><strong>3413988</strong></div>
        <div><span>Instructor</span><strong>Javier Humberto Pinto</strong></div>
        <div><span>Centro de Formación</span><strong>CIES · Neiva, Huila</strong></div>
        <div><span>Año</span><strong>Noviembre – Diciembre 2026</strong></div>
      </div>

      <p style="margin-top: 24px; font-size: 12.5px; color: #64748B;">
        Usa las flechas <strong>← →</strong> o los botones inferiores para navegar · Pulsa <strong>G</strong> para ver el índice · Clic en cualquier imagen para ampliarla
      </p>
    </section>

    <!-- SLIDE 2: PROBLEMA, PROPÓSITO Y POR QUÉ APP WEB -->
    <section class="slide" data-title="Problema, Propósito y Enfoque Web">
      <div class="slide-top">
        <h2>1. Problema, Propósito y <span class="accent">Elección de Plataforma</span></h2>
        <span class="badge">Contexto SRS</span>
      </div>

      <div class="grid-2-wide">
        <div style="display: flex; flex-direction: column; gap: 14px;">
          <div class="card">
            <h3>¿Qué problema resolvemos?</h3>
            <ul>
              <li>Las personas abandonan sus metas de salud (agua, ejercicio, lectura, sueño) por <strong>fragmentación</strong> (usar 3 o 4 apps distintas) y falta de motivación.</li>
              <li>Las herramientas comunes actúan como tablas pasivas que solo guardan datos pero <strong>no acompañan ni animan</strong> cuando baja la energía.</li>
            </ul>
          </div>

          <div class="card highlight">
            <h3>¿Qué se puso en la solución?</h3>
            <ul>
              <li>Un espacio único para hábitos, check-in rápido (&lt; 2 seg), rachas, bitácora emocional, estadísticas, retos y <strong>Coach con Inteligencia Artificial</strong>.</li>
            </ul>
          </div>

          <div class="card why">
            <h3>¿Por qué Aplicativo Web (SPA) y NO App Móvil Nativa?</h3>
            <ul>
              <li><strong>Cero fricción de instalación:</strong> Funciona instantáneamente en PC, tablet o celular desde el navegador.</li>
              <li><strong>Un solo código base:</strong> Evita mantener proyectos separados en Kotlin (Android) y Swift (iOS), optimizando el tiempo del tecnólogo ADSO.</li>
            </ul>
          </div>
        </div>

        <div class="shot-frame">
          <img src="${imgs.landing}" alt="Landing Page Impulso Diario" onclick="openLightbox(this.src)" />
          <div class="shot-caption">Pantalla de bienvenida (Landing) con prueba interactiva y acceso en 1 clic</div>
        </div>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 2 de 12</span>
      </div>
    </section>

    <!-- SLIDE 3: DECISIONES DE STACK FRONTEND -->
    <section class="slide" data-title="Stack Frontend: ¿Por qué React, TS, Vite y Tailwind?">
      <div class="slide-top">
        <h2>2. Decisiones del Frontend: <span class="accent">¿Qué se usó y por qué?</span></h2>
        <span class="badge">Capa de Presentación</span>
      </div>

      <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 16px;">
        <table class="compare">
          <thead>
            <tr>
              <th style="width: 22%;">Tecnología Elegida</th>
              <th style="width: 38%;">¿Para qué se puso?</th>
              <th style="width: 40%;">¿Por qué esta y NO otra alternativa?</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>React 19</strong></td>
              <td>Construir vistas modulares interactivas (Hoy, Hábitos, Estadísticas, Retos, Coach IA).</td>
              <td><strong>Vs. HTML/JS puro o Angular:</strong> En JS puro el DOM se vuelve inmanejable al actualizar rachas y filtros; Angular impone demasiada complejidad innecesaria. React permite componentes reactivos limpios.</td>
            </tr>
            <tr>
              <td><strong>TypeScript</strong></td>
              <td>Tipado estático estricto de modelos (<code>Habit</code>, <code>HabitLog</code>, <code>User</code>, <code>Category</code>).</td>
              <td><strong>Vs. JavaScript sin tipos:</strong> Detecta errores de propiedades nulas o formatos de fecha en tiempo de compilación (<code>tsc --noEmit</code>) antes de que lleguen al usuario final.</td>
            </tr>
            <tr>
              <td><strong>Vite 8 + Lazy Loading</strong></td>
              <td>Empaquetado rápido y carga diferida por módulos (<code>React.lazy</code> + <code>Suspense</code>).</td>
              <td><strong>Vs. Webpack / CRA:</strong> Create React App está obsoleto y Webpack es lento. Vite compila en segundos y divide el bundle para que la vista inicial cargue liviana.</td>
            </tr>
            <tr>
              <td><strong>Tailwind CSS 4</strong></td>
              <td>Sistema visual responsivo, paleta verde vitalidad y Modo Oscuro nativo.</td>
              <td><strong>Vs. Bootstrap / CSS manual:</strong> Bootstrap genera interfaces genéricas rígidas; Tailwind permite diseño a medida con contrastes WCAG 2.2 y cero CSS muerto.</td>
            </tr>
            <tr>
              <td><strong>Recharts + D3 + jsPDF</strong></td>
              <td>Mapa de calor de 365 días, barras de adherencia y exportación a PDF.</td>
              <td><strong>Vs. tablas HTML planas:</strong> Los datos visuales aceleran la comprensión de patrones semanales y permiten descargar reportes formales con 1 clic.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 3 de 12</span>
      </div>
    </section>

    <!-- SLIDE 4: ARQUITECTURA BACKEND Y SEGURIDAD -->
    <section class="slide" data-title="Backend RESTful y Seguridad">
      <div class="slide-top">
        <h2>3. Arquitectura Backend y Seguridad: <span class="accent">Node.js + Express + JWT</span></h2>
        <span class="badge">Capa Lógica y API</span>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>¿Por qué Node.js + Express y NO PHP puro o Java Spring?</h3>
          <ul>
            <li><strong>Mismo lenguaje Full-Stack:</strong> TypeScript en frontend y backend unifica validaciones, tipos e interfaces JSON sin fricciones.</li>
            <li><strong>API RESTful ligera y rápida:</strong> Express atiende rutas <code>/api/auth</code>, <code>/api/habits</code>, <code>/api/logs</code>, <code>/api/categories</code> y <code>/api/coach</code> con bajo consumo de memoria frente a Java/Spring Boot.</li>
            <li><strong>Documentación viva:</strong> Se integró OpenAPI/Swagger UI en <code>/api/docs</code> para auditar y probar cada endpoint.</li>
          </ul>
        </div>

        <div class="card why">
          <h3>¿Por qué JWT + <code>scrypt</code> y NO sesiones en memoria o MD5/texto plano?</h3>
          <ul>
            <li><strong>Cifrado fuerte de contraseñas:</strong> <code>crypto.scryptSync</code> con <em>salt</em> aleatorio de 16 bytes y comparación en tiempo constante (<code>timingSafeEqual</code>). MD5 o SHA-1 son vulnerables a tablas arcoíris.</li>
            <li><strong>Tokens JWT (HS256, 24h):</strong> Permiten autenticación <em>stateless</em> mediante cabecera <code>Authorization: Bearer</code> sin saturar la memoria del servidor.</li>
            <li><strong>Aislamiento multiusuario:</strong> Cada consulta SQL filtra estrictamente por <code>user_id = req.user.sub</code> (un usuario jamás ve ni edita hábitos de otro).</li>
          </ul>
        </div>
      </div>

      <div class="card highlight" style="margin-top: 14px;">
        <h3>Cumplimiento Normativo y Protección de Datos (Ley 1581 de 2012)</h3>
        <p>Las contraseñas nunca se almacenan ni se retornan en texto plano; las consultas SQL usan sentencias preparadas parametrizadas (<code>?</code>) inmunes a inyección SQL, y el acceso administrativo está protegido por middleware de roles (<code>ADMIN</code> vs <code>USER</code>).</p>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 4 de 12</span>
      </div>
    </section>

    <!-- SLIDE 5: BASE DE DATOS MYSQL -->
    <section class="slide" data-title="Base de Datos Relacional: ¿Por qué MySQL?">
      <div class="slide-top">
        <h2>4. Base de Datos: <span class="accent">¿Por qué MySQL y no NoSQL o SQLite?</span></h2>
        <span class="badge">Persistencia 3FN</span>
      </div>

      <div class="grid-2">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="card why">
            <h3>¿Por qué MySQL (InnoDB <code>utf8mb4</code>) y NO MongoDB (NoSQL)?</h3>
            <ul>
              <li>Los datos son <strong>estrictamente relacionales</strong>: un usuario tiene categorías, hábitos y registros diarios ligados por claves foráneas (<code>FK</code>).</li>
              <li>Necesitamos <strong>integridad referencial</strong> y unicidad (<code>UNIQUE(habit_id, log_date)</code>) para impedir check-ins duplicados en el mismo día.</li>
            </ul>
          </div>

          <div class="card highlight">
            <h3>¿Por qué migrar de SQLite a MySQL (XAMPP)?</h3>
            <ul>
              <li>SQLite es un archivo local útil para prototipos, pero <strong>MySQL</strong> ofrece concurrencia multiusuario real, motor transaccional InnoDB, soporte nativo de JSON y administración visual en phpMyAdmin / XAMPP.</li>
              <li>Conexión vía pool <code>mysql2/promise</code> con sentencias preparadas y soporte completo de tildes y emojis (<code>utf8mb4_unicode_ci</code>).</li>
            </ul>
          </div>
        </div>

        <div class="card">
          <h3>Modelo Relacional Implementado (4 Tablas - 3FN)</h3>
          <table class="compare" style="margin-top: 6px;">
            <thead>
              <tr><th>Tabla</th><th>Responsabilidad y Reglas Clave</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><code>users</code></td>
                <td>Credenciales con <code>scrypt</code>, email único, zona horaria, tema y rol.</td>
              </tr>
              <tr>
                <td><code>categories</code></td>
                <td>7 categorías globales del sistema + categorías personalizadas por <code>user_id</code>.</td>
              </tr>
              <tr>
                <td><code>habits</code></td>
                <td>Metas numéricas (<code>&gt; 0</code>), días programados (<code>JSON</code>), rachas y borrado lógico (<code>deleted_at</code>).</td>
              </tr>
              <tr>
                <td><code>habit_logs</code></td>
                <td>Registro diario único por fecha (<code>DATE</code>), energía (<code>1-5</code>), ánimo y bitácora.</td>
              </tr>
            </tbody>
          </table>
          <p style="margin-top: 10px; font-size: 13px; color: #047857; font-weight: 600;">
            ✔ Verificado en servidor MySQL local: 0 registros huérfanos y claves foráneas activas.
          </p>
        </div>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 5 de 12</span>
      </div>
    </section>

    <!-- SLIDE 6: AUTENTICACIÓN Y VALIDACIONES -->
    <section class="slide" data-title="Autenticación y Validaciones Duales">
      <div class="slide-top">
        <h2>5. Autenticación, Recuperación y <span class="accent">Validaciones Duales</span></h2>
        <span class="badge">Módulo de Acceso</span>
      </div>

      <div class="grid-2-wide">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="card">
            <h3>¿Qué se puso?</h3>
            <ul>
              <li>Modal unificado para <strong>Iniciar sesión</strong>, <strong>Registro con hábito inicial</strong>, <strong>Recuperación de contraseña</strong> contra MySQL y <strong>Cuenta Demo</strong> (Alex Vance).</li>
              <li>Indicador de carga (<code>isSubmitting</code>) y mensajes de error claros en español.</li>
            </ul>
          </div>

          <div class="card why">
            <h3>¿Por qué validar en Cliente Y en Servidor?</h3>
            <ul>
              <li><strong>Cliente (React):</strong> Evita peticiones innecesarias y guía al usuario al instante (formato de correo, contraseña &ge; 6, metas &gt; 0).</li>
              <li><strong>Servidor (Express):</strong> Impide que alguien envíe datos corruptos vía Postman/curl: rechaza correos duplicados (<code>409</code>), fechas imposibles como <code>2026-02-31</code> (<code>400</code>), energías fuera de <code>1..5</code> o colores hex inválidos.</li>
            </ul>
          </div>
        </div>

        <div class="shot-frame">
          <img src="${imgs.auth}" alt="Modal de Autenticación" onclick="openLightbox(this.src)" />
          <div class="shot-caption">AuthModal conectado a /api/auth con validaciones y acceso demo en 1 clic</div>
        </div>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 6 de 12</span>
      </div>
    </section>

    <!-- SLIDE 7: VISTA HOY Y CHECK-IN -->
    <section class="slide" data-title="Tablero Diario (Hoy) y Check-in Veloz">
      <div class="slide-top">
        <h2>6. Tablero Diario "Hoy": <span class="accent">Check-in en &lt; 2 Segundos</span></h2>
        <span class="badge">Flujo Principal</span>
      </div>

      <div class="grid-2-wide">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="card highlight">
            <h3>¿Qué se puso?</h3>
            <ul>
              <li><strong>Foco del Día y Meta Semanal</strong> para priorizar lo más importante.</li>
              <li><strong>Tarjetas de hábitos</strong> con barra de progreso, contador de racha activa, reordenamiento arrastrando y modo <em>Enfoque Ambiental</em>.</li>
              <li><strong>Diario contextual post-check-in:</strong> registra nivel de energía (1–5) y estado de ánimo al completar un hábito.</li>
            </ul>
          </div>

          <div class="card why">
            <h3>¿Por qué Actualización Optimista + Respaldo Local?</h3>
            <ul>
              <li>En un rastreador de hábitos, si el botón tarda 1 segundo en responder por red, el usuario pierde fluidez.</li>
              <li>La interfaz actualiza la racha al instante, ofrece botón <strong>Deshacer</strong> y sincroniza en paralelo con MySQL (<code>POST /api/logs</code>).</li>
            </ul>
          </div>
        </div>

        <div class="shot-frame">
          <img src="${imgs.today}" alt="Dashboard Hoy" onclick="openLightbox(this.src)" />
          <div class="shot-caption">Vista "Hoy" de Alex Vance: 75% de avance, racha de 30 días y Asistente IA activo</div>
        </div>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 7 de 12</span>
      </div>
    </section>

    <!-- SLIDE 8: CRUD DE HÁBITOS Y BORRADO LÓGICO -->
    <section class="slide" data-title="Gestión CRUD y Borrado Lógico">
      <div class="slide-top">
        <h2>7. Gestión de Hábitos (CRUD) y <span class="accent">Borrado Lógico</span></h2>
        <span class="badge">Módulo de Rutinas</span>
      </div>

      <div class="grid-2">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="card">
            <h3>¿Qué se puso?</h3>
            <ul>
              <li>Formulario modal con metas numéricas, unidad libre (vasos, minutos, páginas), selección de días (Lun–Dom), recordatorio y notas en Markdown.</li>
              <li>Catálogo general filtrable por categoría y estado (Activos / Pausados).</li>
            </ul>
          </div>

          <div class="card why">
            <h3>¿Por qué Borrado Lógico (<code>deleted_at</code>) y NO <code>DELETE</code> físico?</h3>
            <ul>
              <li>Si un usuario elimina un hábito después de 3 meses, un <code>DELETE</code> físico destruiría sus registros históricos en <code>habit_logs</code> y alteraría sus estadísticas pasadas.</li>
              <li>Con <code>deleted_at</code> y <code>is_active = 0</code>, el hábito desaparece de la lista diaria sin corromper el historial.</li>
            </ul>
          </div>
        </div>

        <div class="dual-shots">
          <div class="shot-frame">
            <img src="${imgs.habitModal}" alt="Modal de Hábito" onclick="openLightbox(this.src)" />
            <div class="shot-caption">Creación/edición con validaciones</div>
          </div>
          <div class="shot-frame">
            <img src="${imgs.catalog}" alt="Catálogo de Hábitos" onclick="openLightbox(this.src)" />
            <div class="shot-caption">Catálogo filtrado por categorías</div>
          </div>
        </div>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 8 de 12</span>
      </div>
    </section>

    <!-- SLIDE 9: INTELIGENCIA ARTIFICIAL HÍBRIDA -->
    <section class="slide" data-title="Inteligencia Artificial Híbrida y Coach IA">
      <div class="slide-top">
        <h2>8. Inteligencia Artificial: <span class="accent">Motor Híbrido + Coach Conversacional</span></h2>
        <span class="badge">Valor Agregado IA</span>
      </div>

      <div class="grid-2">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="card why">
            <h3>¿Por qué Motor Híbrido (Gemini + Local) y NO depender 100% de la nube?</h3>
            <ul>
              <li>Si la clave API externa expira, se agota la cuota o falla internet, una app 100% dependiente mostraría errores rojos y dejaría al usuario sin soporte.</li>
              <li>Nuestro motor (<code>server/services/aiEngine.ts</code>) usa <strong>Google Gemini (<code>gemini-2.5-flash</code>)</strong> cuando hay clave válida y conmuta automáticamente al <strong>Motor Contextual Local</strong> si no hay clave, garantizando <strong>100% de disponibilidad</strong> (SRS §2.4).</li>
            </ul>
          </div>

          <div class="card highlight">
            <h3>4 Funcionalidades IA Activas para el Usuario</h3>
            <ul>
              <li><strong>Coach IA Conversacional:</strong> Chat en vivo que analiza el día y sugiere hábitos agregables con 1 clic.</li>
              <li><strong>Ánimo Contextual:</strong> Mensajes adaptados a hora del día, racha y nivel de energía.</li>
              <li><strong>Curador de Plantillas:</strong> Sugiere 5 hábitos nuevos evitando duplicados.</li>
              <li><strong>Pronóstico de Impulso:</strong> Predice mejores horarios según historial.</li>
            </ul>
          </div>
        </div>

        <div class="dual-shots">
          <div class="shot-frame">
            <img src="${imgs.aiChat}" alt="Coach IA Chat" onclick="openLightbox(this.src)" />
            <div class="shot-caption">Coach IA analizando el día y sugiriendo rutina</div>
          </div>
          <div class="shot-frame">
            <img src="${imgs.templates}" alt="Sugerencias IA en Plantillas" onclick="openLightbox(this.src)" />
            <div class="shot-caption">Asistente IA recomendando hábitos nuevos</div>
          </div>
        </div>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 9 de 12</span>
      </div>
    </section>

    <!-- SLIDE 10: ESTADÍSTICAS Y PRONÓSTICO IA -->
    <section class="slide" data-title="Estadísticas, Mapa de Calor y Pronóstico IA">
      <div class="slide-top">
        <h2>9. Analítica Visual y <span class="accent">Pronóstico de Impulso Semanal</span></h2>
        <span class="badge">Módulo de Métricas</span>
      </div>

      <div class="grid-2">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="card">
            <h3>¿Qué se puso?</h3>
            <ul>
              <li>KPIs en tiempo real (adherencia 7d/30d, racha récord, categoría líder).</li>
              <li><strong>Mapa de Calor Histórico (365 días)</strong> y comparativa semana a semana.</li>
              <li><strong>Pestaña Pronóstico IA:</strong> identifica ventanas pico (ej. <code>07:30–09:30</code>) y días de riesgo para ajustar recordatorios.</li>
              <li><strong>Exportación PDF y JSON:</strong> respaldo completo portable para el usuario.</li>
            </ul>
          </div>

          <div class="card why">
            <h3>¿Por qué gráficas interactivas y NO solo porcentajes en texto?</h3>
            <ul>
              <li>Ver visualmente una racha o una caída los domingos genera conciencia inmediata de patrones de comportamiento (cronobiología) sin requerir análisis manual.</li>
            </ul>
          </div>
        </div>

        <div class="dual-shots">
          <div class="shot-frame">
            <img src="${imgs.stats}" alt="Estadísticas y Adherencia" onclick="openLightbox(this.src)" />
            <div class="shot-caption">Adherencia semanal, KPIs e historial</div>
          </div>
          <div class="shot-frame">
            <img src="${imgs.statsAi}" alt="Pronóstico IA" onclick="openLightbox(this.src)" />
            <div class="shot-caption">Pronóstico IA de zonas de impulso</div>
          </div>
        </div>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 10 de 12</span>
      </div>
    </section>

    <!-- SLIDE 11: GAMIFICACIÓN, SALUD Y ACCESIBILIDAD -->
    <section class="slide" data-title="Gamificación, Salud Integral y Accesibilidad">
      <div class="slide-top">
        <h2>10. Retos, Widgets de Salud, <span class="accent">Accesibilidad y Modo Oscuro</span></h2>
        <span class="badge">Experiencia UX</span>
      </div>

      <div class="grid-2">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="card">
            <h3>¿Qué se puso y por qué?</h3>
            <ul>
              <li><strong>Retos e Insignias:</strong> Refuerzo positivo medible (bronce a platino) para aumentar la retención a 21 y 30 días.</li>
              <li><strong>Widgets de Salud (Energía, Ánimo, Sueño):</strong> Correlacionan cómo dormir mejor impacta directamente el cumplimiento de hábitos.</li>
              <li><strong>Accesibilidad WCAG 2.2:</strong> Widget flotante para escalar texto (88%–125%), activar alto contraste y reducir animaciones.</li>
              <li><strong>Modo Oscuro Bioluminiscente:</strong> Reduce fatiga visual en registros nocturnos sin perder contraste legible.</li>
            </ul>
          </div>
        </div>

        <div class="grid-3" style="align-items: stretch;">
          <div class="shot-frame">
            <img src="${imgs.challenges}" alt="Retos" onclick="openLightbox(this.src)" style="max-height: 185px;" />
            <div class="shot-caption">Retos activos</div>
          </div>
          <div class="shot-frame">
            <img src="${imgs.profile}" alt="Perfil y Widgets Salud" onclick="openLightbox(this.src)" style="max-height: 185px;" />
            <div class="shot-caption">Salud y Categorías</div>
          </div>
          <div class="shot-frame">
            <img src="${imgs.dark}" alt="Modo Oscuro" onclick="openLightbox(this.src)" style="max-height: 185px;" />
            <div class="shot-caption">Modo Oscuro</div>
          </div>
        </div>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 11 de 12</span>
      </div>
    </section>

    <!-- SLIDE 12: PRUEBAS, DESPLIEGUE Y CONCLUSIONES -->
    <section class="slide" data-title="Pruebas, Calidad y Conclusiones">
      <div class="slide-top">
        <h2>11. Pruebas, Despliegue Local y <span class="accent">Conclusiones</span></h2>
        <span class="badge sena">Cierre Exitoso</span>
      </div>

      <div class="grid-2">
        <div class="card highlight">
          <h3>Evidencia de Calidad y Pruebas Automatizadas</h3>
          <ul>
            <li><strong>40/40 Pruebas de Integración y Validación aprobadas</strong> (<code>npm test</code> en <code>server/test-integration.mjs</code>) directamente contra <strong>MySQL</strong>:</li>
            <li>Rechazo estricto de correos inválidos, fechas inexistentes (<code>2026-02-31</code>), metas &le; 0, energías fuera de rango, colores inválidos y duplicados.</li>
            <li>Seguridad multiusuario verificada (Usuario B no accede ni edita hábitos del Usuario A).</li>
            <li><strong>Compilación limpia:</strong> 0 errores en TypeScript (<code>tsc --noEmit</code>) y build optimizado con Vite.</li>
          </ul>
        </div>

        <div class="card why">
          <h3>Operación Confiable y Trabajo Futuro</h3>
          <ul>
            <li><strong>Lanzador <code>INICIAR_APLICATIVO.bat</code>:</strong> Verifica/inicia MySQL de XAMPP (puerto <code>3306</code>), levanta el servidor en <code>http://localhost:3000</code> y abre el navegador con 1 doble clic.</li>
            <li><strong>Control de versiones GitHub:</strong> Ramas <code>main</code>, <code>qa</code> y <code>dev</code> sincronizadas con documentación SRS, OpenAPI e informe Sprint 3.</li>
            <li><strong>Próximos pasos sugeridos:</strong> Conversión a PWA instalable, Web Push en segundo plano y días de gracia (<em>Streak Freeze</em>).</li>
          </ul>
        </div>
      </div>

      <div class="card" style="margin-top: 14px; text-align: center; background: linear-gradient(90deg, #ECFDF5, #F0FDFA); border-color: #A7F3D0;">
        <p style="font-size: 16px; font-weight: 700; color: #065F46;">
          ¡Gracias por su atención! — Diana Katerine Pérez Gualy · Tecnólogo ADSO · Ficha 3413988 · SENA Regional Huila
        </p>
      </div>

      <div class="slide-footer">
        <span>Impulso Diario · Ficha 3413988</span>
        <span>Diapositiva 12 de 12</span>
      </div>
    </section>

  </main>

  <!-- Barra de Controles -->
  <nav class="controls" aria-label="Controles de presentación">
    <button type="button" id="prevBtn" onclick="changeSlide(-1)">← Anterior</button>
    <span class="counter" id="counter">1 / 12</span>
    <button type="button" id="nextBtn" onclick="changeSlide(1)">Siguiente →</button>
    <button type="button" onclick="toggleOverview()" title="Vista en cuadrícula (Tecla G)">Índice (G)</button>
    <button type="button" onclick="toggleFullscreen()" title="Pantalla completa (Tecla F)">⛶</button>
  </nav>

  <!-- Vista en Cuadrícula (Índice) -->
  <div class="overview" id="overview">
    <div class="overview-header">
      <h2 style="color: #fff;">Índice de Diapositivas — Proyecto Impulso Diario (Ficha 3413988)</h2>
      <button type="button" onclick="toggleOverview()" style="padding: 8px 16px; border-radius: 999px; border: none; background: #059669; color: #fff; font-weight: 700; cursor: pointer;">Cerrar (Esc)</button>
    </div>
    <div class="overview-grid" id="overviewGrid"></div>
  </div>

  <!-- Visor Ampliado de Imágenes -->
  <div class="lightbox" id="lightbox" onclick="closeLightbox()">
    <img id="lightboxImg" src="" alt="Vista ampliada" />
  </div>

  <script>
    const slides = Array.from(document.querySelectorAll('.slide'));
    const counter = document.getElementById('counter');
    const progressBar = document.getElementById('progressBar');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const overview = document.getElementById('overview');
    const overviewGrid = document.getElementById('overviewGrid');
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    let current = 0;

    function buildOverview() {
      overviewGrid.innerHTML = '';
      slides.forEach((s, idx) => {
        const div = document.createElement('div');
        div.className = 'ov-card' + (idx === current ? ' current' : '');
        div.innerHTML = '<div class="num">Diapositiva ' + (idx + 1) + '</div><div class="title">' + (s.dataset.title || 'Sin título') + '</div>';
        div.onclick = () => { goToSlide(idx); toggleOverview(false); };
        overviewGrid.appendChild(div);
      });
    }

    function updateUI() {
      slides.forEach((s, i) => s.classList.toggle('active', i === current));
      counter.textContent = (current + 1) + ' / ' + slides.length;
      progressBar.style.width = (((current + 1) / slides.length) * 100) + '%';
      prevBtn.disabled = current === 0;
      nextBtn.disabled = current === slides.length - 1;
    }

    function changeSlide(delta) {
      const next = Math.max(0, Math.min(slides.length - 1, current + delta));
      if (next !== current) {
        current = next;
        updateUI();
      }
    }

    function goToSlide(idx) {
      current = Math.max(0, Math.min(slides.length - 1, idx));
      updateUI();
    }

    function toggleOverview(force) {
      const open = typeof force === 'boolean' ? force : !overview.classList.contains('open');
      if (open) buildOverview();
      overview.classList.toggle('open', open);
    }

    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }

    function openLightbox(src) {
      lightboxImg.src = src;
      lightbox.classList.add('open');
    }

    function closeLightbox() {
      lightbox.classList.remove('open');
    }

    document.addEventListener('keydown', (e) => {
      if (lightbox.classList.contains('open')) {
        if (e.key === 'Escape') closeLightbox();
        return;
      }
      if (overview.classList.contains('open')) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'g') toggleOverview(false);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        changeSlide(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        changeSlide(-1);
      } else if (e.key.toLowerCase() === 'g') {
        toggleOverview();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      } else if (e.key === 'Home') {
        goToSlide(0);
      } else if (e.key === 'End') {
        goToSlide(slides.length - 1);
      }
    });

    updateUI();
  </script>
</body>
</html>`;

fs.writeFileSync(OUTPUT_HTML, html, 'utf8');
const stats = fs.statSync(OUTPUT_HTML);
console.log(`✅ Presentación HTML interactiva creada en: ${OUTPUT_HTML} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
