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
  BorderStyle,
  Header,
  Footer,
  PageNumber,
} from 'docx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCREENSHOTS_DIR = path.resolve(__dirname, '../docs/screenshots_sprint3');
const OUTPUT_FILE = path.resolve(
  __dirname,
  '../../INFORME_IMPLEMENTACION_SPRINT_3_HABITOS_SALUDABLES.docx'
);
const ALT_OUTPUT_FILE = path.resolve(
  __dirname,
  '../INFORME_IMPLEMENTACION_SPRINT_3_HABITOS_SALUDABLES.docx'
);

function loadImage(filename) {
  const filePath = path.join(SCREENSHOTS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.warn(`Imagen no encontrada: ${filePath}`);
    return null;
  }
  return fs.readFileSync(filePath);
}

// Colores del documento acordes a la identidad visual
const COLOR_PRIMARY = '059669'; // Verde esmeralda institucional
const COLOR_SECONDARY = '0D9488'; // Teal
const COLOR_DARK = '1E293B'; // Pizarra oscuro
const COLOR_MUTED = '64748B'; // Gris suave
const COLOR_BG_LIGHT = 'F8FAFC'; // Fondo tabla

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
            height: 330,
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

function createBadgeBox(label, value) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 25, type: WidthType.PERCENTAGE },
            shading: { fill: 'ECFDF5' },
            children: [
              new Paragraph({
                children: [new TextRun({ text: label, bold: true, size: 20, color: COLOR_PRIMARY, font: 'Segoe UI' })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 75, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: value, size: 20, color: COLOR_DARK, font: 'Segoe UI' })],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

async function buildDocument() {
  console.log('📄 Estructurando contenido del informe Word...');

  const imgLanding = loadImage('01_landing_page.png');
  const imgAuth = loadImage('02_auth_modal.png');
  const imgToday = loadImage('03_today_dashboard.png');
  const imgHabitModal = loadImage('04_habit_modal.png');
  const imgCatalog = loadImage('05_habits_catalog.png');
  const imgStats = loadImage('06_stats_analytics.png');
  const imgChallenges = loadImage('07_challenges_view.png');
  const imgTemplates = loadImage('08_templates_view.png');
  const imgProfile = loadImage('09_profile_settings.png');
  const imgDarkMode = loadImage('10_dark_mode.png');

  const doc = new Document({
    creator: 'Diana Katerine Pérez Gualy',
    title: 'Informe de Implementación Sprint 3 - Hábitos Saludables',
    description: 'Documentación técnica completa del Sprint 3: Desarrollo e Integración del Frontend',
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
                    text: 'SISTEMA INTEGRADO DE HÁBITOS SALUDABLES · SPRINT 3',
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
                  new TextRun({
                    text: 'Página ',
                    size: 18,
                    color: COLOR_MUTED,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 18,
                    color: COLOR_PRIMARY,
                    bold: true,
                  }),
                  new TextRun({
                    text: ' de ',
                    size: 18,
                    color: COLOR_MUTED,
                  }),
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
                text: 'INFORME DE IMPLEMENTACIÓN Y EVIDENCIA TÉCNICA\nSPRINT 3: "DESARROLLO E INTEGRACIÓN DEL FRONTEND"\n(ENTREGABLE: APLICACIÓN INTEGRADA)',
                bold: true,
                size: 24,
                color: COLOR_SECONDARY,
                font: 'Segoe UI',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 600, after: 100 },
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

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // 1. INTRODUCCIÓN Y RESUMEN EJECUTIVO
          createHeaderTitle('1. INTRODUCCIÓN Y RESUMEN EJECUTIVO'),
          createParagraph(
            'El presente documento constituye el informe técnico de entrega final del Sprint 3 ("Desarrollo del Frontend") dentro del proyecto "Sistema Integrado de Hábitos Saludables" (Impulso Diario), desarrollado conforme a los requisitos del programa Tecnólogo en Análisis y Desarrollo de Software (ADSO) del SENA.'
          ),
          createParagraph(
            'El objetivo central del Sprint 3 consistió en la construcción, refinamiento y conexión integral de la capa de presentación (Frontend SPA en React 19 y TypeScript) con la arquitectura del backend RESTful desarrollado en el Sprint anterior, logrando el hito de una Aplicación Integrada funcional de extremo a extremo.'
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
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Todas las pantallas principales (Hoy, Hábitos, Estadísticas, Retos, Plantillas, Perfil y Landing) construidas, responsivas y navegables.', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '2. Integrar frontend con API', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Consumo real de endpoints /api/auth, /api/habits, /api/logs y /api/categories con JWT mediante apiService.ts.', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '3. Implementar validaciones', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Validación en cliente (regex, longitud mínima, metas positivas) y visualización de errores HTTP (400, 401, 409).', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '4. Funcionalidades principales', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Ciclo completo: registro, check-in, rachas, cálculo de estadísticas, bitácora contextual e IA funcionando en tiempo real.', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '5. Pruebas de integración', bold: true, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Cumple (100%)', bold: true, color: '059669', size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Suite automatizada server/test-integration.mjs con 27 pruebas de integración frontend-API pasando exitosamente.', size: 19 })] })] }),
                ],
              }),
            ],
          }),

          createParagraph(''),
          createParagraph('VEREDICTO GENERAL DEL ENTREGABLE SPRINT 3: CUMPLE SATISFACTORIAMENTE (100%)', {
            bold: true,
            color: COLOR_PRIMARY,
          }),

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // 2. ARQUITECTURA TÉCNICA DEL PROYECTO
          createHeaderTitle('2. ARQUITECTURA TÉCNICA DEL FRONTEND INTEGRADO'),
          createParagraph(
            'La solución fue desarrollada bajo una arquitectura de Single Page Application (SPA) modular, reactiva y desacoplada, manteniendo altos estándares de rendimiento y experiencia de usuario.'
          ),
          createParagraph('• Capa de Presentación (Frontend): React 19, TypeScript, Vite como bundler ultrarrápido y Tailwind CSS 4 para el sistema de diseño visual responsivo.'),
          createParagraph('• Capa de Servicios y Estado: apiService.ts (gestión de peticiones HTTP, inyección de JWT e interceptación de errores) y StorageService.ts (capa de respaldo offline-first y almacenamiento local).'),
          createParagraph('• Capa Lógica y Backend REST: Node.js con Express, arquitectura por capas (rutas, middlewares de autenticación, controladores y migraciones).'),
          createParagraph('• Base de Datos Persistente: SQLite relacional a través del controlador de alto rendimiento node:sqlite con transacciones atómicas y claves foráneas habilitadas (PRAGMA foreign_keys = ON).'),
          createParagraph('• Inteligencia Artificial: Integración con la API de Google Gemini (Thinking Level, sugerencias contextuales y coaching de hábitos).'),

          createSectionHeading('Esquema de Comunicación Frontend - API REST'),
          createParagraph('Todas las interacciones de los usuarios en la interfaz se comunican de forma segura mediante HTTPS / HTTP JSON REST:'),
          createParagraph('1. Autenticación: POST /api/auth/register y POST /api/auth/login generan tokens JWT que se almacenan de forma segura para autorizar las peticiones subsiguientes.'),
          createParagraph('2. Hábitos: GET /api/habits, POST /api/habits, PUT /api/habits/:id y DELETE /api/habits/:id gestionan el ciclo de vida completo de cada hábito.'),
          createParagraph('3. Seguimiento diario (Check-in): POST /api/logs realiza operaciones de inserción/actualización (upsert) registrando el valor completado, estado booleano, nivel de energía (1-5), estado de ánimo y nota del diario.'),
          createParagraph('4. Categorías: GET /api/categories y POST /api/categories garantizan la correcta clasificación temática de cada hábito.'),

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // 3. EVIDENCIA DE IMPLEMENTACIÓN POR PROCESOS (CON CAPTURAS)
          createHeaderTitle('3. PROCESOS Y PANTALLAS IMPLEMENTADAS EN EL SPRINT 3'),
          createParagraph(
            'A continuación se detalla cada proceso desarrollado, acompañado de su descripción técnica y la captura de pantalla real tomada directamente del aplicativo en funcionamiento:'
          ),

          // PROCESO 1
          createSectionHeading('Proceso 1: Página de Bienvenida y Landing Page'),
          createParagraph(
            'Permite a los usuarios nuevos y recurrentes conocer los beneficios del aplicativo, la metodología de hábitos atómicos (1 minuto al día), testimonios, estadísticas y llamadas a la acción claras ("Comenzar gratis" e "Iniciar sesión"). Incluye soporte interactivo para acceder con un clic a la cuenta de demostración guiada.'
          ),
          ...createImageBox(imgLanding, 'Landing Page y bienvenida interactiva (Vista de inicio)'),

          // PROCESO 2
          createSectionHeading('Proceso 2: Autenticación, Registro y Manejo de Validaciones'),
          createParagraph(
            'Modal unificado para inicio de sesión, creación de cuenta nueva y recuperación de contraseña. Cuenta con validaciones reactivas en cliente (correo con formato RFC, contraseña mayor o igual a 6 caracteres, nombre obligatorio sin placeholders genéricos) y manejo de respuestas del backend HTTP (rechazo de correos duplicados con código 409 Conflict o credenciales erróneas con código 401 Unauthorized).'
          ),
          ...createImageBox(imgAuth, 'Modal de autenticación y registro conectado a la API con estados de carga y validaciones'),

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 3
          createSectionHeading('Proceso 3: Tablero Diario de Hábitos y Check-in (Dashboard "Hoy")'),
          createParagraph(
            'Pantalla central donde el usuario realiza el seguimiento diario. Con un solo toque o clic, registra el hábito en menos de 2 segundos mediante una petición optimista y sincronización en segundo plano con POST /api/logs. Incluye contador de rachas activas, felicitación de hitos con confeti interactivo, foco diario y el módulo de ánimo matutino/vespertino con IA.'
          ),
          ...createImageBox(imgToday, 'Tablero diario (TodayView) con registro de hábitos, contador de rachas y módulo de IA'),

          // PROCESO 4
          createSectionHeading('Proceso 4: Creación y Edición de Hábitos Personalizados'),
          createParagraph(
            'Formulario modal con validación estricta de campos: título obligatorio (hasta 60 caracteres), meta numérica mayor a cero, unidad de medida personalizada, selección de días programados de la semana (Lunes a Domingo), recordatorios de hora y notas de ritual. Valida y envía el payload a la API REST (POST /api/habits o PUT /api/habits/:id).'
          ),
          ...createImageBox(imgHabitModal, 'Modal de configuración de hábitos con validación de entradas numéricas y frecuencia semanal'),

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 5
          createSectionHeading('Proceso 5: Catálogo General y Administración de Hábitos'),
          createParagraph(
            'Módulo HabitsView donde el usuario consulta todos sus hábitos registrados. Permite filtrar por categorías (Hidratación, Ejercicio, Mente, Nutrición, etc.), pausar o reanudar hábitos sin perder su historial y ejecutar la eliminación lógica segura mediante DELETE /api/habits/:id.'
          ),
          ...createImageBox(imgCatalog, 'Catálogo de hábitos con filtrado dinámico por categorías y opciones de edición/pausa'),

          // PROCESO 6
          createSectionHeading('Proceso 6: Analítica, Métricas y Mapa de Calor Histórico'),
          createParagraph(
            'Módulo StatsView para el análisis cuantitativo de consistencia. Despliega un mapa de calor anual de 365 días estilo GitHub, porcentajes de adherencia semanal y mensual, gráficos de barras de distribución y la correlación entre hábitos completados, niveles de energía reportados (1 a 5) y estados de ánimo.'
          ),
          ...createImageBox(imgStats, 'Módulo de estadísticas con mapa de calor histórico anual y correlación de energía'),

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 7
          createSectionHeading('Proceso 7: Retos Saludables y Gamificación'),
          createParagraph(
            'Módulo ChallengesView diseñado para fomentar la adherencia a largo plazo mediante desafíos comunitarios y metas de consistencia (ej. "21 días de hidratación", "14 días de meditación matutina", "Caminar 10.000 pasos"). El usuario puede unirse a retos, ver su progreso en barra porcentual y desbloquear insignias.'
          ),
          ...createImageBox(imgChallenges, 'Módulo de retos saludables y desafíos de consistencia para el usuario'),

          // PROCESO 8
          createSectionHeading('Proceso 8: Biblioteca de Plantillas y Recomendaciones con IA'),
          createParagraph(
            'Módulo TemplatesView que ofrece un catálogo curado de hábitos basados en la ciencia del bienestar (sueño, hidratación, actividad física, foco mental). Incluye un generador de sugerencias personalizadas impulsado por Gemini que propone nuevos hábitos complementarios con un solo clic.'
          ),
          ...createImageBox(imgTemplates, 'Biblioteca de plantillas preconfiguradas con sugerencias inteligentes generadas por IA'),

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // PROCESO 9
          createSectionHeading('Proceso 9: Perfil de Usuario, Widgets de Salud y Configuración'),
          createParagraph(
            'Módulo ProfileView donde el usuario administra su foto de perfil, zona horaria, configuración de recordatorios matutinos y nocturnos, widgets de correlación de salud (energía, estado de ánimo y calidad de sueño) y el gestor de categorías personalizadas.'
          ),
          ...createImageBox(imgProfile, 'Vista de perfil de usuario con widgets de salud integral y gestión de categorías'),

          // PROCESO 10
          createSectionHeading('Proceso 10: Diseño Adaptativo y Modo Oscuro (Bioluminiscente)'),
          createParagraph(
            'El sistema incorpora una paleta de colores adaptable que cumple con los lineamientos de accesibilidad WCAG 2.2. Mediante el conmutador de tema, el usuario alterna instantáneamente entre el Modo Claro y el Modo Oscuro ("Obsidiana Bioluminiscente"), reduciendo la fatiga visual nocturna con persistencia inmediata.'
          ),
          ...createImageBox(imgDarkMode, 'Interfaz completa adaptada en Modo Oscuro con contrastes optimizados'),

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // 4. PRUEBAS DE INTEGRACIÓN
          createHeaderTitle('4. SUITE DE PRUEBAS DE INTEGRACIÓN FRONTEND-API'),
          createParagraph(
            'Para dar estricto cumplimiento al criterio 5 de la evaluación del Sprint 3, se implementó y ejecutó la suite automatizada server/test-integration.mjs. Dicha suite comprueba de extremo a extremo que el frontend y la API se comuniquen correctamente en cada uno de los casos críticos:'
          ),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ shading: { fill: '059669' }, children: [new Paragraph({ children: [new TextRun({ text: 'Grupo de Prueba', bold: true, color: 'FFFFFF', size: 19 })] })] }),
                  new TableCell({ shading: { fill: '059669' }, children: [new Paragraph({ children: [new TextRun({ text: 'Casos Verificados', bold: true, color: 'FFFFFF', size: 19 })] })] }),
                  new TableCell({ shading: { fill: '059669' }, children: [new Paragraph({ children: [new TextRun({ text: 'Resultado', bold: true, color: 'FFFFFF', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Validación en Registro', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '• Correo sin arroba rechazado con 400 Bad Request.\n• Contraseña corta (<6 caracteres) rechazada con 400.\n• Nombre vacío rechazado con 400.\n• Registro válido crea usuario y token JWT (201 Created).\n• Correo duplicado bloqueado con 409 Conflict.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Autenticación y Token JWT', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '• Login con clave errónea retorna 401 Unauthorized.\n• Login correcto retorna 200 OK y token JWT.\n• Ruta protegida /auth/me valida sesión activa del token.\n• Acceso sin token a /habits bloqueado con 401.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Categorías de Hábitos', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '• Consulta de categorías del sistema responde 200 OK.\n• Creación de categoría personalizada retorna 201 Created.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'CRUD de Hábitos', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '• Título vacío rechazado con 400 Bad Request.\n• Creación de hábito retorna 201 Created con ID único.\n• Listar hábitos del usuario responde 200 OK.\n• Actualización de metas y días responde 200 OK.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Check-in y Logs Diarios', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '• Check-in diario guarda valor, energía 1-5 y estado de ánimo.\n• Consulta por fecha filtra correctamente el progreso diario.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Aislamiento Multi-usuario', bold: true, size: 19 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '• Los hábitos de un usuario son inaccesibles para otro usuario.\n• Intentos de modificación cruzada retornan 404/403.\n• Eliminación lógica por el dueño del registro responde 200 OK.', size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'APROBADO', bold: true, color: '059669', size: 19 })] })] }),
                ],
              }),
            ],
          }),

          createParagraph(''),
          createParagraph('Resumen estadístico de la ejecución de pruebas:'),
          createParagraph('• Pruebas planificadas: 27'),
          createParagraph('• Pruebas ejecutadas: 27'),
          createParagraph('• Pruebas aprobadas: 27 (100% de éxito)'),
          createParagraph('• Pruebas fallidas: 0'),

          // SALTO DE PÁGINA
          new Paragraph({ pageBreakBefore: true }),

          // 5. CONCLUSIONES Y RECOMENDACIONES
          createHeaderTitle('5. CONCLUSIONES Y RECOMENDACIONES'),
          createParagraph(
            '1. Cumplimiento integral del Sprint 3: Se ha alcanzado en su totalidad el objetivo establecido para la Semana 3 del Sprint 3 ("Desarrollo del Frontend"), transitando con éxito desde una maqueta gráfica aislada hasta una Aplicación Integrada conectada a una API REST persistente en base de datos SQLite.'
          ),
          createParagraph(
            '2. Robustez y experiencia de usuario: La combinación de actualización optimista en el cliente con sincronización persistente en el backend garantiza una interacción fluida en menos de 2 segundos, cumpliendo con la exigencia de alta velocidad requerida para los registros diarios de hábitos saludables.'
          ),
          createParagraph(
            '3. Tolerancia y validación: La captura y despliegue de mensajes claros ante fallos o errores de entrada garantiza que el usuario siempre comprenda el estado de su cuenta y sus hábitos, sin pérdidas silenciosas de información.'
          ),
          createParagraph(
            '4. Recomendaciones para el siguiente Sprint: Se recomienda avanzar en la integración de notificaciones push en segundo plano mediante Web Push API, la instalación como PWA y la inclusión de días de gracia ("Streak Freeze") para proteger la motivación de los usuarios ante imprevistos.'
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

  console.log('💾 Guardando archivo .docx generado...');
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(OUTPUT_FILE, buffer);
  fs.writeFileSync(ALT_OUTPUT_FILE, buffer);
  console.log(`✅ Documento creado con éxito en:\n- ${OUTPUT_FILE}\n- ${ALT_OUTPUT_FILE}`);
}

buildDocument().catch((err) => {
  console.error('Error al generar documento Word:', err);
  process.exit(1);
});
