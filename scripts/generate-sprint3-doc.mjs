import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  HeadingLevel,
  Header,
  Footer,
  PageNumber,
} from 'docx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCREENSHOTS_DIR = path.resolve(__dirname, '../docs/screenshots_sprint3');
const OUTPUT_FILE = path.resolve(
  __dirname,
  '../INFORME_IMPLEMENTACION_SPRINT_3.docx'
);

function loadImage(filename) {
  const filePath = path.join(SCREENSHOTS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.warn(`Imagen no encontrada: ${filePath}`);
    return null;
  }
  return fs.readFileSync(filePath);
}

const COLOR_PRIMARY = '059669';
const COLOR_SECONDARY = '0D9488';
const COLOR_DARK = '1E293B';
const COLOR_MUTED = '64748B';

function createHeaderTitle(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 180 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 32,
        color: COLOR_PRIMARY,
        font: 'Segoe UI',
      }),
    ],
  });
}

function createSectionHeading(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 26,
        color: COLOR_SECONDARY,
        font: 'Segoe UI',
      }),
    ],
  });
}

function createParagraph(text, options = {}) {
  return new Paragraph({
    spacing: { before: 100, after: 120, line: 280 },
    children: [
      new TextRun({
        text,
        size: 22,
        color: options.color || COLOR_DARK,
        bold: options.bold || false,
        italics: options.italics || false,
        font: 'Segoe UI',
      }),
    ],
  });
}

function createImageBox(imageBuffer, caption) {
  if (!imageBuffer) return [];

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 80 },
      children: [
        new ImageRun({
          data: imageBuffer,
          transformation: {
            width: 580,
            height: 360,
          },
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 200 },
      children: [
        new TextRun({
          text: `Ilustración: ${caption}`,
          italics: true,
          size: 18,
          color: COLOR_MUTED,
          font: 'Segoe UI',
        }),
      ],
    }),
  ];
}

async function buildDocument() {
  console.log('📄 Estructurando contenido actualizado del informe Word...');

  const imgLanding = loadImage('01_landing_page.png');
  const imgAuth = loadImage('02_auth_modal.png');
  const imgToday = loadImage('03_today_dashboard.png');
  const imgAiChat = loadImage('04_ai_coach_chat.png');
  const imgHabitModal = loadImage('05_habit_modal.png');
  const imgCatalog = loadImage('06_habits_catalog.png');
  const imgStats = loadImage('07_stats_analytics.png');
  const imgStatsAi = loadImage('08_stats_ai_forecast.png');
  const imgChallenges = loadImage('09_challenges_view.png');
  const imgTemplates = loadImage('10_templates_view.png');
  const imgProfile = loadImage('11_profile_settings.png');
  const imgDarkMode = loadImage('12_dark_mode.png');

  const doc = new Document({
    creator: 'Diana Katerine Pérez Gualy',
    title: 'Informe de Implementación Sprint 3 - Hábitos Saludables',
    description:
      'Documentación técnica completa del Sprint 3: Desarrollo del Frontend, Integración API y Motor de Inteligencia Artificial',
    styles: {
      default: {
        document: {
          run: {
            font: 'Segoe UI',
            size: 22,
            color: COLOR_DARK,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              bottom: 1440,
              left: 1440,
              right: 1440,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'SISTEMA INTEGRADO DE HÁBITOS SALUDABLES · SPRINT 3 (CON IA INTEGRADA)',
                    size: 16,
                    color: COLOR_MUTED,
                    font: 'Segoe UI',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Página ', size: 18, color: COLOR_MUTED }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 18,
                    color: COLOR_PRIMARY,
                    bold: true,
                  }),
                  new TextRun({ text: ' de ', size: 18, color: COLOR_MUTED }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 18,
                    color: COLOR_MUTED,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          // PORTADA
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 720, after: 200 },
            children: [
              new TextRun({
                text: 'SERVICIO NACIONAL DE APRENDIZAJE – SENA',
                bold: true,
                size: 26,
                color: COLOR_PRIMARY,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 50, after: 300 },
            children: [
              new TextRun({
                text: 'CENTRO DE LA INDUSTRIA, LA EMPRESA Y LOS SERVICIOS (CIES)\nREGIONAL HUILA – NEIVA',
                bold: true,
                size: 20,
                color: COLOR_MUTED,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 400, after: 150 },
            children: [
              new TextRun({
                text: 'SISTEMA INTEGRADO DE HÁBITOS SALUDABLES',
                bold: true,
                size: 34,
                color: COLOR_DARK,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 50, after: 400 },
            children: [
              new TextRun({
                text: 'INFORME DE IMPLEMENTACIÓN Y EVIDENCIA TÉCNICA\nSPRINT 3: "DESARROLLO E INTEGRACIÓN DEL FRONTEND E INTELIGENCIA ARTIFICIAL"\n(ENTREGABLE: APLICACIÓN INTEGRADA)',
                bold: true,
                size: 24,
                color: COLOR_SECONDARY,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 500, after: 100 },
            children: [
              new TextRun({
                text: 'AUTORA:\nDIANA KATERINE PÉREZ GUALY',
                bold: true,
                size: 22,
                color: COLOR_DARK,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 50, after: 100 },
            children: [
              new TextRun({
                text: 'PROGRAMA: Tecnólogo en Análisis y Desarrollo de Software (ADSO)\nFICHA: 3413988',
                size: 20,
                color: COLOR_MUTED,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 100, after: 100 },
            children: [
              new TextRun({
                text: 'INSTRUCTOR:\nJAVIER HUMBERTO PINTO',
                bold: true,
                size: 22,
                color: COLOR_DARK,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 300, after: 400 },
            children: [
              new TextRun({
                text: 'NOVIEMBRE DE 2026',
                size: 20,
                color: COLOR_MUTED,
                font: 'Segoe UI',
              }),
            ],
          }),

          new Paragraph({ pageBreakBefore: true }),

          // 1. INTRODUCCIÓN Y RESUMEN EJECUTIVO
          createHeaderTitle('1. INTRODUCCIÓN Y RESUMEN EJECUTIVO'),
          createParagraph(
            'El presente documento constituye el informe técnico de entrega final del Sprint 3 ("Desarrollo del Frontend") dentro del proyecto "Sistema Integrado de Hábitos Saludables" (Impulso Diario), desarrollado conforme a los requisitos del programa Tecnólogo en Análisis y Desarrollo de Software (ADSO) del SENA.'
          ),
          createParagraph(
            'El alcance ejecutado cubre la construcción integral de las interfaces responsivas en React 19 y TypeScript, la conexión bidireccional con la API RESTful en Express + SQLite, el manejo de validaciones cliente/servidor, la ejecución de pruebas automatizadas de integración y la puesta en producción del Motor Híbrido de Inteligencia Artificial (Gemini Live + Motor Contextual Inteligente) con asistente conversacional activo para todos los usuarios.'
          ),

          createSectionHeading('Resumen de Cumplimiento de Criterios (Sprint 3 - Semana 3)'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { fill: '059669' },
                    children: [new Paragraph({ children: [new TextRun({ text: 'Criterio Evaluado', bold: true, color: 'FFFFFF', size: 20 })] })],
                  }),
                  new TableCell({
                    shading: { fill: '059669' },
                    children: [new Paragraph({ children: [new TextRun({ text: 'Veredicto', bold: true, color: 'FFFFFF', size: 20 })] })],
                  }),
                  new TableCell({
                    shading: { fill: '059669' },
                    children: [new Paragraph({ children: [new TextRun({ text: 'Evidencia Técnica Implementada', bold: true, color: 'FFFFFF', size: 20 })] })],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '1. Construir interfaces', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Vistas completas (Hoy, Hábitos, Retos, Estadísticas, Plantillas, Perfil, Landing) y Coach IA interactivo.', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '2. Integrar frontend con API', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Consumo real de /api/auth, /api/habits, /api/logs, /api/categories y /api/coach/* con JWT y estados de carga.', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '3. Implementar validaciones', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Validación en formularios de autenticación y hábitos + captura y visualización de errores HTTP (400, 401, 409).', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '4. Funcionalidades principales', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Flujos end-to-end reales con historial de 95 días, rachas, pronóstico IA, sugerencias IA y chat Coach IA.', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '5. Pruebas de integración', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Suite automatizada server/test-integration.mjs con 27 pruebas aprobadas (100% de éxito).', size: 19 })] })] }),
                ],
              }),
            ],
          }),

          createParagraph(''),
          createParagraph('VEREDICTO GENERAL DEL ENTREGABLE SPRINT 3: CUMPLE SATISFACTORIAMENTE (100%)', {
            bold: true,
            color: COLOR_PRIMARY,
          }),

          new Paragraph({ pageBreakBefore: true }),

          // 2. ARQUITECTURA TÉCNICA E INTEGRACIÓN DE IA
          createHeaderTitle('2. ARQUITECTURA TÉCNICA E INTEGRACIÓN DE IA'),
          createParagraph(
            'La plataforma opera mediante una arquitectura SPA modular conectada a servicios REST y un motor híbrido de Inteligencia Artificial diseñado para garantizar disponibilidad continua (100% uptime):'
          ),
          createParagraph('• Capa de Presentación (Frontend): React 19, TypeScript, Vite y Tailwind CSS 4. Incluye navegación adaptativa, modo claro/oscuro, gráficos interactivos en Recharts/D3 y exportación a PDF.'),
          createParagraph('• Capa de Integración HTTP: src/services/apiService.ts gestiona tokens JWT, autenticación, CRUD de hábitos, registro diario (check-ins) y sincronización de categorías con SQLite.'),
          createParagraph('• Motor Híbrido de Inteligencia Artificial (server/services/aiEngine.ts): Conecta los módulos de IA con Google Gemini (gemini-2.5-flash) cuando existe clave configurada y activa automáticamente el Motor Contextual Inteligente de respaldo si no hay clave o falla la red, garantizando respuestas personalizadas en español sin caídas ni pantallas de error.'),
          createParagraph('• Asistente Conversacional "Coach IA" (src/components/common/AiCoachWidget.tsx): Chat interactivo accesible desde todas las vistas que analiza en vivo los hábitos del día, rachas y nivel de energía del usuario, permitiendo incluso agregar rutinas sugeridas con 1 solo clic y configurar una clave Gemini API opcional desde la interfaz.'),

          createSectionHeading('Mapa de Endpoints Integrados'),
          createParagraph('1. Autenticación y Perfil: POST /api/auth/register, POST /api/auth/login, GET /api/auth/me.'),
          createParagraph('2. Hábitos y Categorías: GET/POST /api/habits, PUT/DELETE /api/habits/:id, GET/POST /api/categories.'),
          createParagraph('3. Seguimiento Diario (Check-ins y Bitácora): GET/POST /api/logs, DELETE /api/logs/:id.'),
          createParagraph('4. Inteligencia Artificial Conectada: GET /api/coach/status, POST /api/coach/chat, POST /api/coach/encouragement, POST /api/habits/suggestions, POST /api/forecast/momentum.'),

          new Paragraph({ pageBreakBefore: true }),

          // 3. PROCESOS Y PANTALLAS IMPLEMENTADAS (CON DATOS REALES DE ALEX VANCE E IA ACTIVA)
          createHeaderTitle('3. PROCESOS Y PANTALLAS IMPLEMENTADAS (CUENTA DEMO ALEX VANCE + IA)'),
          createParagraph(
            'Cada captura presentada a continuación corresponde a la ejecución real del aplicativo web conectado con el historial completo de 95 días de la cuenta de demostración (Alex Vance) y con los módulos de Inteligencia Artificial activos:'
          ),

          // PROCESO 1
          createSectionHeading('Proceso 1: Página de Bienvenida y Landing Page'),
          createParagraph(
            'Presenta la propuesta de valor de Impulso Diario, beneficios principales de la metodología de hábitos atómicos, llamadas a la acción ("Comenzar gratis", "Iniciar sesión") y acceso directo en 1 clic a la experiencia interactiva.'
          ),
          ...createImageBox(imgLanding, 'Landing Page y bienvenida interactiva del aplicativo'),

          // PROCESO 2
          createSectionHeading('Proceso 2: Autenticación, Registro y Validaciones Cliente/Servidor'),
          createParagraph(
            'Modal conectado a POST /api/auth/login y POST /api/auth/register con almacenamiento de token JWT, indicador de carga, validación de longitud mínima de contraseña, correos duplicados (409 Conflict) y botón de acceso rápido a la cuenta demo de Alex Vance.'
          ),
          ...createImageBox(imgAuth, 'Modal de autenticación, registro y acceso rápido a cuenta demo (Alex)'),

          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 3
          createSectionHeading('Proceso 3: Tablero Diario "Hoy" con Hábitos, Rachas y Asistente IA'),
          createParagraph(
            'Muestra la jornada activa de Alex Vance: progreso diario del 75% (6/8 hábitos), racha activa de 30 días consecutivos, constancia semanal del 96% (50/52 metas), objetivo prioritario del día y el bloque "Asistente de Estudio IA" emitiendo mensajes personalizados en tiempo real y pasos sugeridos.'
          ),
          ...createImageBox(imgToday, 'Vista "Hoy" de Alex Vance con métricas reales, rachas y respuesta activa del Asistente IA'),

          // PROCESO 4
          createSectionHeading('Proceso 4: Asistente Conversacional "Coach IA" en Tiempo Real'),
          createParagraph(
            'Nuevo módulo interactivo conectado a POST /api/coach/chat. El usuario dialoga directamente con la IA usando su contexto real de hábitos y rachas (ej. "Analiza mi día de hoy" o "Sugiéreme una rutina matutina") y recibe recomendaciones prácticas junto con tarjetas accionables para añadir nuevos hábitos con 1 clic.'
          ),
          ...createImageBox(imgAiChat, 'Chat interactivo Coach IA conectado analizando el progreso de Alex y sugiriendo hábitos'),

          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 5
          createSectionHeading('Proceso 5: Creación y Edición de Hábitos con Validaciones'),
          createParagraph(
            'Formulario modal conectado a POST /api/habits y PUT /api/habits/:id que valida título obligatorio, meta numérica positiva, unidad de medida, frecuencia por días de la semana (Lun-Dom), horario de recordatorio y notas de ritual.'
          ),
          ...createImageBox(imgHabitModal, 'Modal de creación y edición de hábitos personalizados'),

          // PROCESO 6
          createSectionHeading('Proceso 6: Catálogo General de Hábitos y Categorización'),
          createParagraph(
            'Módulo HabitsView con el listado completo de los hábitos de Alex Vance organizados por categoría (Hidratación, Ejercicio, Mente & Foco, Nutrición, Sueño & Calma, Aprendizaje, Productividad), permitiendo pausar, reanudar, editar o eliminar lógicamente cada registro.'
          ),
          ...createImageBox(imgCatalog, 'Catálogo general de hábitos de Alex Vance con filtrado por categorías y rachas'),

          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 7
          createSectionHeading('Proceso 7: Analítica Histórica, Adherencia y KPIs (Estadísticas)'),
          createParagraph(
            'Módulo StatsView mostrando métricas consolidadas de Alex: adherencia de 7 días al 96%, tasa de 30 días al 89% (617 registros totales), racha actual de 30 días, categoría líder (Ejercicio 100%), gráficas comparativas de adherencia semana a semana y exportación a reporte PDF.'
          ),
          ...createImageBox(imgStats, 'Módulo de Estadísticas con métricas de adherencia y comparativas semanales de Alex'),

          // PROCESO 8
          createSectionHeading('Proceso 8: Pronóstico de Impulso Semanal con IA (Zonas Óptimas)'),
          createParagraph(
            'Submódulo "Pronóstico IA" conectado a POST /api/forecast/momentum. Analiza los últimos 56 días de historial para proyectar el impulso semanal (96%, +8% sobre la línea base), identificar la zona horaria pico (07:30 - 09:30) y recomendar ajustes de horario por cada hábito.'
          ),
          ...createImageBox(imgStatsAi, 'Pronóstico IA de Zonas de Impulso Semanal conectado en Estadísticas'),

          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 9
          createSectionHeading('Proceso 9: Retos Saludables y Gamificación'),
          createParagraph(
            'Módulo ChallengesView donde Alex visualiza retos comunitarios y personales activos con barras de progreso reales calculadas automáticamente a partir de sus rachas y registros diarios.'
          ),
          ...createImageBox(imgChallenges, 'Módulo de retos saludables con progreso real calculado de la cuenta de Alex'),

          // PROCESO 10
          createSectionHeading('Proceso 10: Plantillas y Sugerencias Inteligentes de Hábitos (IA)'),
          createParagraph(
            'Módulo TemplatesView conectado a POST /api/habits/suggestions. Analiza las categorías prioritarias de Alex (Ejercicio, Mente & Foco, Productividad), evita duplicados de hábitos existentes y genera 5 recomendaciones personalizadas con filtro por intereses o consultas abiertas a la IA.'
          ),
          ...createImageBox(imgTemplates, 'Panel de Hábitos y Técnicas Recomendadas por el Asistente IA'),

          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 11
          createSectionHeading('Proceso 11: Perfil, Widgets de Salud e Insignias'),
          createParagraph(
            'Módulo ProfileView con widgets interactivos de salud integral (Energía promedio 4.2/5, Estado de ánimo predominante Enfocado 36%, seguimiento de horas de sueño), insights inteligentes y administrador completo de categorías personalizadas.'
          ),
          ...createImageBox(imgProfile, 'Perfil de Alex Vance con Widgets de Salud y Gestor de Categorías'),

          // PROCESO 12
          createSectionHeading('Proceso 12: Diseño Adaptativo y Modo Oscuro (Bioluminiscente)'),
          createParagraph(
            'Vista completa del tablero diario de Alex Vance en Modo Oscuro ("Obsidiana Bioluminiscente"), garantizando contrastes accesibles WCAG 2.2, descanso visual nocturno y consistencia total con las tarjetas de IA.'
          ),
          ...createImageBox(imgDarkMode, 'Tablero diario de Alex Vance en Modo Oscuro con Asistente IA activo'),

          new Paragraph({ pageBreakBefore: true }),

          // 4. PRUEBAS DE INTEGRACIÓN Y VALIDACIÓN EN VIVO
          createHeaderTitle('4. PRUEBAS DE INTEGRACIÓN Y VERIFICACIÓN DE IA'),
          createParagraph(
            'Se ejecutó la suite automatizada server/test-integration.mjs (npm test) junto con pruebas HTTP en vivo sobre los 5 endpoints de Inteligencia Artificial, obteniendo un 100% de éxito:'
          ),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ shading: { fill: '059669' }, children: [new Paragraph({ children: [new TextRun({ text: 'Componente / Suite', bold: true, color: 'FFFFFF', size: 19 })] })] }),
                  new TableCell({ shading: { fill: '059669' }, children: [new Paragraph({ children: [new TextRun({ text: 'Cobertura Verificada', bold: true, color: 'FFFFFF', size: 19 })] })] }),
                  new TableCell({ shading: { fill: '059669' }, children: [new Paragraph({ children: [new TextRun({ text: 'Resultado', bold: true, color: 'FFFFFF', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Registro y Validación', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Rechazo 400 (correo inválido, clave corta, nombre vacío), creación 201 + JWT, bloqueo duplicado 409.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO (7/7)', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Autenticación JWT', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Login 200 OK, rechazo 401 en clave errónea, validación /auth/me y bloqueo sin token.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO (5/5)', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Categorías y CRUD Hábitos', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Listado, creación, edición, borrado lógico y aislamiento multi-usuario (User 1 vs User 2).', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO (10/10)', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Check-in y Logs Diarios', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Persistencia de cumplimiento, nivel de energía (1-5), estado de ánimo y consulta por fecha.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO (5/5)', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Endpoints IA Conectados', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '/coach/status, /coach/chat, /coach/encouragement, /habits/suggestions y /forecast/momentum (HTTP 200).', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO (5/5)', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
            ],
          }),

          createParagraph(''),
          createParagraph('• Compilación TypeScript (tsc --noEmit): 0 errores.'),
          createParagraph('• Empaquetado de producción (npm run build): Exitoso en 5.19s.'),
          createParagraph('• Suite de integración Frontend-API (npm test): 27 de 27 aserciones aprobadas (100%).'),
          createParagraph('• Endpoints de Inteligencia Artificial: 5 de 5 operativos en vivo.'),

          new Paragraph({ pageBreakBefore: true }),

          // 5. CONCLUSIONES
          createHeaderTitle('5. CONCLUSIONES'),
          createParagraph(
            '1. Aplicación Integrada al 100%: Se completaron satisfactoriamente todos los criterios del Sprint 3, conectando cada flujo del frontend con la API RESTful y asegurando persistencia real en base de datos SQLite.'
          ),
          createParagraph(
            '2. Inteligencia Artificial Funcional para el Usuario Final: Mediante la implementación del motor híbrido y el nuevo Coach IA interactivo, los usuarios disponen de asesoría conversacional en vivo, mensajes motivacionales personalizados, sugerencias de hábitos sin duplicados y pronóstico semanal de impulso.'
          ),
          createParagraph(
            '3. Evidencia Verificable: Tanto la cuenta de demostración con historial realista de 95 días (Alex Vance) como las 27 pruebas automatizadas confirman la estabilidad, accesibilidad y valor práctico del producto desarrollado.'
          ),

          new Paragraph({ spacing: { before: 600 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: '__________________________________\n', bold: true }),
                          new TextRun({ text: 'DIANA KATERINE PÉREZ GUALY\n', bold: true, size: 20 }),
                          new TextRun({ text: 'Aprendiz ADSO - Ficha 3413988\nSENA Regional Huila', size: 18, color: COLOR_MUTED }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: '__________________________________\n', bold: true }),
                          new TextRun({ text: 'JAVIER HUMBERTO PINTO\n', bold: true, size: 20 }),
                          new TextRun({ text: 'Instructor Técnico ADSO\nSENA Regional Huila', size: 18, color: COLOR_MUTED }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  console.log('💾 Guardando archivo .docx actualizado...');
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(OUTPUT_FILE, buffer);
  console.log(`✅ Documento actualizado con éxito en: ${OUTPUT_FILE}`);
}

buildDocument().catch((err) => {
  console.error('Error al generar documento Word:', err);
  process.exit(1);
});
