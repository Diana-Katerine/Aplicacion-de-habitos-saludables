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
  BorderStyle,
} from 'docx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCREENSHOTS_DIR = path.resolve(__dirname, '../docs/screenshots_sprint3');
const OUTPUT_FILE = path.resolve(
  __dirname,
  '../INFORME_IMPLEMENTACION_SPRINT_4.docx'
);

const COLOR_PRIMARY = '059669';
const COLOR_SECONDARY = '0D9488';
const COLOR_DARK = '1E293B';
const COLOR_MUTED = '64748B';
const COLOR_LIGHT_BG = 'ECFDF5';
const COLOR_BORDER = 'CBD5E1';

function loadImage(filename) {
  const filePath = path.join(SCREENSHOTS_DIR, filename);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath);
}

function createHeaderTitle(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 340, after: 160 },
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
    spacing: { before: 240, after: 100 },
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
    alignment: options.align || AlignmentType.LEFT,
    spacing: { before: 80, after: 110, line: 280 },
    children: [
      new TextRun({
        text,
        size: options.size || 22,
        color: options.color || COLOR_DARK,
        bold: options.bold || false,
        italics: options.italics || false,
        font: 'Segoe UI',
      }),
    ],
  });
}

function createBullet(title, description) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 60, after: 80, line: 270 },
    children: [
      new TextRun({
        text: `${title}: `,
        bold: true,
        size: 21,
        color: COLOR_DARK,
        font: 'Segoe UI',
      }),
      new TextRun({
        text: description,
        size: 21,
        color: COLOR_DARK,
        font: 'Segoe UI',
      }),
    ],
  });
}

function createStyledTable(headers, rows) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { fill: COLOR_PRIMARY },
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: h,
                  bold: true,
                  size: 20,
                  color: 'FFFFFF',
                  font: 'Segoe UI',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map(
    (row, idx) =>
      new TableRow({
        children: row.map(
          (cell) =>
            new TableCell({
              shading: idx % 2 === 1 ? { fill: 'F8FAFC' } : undefined,
              margins: { top: 90, bottom: 90, left: 140, right: 140 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: cell,
                      size: 19,
                      color: COLOR_DARK,
                      font: 'Segoe UI',
                    }),
                  ],
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
      left: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
      right: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: COLOR_BORDER },
    },
    rows: [headerRow, ...dataRows],
  });
}

function createImageBox(imageBuffer, caption) {
  if (!imageBuffer) return [];
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 60 },
      children: [
        new ImageRun({
          data: imageBuffer,
          transformation: { width: 560, height: 345 },
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 20, after: 180 },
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
  const imgToday = loadImage('03_today_dashboard.png');
  const imgAiChat = loadImage('04_ai_coach_chat.png');
  const imgHabitModal = loadImage('05_habit_modal.png');
  const imgProfile = loadImage('11_profile_settings.png');

  const doc = new Document({
    creator: 'Diana Katerine Pérez Gualy',
    title: 'Informe de Pruebas, Usabilidad y Corrección de Errores - Sprint 4',
    description:
      'Documentación oficial del Sprint 4 (Semana 4): Pruebas funcionales, pruebas de usabilidad y corrección de errores del aplicativo Impulso Diario',
    styles: {
      default: {
        document: {
          run: { font: 'Segoe UI', size: 22, color: COLOR_DARK },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'IMPULSO DIARIO · INFORME SPRINT 4 (PRUEBAS, USABILIDAD Y CORRECCIONES)',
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
            spacing: { before: 700, after: 180 },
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
            spacing: { after: 480 },
            children: [
              new TextRun({
                text: 'TECNÓLOGO EN ANÁLISIS Y DESARROLLO DE SOFTWARE (ADSO)\nCentro de la Industria, la Empresa y los Servicios (CIES) · Ficha 3413988',
                size: 22,
                color: COLOR_MUTED,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 280, after: 180 },
            children: [
              new TextRun({
                text: 'INFORME DE EJECUCIÓN – SPRINT 4 (SEMANA 4)',
                bold: true,
                size: 38,
                color: COLOR_DARK,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 640 },
            children: [
              new TextRun({
                text: 'Pruebas Funcionales, Evaluación de Usabilidad y Corrección Priorizada de Errores\nAplicativo Web de Hábitos Saludables "Impulso Diario"',
                size: 24,
                color: COLOR_SECONDARY,
                italics: true,
                font: 'Segoe UI',
              }),
            ],
          }),
          createStyledTable(
            ['Campo', 'Detalle del Proyecto'],
            [
              ['Proyecto', 'Impulso Diario – Aplicación Web de Hábitos Saludables'],
              ['Aprendiz', 'Diana Katerine Pérez Gualy'],
              ['Ficha de Caracterización', '3413988'],
              ['Instructor', 'Javier Humberto Pinto'],
              ['Fase / Sprint', 'Sprint 4 (Semana 4) – Aseguramiento de Calidad (QA) y UX'],
              ['Base de Datos Verificada', 'MySQL (aplicacion_habitos_saludables en 127.0.0.1:3306)'],
              ['Repositorio (Rama)', 'https://github.com/Diana-Katerine/Aplicacion-de-habitos-saludables (dev)'],
            ]
          ),
          new Paragraph({ pageBreakBefore: true }),

          // 1. INTRODUCCIÓN Y OBJETIVO
          createHeaderTitle('1. Objetivo y Alcance del Sprint 4'),
          createParagraph(
            'El Sprint 4 (Semana 4) tuvo como propósito validar integralmente el aplicativo web "Impulso Diario" tanto desde la perspectiva técnica (integridad funcional, validaciones, seguridad y persistencia en MySQL) como desde la experiencia de usuario (claridad de flujos, accesibilidad y diseño responsivo).'
          ),
          createParagraph('Las tres actividades ejecutadas durante el sprint fueron:'),
          createBullet(
            'Pruebas funcionales',
            'Verificación automatizada de endpoints REST y ejecución de recorridos end-to-end en navegador real sobre autenticación, hábitos, check-in, analítica, Coach IA y perfil.'
          ),
          createBullet(
            'Pruebas de usabilidad',
            'Evaluación de tareas clave en escritorio (1440×900) y móvil (390×844), claridad de mensajes de error, estado vacío, navegación por teclado y contraste en modo claro/oscuro.'
          ),
          createBullet(
            'Corrección de errores priorizados',
            'Clasificación de hallazgos según su severidad técnica e impacto en el usuario, implementación de soluciones y verificación de regresión posterior.'
          ),

          // 2. PRUEBAS FUNCIONALES
          createHeaderTitle('2. Actividad 1: Pruebas Funcionales'),
          createSectionHeading('2.1 Suite de Pruebas de Integración API–MySQL'),
          createParagraph(
            'Se ejecutó la suite automatizada en server/test-integration.mjs contra el servidor activo en http://localhost:3000/api conectado a MySQL, alcanzando 43/43 aserciones aprobadas (100 % de éxito).'
          ),
          createStyledTable(
            ['Módulo Evaluado', 'Casos Cubiertos', 'Resultado'],
            [
              ['1. Validación en Registro', 'Correo inválido, contraseña < 6 caracteres, nombre vacío, registro exitoso, token JWT, duplicado (409)', '7/7 PASÓ'],
              ['2. Autenticación y JWT', 'Contraseña incorrecta (401), login válido, GET /auth/me con Bearer, bloqueo sin token (401)', '5/5 PASÓ'],
              ['3. Categorías', 'Listado del sistema, rechazo de color hexadecimal inválido (400), creación y rechazo de duplicado (409)', '5/5 PASÓ'],
              ['4. CRUD de Hábitos', 'Título vacío, meta <= 0, días fuera de 1–7, hora inválida, creación (201), listado, edición (200)', '10/10 PASÓ'],
              ['5. Registro Diario (Logs)', 'Fecha inexistente (2026-02-31), energía fuera de 1–5, ánimo inválido, check-in y consulta por fecha', '9/9 PASÓ'],
              ['6. Aislamiento Multi-usuario', 'Visibilidad aislada por usuario, bloqueo de edición ajena (404), eliminación lógica (deleted_at)', '4/4 PASÓ'],
              ['7. Persistencia de Perfil', 'Rechazo de nombre vacío (400), actualización PUT /auth/me (200) y verificación en MySQL', '3/3 PASÓ'],
            ]
          ),

          createSectionHeading('2.2 Pruebas End-to-End en Navegador Real (Chrome)'),
          createParagraph(
            'Además de las pruebas de API, se ejecutó una auditoría automatizada con Puppeteer sobre Google Chrome real simulando acciones reales de usuario:'
          ),
          createBullet(
            'Autenticación en UI',
            'Se validó mensaje de error claro en español ante credenciales incorrectas, registro completo de usuario nuevo y acceso con la cuenta Demo (Alex Vance).'
          ),
          createBullet(
            'Gestión y seguimiento de hábitos',
            'Validación en formulario ante título vacío, creación de hábito desde HabitModal, check-in diario en TodayView y verificación de persistencia en MySQL tras recarga (F5).'
          ),
          createBullet(
            'Coach IA y Vistas Secundarias',
            'Apertura del widget AiCoachWidget, envío de consulta ("Analiza mi día de hoy"), recepción de respuesta contextualizada y recorrido por Hoy, Hábitos, Retos, Estadísticas, Plantillas y Perfil sin errores de consola o red.'
          ),
          ...createImageBox(imgToday, 'Panel Hoy tras el registro y seguimiento diario de hábitos'),
          ...createImageBox(imgAiChat, 'Coach IA respondiendo en tiempo real sobre el progreso del usuario'),

          // 3. PRUEBAS DE USABILIDAD
          createHeaderTitle('3. Actividad 2: Pruebas de Usabilidad y Accesibilidad'),
          createParagraph(
            'Se evaluó si una persona puede completar sus tareas principales de forma intuitiva, sin bloqueos visuales ni ambigüedad en los controles.'
          ),
          createStyledTable(
            ['Criterio Evaluado', 'Alcance Verificado', 'Estado'],
            [
              ['Responsividad (Desktop y Móvil)', 'Todas las 7 vistas probadas en 1440×900 y 390×844 px', '0 desbordamientos horizontales'],
              ['Claridad de Errores en Formularios', 'Login inválido, registro con nombre genérico y hábito sin título', 'Mensajes claros en español'],
              ['Integridad Visual y Multimedia', 'Verificación de etiquetas <img> en todas las pestañas y modo oscuro', '0 imágenes rotas'],
              ['Accesibilidad de Controles', 'Detección de botones visibles sin texto ni aria-label', '0 botones sin etiqueta'],
              ['Modo Oscuro y Temas', 'Cambio dinámico desde Navbar y persistencia visual en vistas', 'Operativo sin errores'],
            ]
          ),
          ...createImageBox(imgHabitModal, 'Formulario de creación/edición de hábitos con validaciones claras'),

          // 4. CORRECCIÓN DE ERRORES PRIORIZADOS
          createHeaderTitle('4. Actividad 3: Priorización y Corrección de Errores'),
          createParagraph(
            'Durante la revisión detallada se identificaron dos hallazgos concretos que afectaban la consistencia de datos y la accesibilidad por teclado, los cuales fueron priorizados y resueltos dentro del mismo Sprint 4:'
          ),
          createStyledTable(
            ['ID', 'Prioridad', 'Hallazgo Detectado', 'Solución Implementada', 'Archivos Modificados'],
            [
              [
                'BUG-01',
                'Alta (Funcional)',
                'Al editar nombre, zona horaria o tema en la vista Perfil, handleUpdateUser solo guardaba en localStorage y no sincronizaba con MySQL; al recargar (F5), GET /auth/me restauraba el perfil anterior.',
                'Se creó el endpoint autenticado PUT /api/auth/me con validación de campos y actualización en tabla users, conectado desde apiService.updateMe y App.tsx.',
                'server/routes/auth.ts, src/services/apiService.ts, src/App.tsx',
              ],
              [
                'UX-02',
                'Media (Usabilidad / WCAG 2.2)',
                'Los modales principales (AuthModal y HabitModal) y el panel AiCoachWidget no se cerraban al presionar la tecla Escape, y los modales carecían de role="dialog" y aria-modal="true".',
                'Se agregó listener de teclado para cerrar con Escape en AuthModal, HabitModal y AiCoachWidget, junto con role="dialog" y aria-modal="true" en los modales.',
                'src/components/auth/AuthModal.tsx, src/components/habits/HabitModal.tsx, src/components/common/AiCoachWidget.tsx',
              ],
            ]
          ),
          ...createImageBox(imgProfile, 'Vista de Perfil y configuración sincronizada con MySQL'),

          // 5. VERIFICACIÓN DE REGRESIÓN Y CONCLUSIONES
          createHeaderTitle('5. Verificación de Regresión y Conclusiones'),
          createParagraph(
            'Tras aplicar las correcciones anteriores se ejecutó una ronda completa de verificación de regresión para garantizar que no se introdujeron fallos nuevos:'
          ),
          createBullet(
            'Compilación TypeScript y Build de Producción',
            'npx tsc --noEmit && npm run build finalizó con código de salida 0 (built in 3.92s).'
          ),
          createBullet(
            'Pruebas de Integración API–MySQL',
            'npm test ejecutó las 43 aserciones (incluyendo los 3 nuevos casos de PUT /api/auth/me) con 100 % de aprobación.'
          ),
          createBullet(
            'Validación en Navegador Real (Chrome)',
            'Se comprobó apertura y cierre con tecla Escape en AuthModal, HabitModal y AiCoachWidget, atributos role="dialog" / aria-modal="true", actualización de perfil en Perfil persistida en MySQL tras recarga (F5) y 0 errores de página.'
          ),

          // 6. DESPLIEGUE EN GOOGLE AI STUDIO
          createHeaderTitle('6. Despliegue en Google AI Studio'),
          createParagraph(
            'Como actividad de cierre del Sprint 4, el aplicativo web "Impulso Diario" se prepara para su despliegue en Google AI Studio, integrando la interfaz web compilada y el asistente Coach IA conectado a Gemini.'
          ),
          createSectionHeading('6.1 Requisitos y Variables de Entorno para el Despliegue'),
          createStyledTable(
            ['Componente / Variable', 'Propósito en Producción / Google AI Studio', 'Estado'],
            [
              ['Build de Producción (dist/)', 'Empaquetado optimizado generado con vite build (3.92s)', 'Verificado'],
              ['GEMINI_API_KEY', 'Clave de Google AI Studio para respuestas en vivo del Coach IA (con respaldo automático del Motor Contextual Local)', 'Configurada / Soportada'],
              ['JWT_SECRET', 'Firma segura de tokens de sesión para endpoints autenticados', 'Requerida en entorno'],
              ['DB_HOST / DB_PORT / DB_NAME', 'Conexión a la base de datos relacional MySQL (aplicacion_habitos_saludables)', 'Verificada'],
              ['Endpoints de Salud e IA', 'Rutas /api/health, /api/ai/status y /api/ai/coach-chat operativas', 'Verificadas'],
            ]
          ),
          createSectionHeading('6.2 Lista de Verificación de Despliegue'),
          createBullet(
            '1. Empaquetado y repositorio sincronizado',
            'Asegurar que la rama dev en GitHub contenga la última compilación validada y sin archivos temporales o credenciales expuestas.'
          ),
          createBullet(
            '2. Carga en Google AI Studio y clave Gemini',
            'Importar el proyecto en Google AI Studio y asociar la clave GEMINI_API_KEY en el entorno (o desde el panel de configuración del Coach IA).'
          ),
          createBullet(
            '3. Prueba de humo post-despliegue',
            'Confirmar la carga de la Landing Page, el acceso con cuenta Demo o registro, el envío de un mensaje al Coach IA y la ausencia de errores en la consola del navegador.'
          ),
          createParagraph(
            'Conclusión: El Sprint 4 concluye satisfactoriamente con un producto estable, validado funcionalmente sobre MySQL, verificado en usabilidad multi-dispositivo y preparado para su despliegue final en Google AI Studio y sustentación en la Ficha 3413988 del SENA.',
            { bold: true, color: COLOR_PRIMARY }
          ),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(OUTPUT_FILE, buffer);
  const sizeKb = (buffer.length / 1024).toFixed(1);
  console.log(`✅ Documento generado: ${OUTPUT_FILE} (${sizeKb} KB)`);
}

buildDocument().catch((err) => {
  console.error('Error generando informe Sprint 4:', err);
  process.exit(1);
});
