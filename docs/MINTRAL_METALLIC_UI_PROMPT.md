# Prompt maestro — Mintral / Interfaz metalúrgica

Rediseña integralmente Mintral, una plataforma profesional para elaborar presupuestos, analizar licitaciones, controlar cronogramas y estimar riesgos en proyectos mineros chilenos. La audiencia son estimadores, jefaturas de operaciones y administradores que trabajan durante horas con datos densos. La interfaz debe ayudarles a detectar estado, costo, desviación y próxima acción sin esfuerzo.

## Dirección visual

Construye una cabina de control inspirada en materiales reales de faena: magnetita mate, acero cepillado, cobre expuesto, pátina mineral y luz fría de instrumentación. Debe sentirse precisa, robusta y costosa; nunca futurista de videojuego, cromada en exceso ni como un dashboard SaaS genérico.

### Tokens de color

- Magnetita — `#090D0F`: fondo profundo, sin negro absoluto.
- Gunmetal — `#131A1E`: superficies principales.
- Acero — `#B8C2C7`: texto y bordes luminosos.
- Cobre — `#C8753D`: acción principal y estados destacados.
- Pátina — `#3F8C87`: éxito, continuidad y datos positivos.
- Instrumentación — `#4D91B3`: series, foco secundario y enlaces técnicos.

### Tipografía

- Titulares: Barlow Condensed 600/700, estrecha e industrial, usada con moderación.
- Interfaz y lectura: Manrope Variable 400–700.
- Cifras, códigos y fechas: IBM Plex Mono 400/500.

### Layout

La navegación lateral funciona como un riel de instrumentos; el contenido se apoya sobre una mesa de trabajo de magnetita con ancho controlado. Las páginas de datos priorizan tablas amplias y paneles compactos. Los formularios se agrupan por decisión, no por decoración.

```text
┌─ RIEL ─────────┬─ ESTADO / RUTA / CUENTA ─────────────────────────┐
│ MARCA          ├───────────────────────────────────────────────────┤
│ Operación      │  VETA / TÍTULO / ACCIONES                        │
│ Costos         │  ┌──────────┬──────────┬──────────┐               │
│ Planificación  │  │ control  │ control  │ control  │               │
│ Inteligencia   │  └──────────┴──────────┴──────────┘               │
│                │  ┌────────────────────┬────────────┐               │
│ Configuración  │  │ trabajo principal │ evidencia  │               │
└────────────────┴──┴────────────────────┴────────────┴───────────────┘
```

En móvil, conserva una barra inferior de cinco acciones y presenta el resto en una bandeja de herramientas; no reduzcas tablas hasta volverlas ilegibles, permite desplazamiento horizontal con encabezados claros.

### Firma visual

La “veta de mineral” es una banda diagonal sutil de cobre, acero y pátina que aparece una sola vez en el fondo de cada página o hero. Evoca el corte de un testigo geológico. Se acompaña de una textura de acero cepillado hecha con gradientes CSS de bajo contraste. Esta es la única licencia expresiva fuerte; el resto debe ser sobrio.

### Componentes

- Paneles: bordes de acero con luz superior, radio contenido de 10–14 px y sombra profunda.
- Botón primario: placa de cobre con texto magnetita, bisel fino y desplazamiento de 1 px al presionar.
- Inputs: cavidad oscura, borde técnico y foco cobre claramente visible.
- Tablas: encabezado de instrumentación, cifras monoespaciadas, filas legibles y hover de acero.
- Estados: combinan texto, forma y color; nunca dependen solo del color.
- Vacíos y errores: explican qué falta y cuál es la próxima acción.
- Gráficos: cobre, pátina, azul y acero; cuadrícula tenue.

### Movimiento y accesibilidad

Usa una sola entrada orquestada de 240–360 ms para página y paneles. Los hovers deben sentirse mecánicos y cortos. Respeta `prefers-reduced-motion`, foco visible, contraste WCAG AA, navegación con teclado y tamaños táctiles mínimos de 44 px en móvil.

### Restricciones

- No usar brillos cromados exagerados, glassmorphism generalizado, neón, degradados púrpura/azul genéricos ni tarjetas flotantes sin jerarquía.
- No inventar métricas ni contenido demo.
- Mantener intacta toda la funcionalidad, permisos, consultas y flujos existentes.
- Diseñar estados de carga, error, vacío, escritorio y móvil.

## Criterio de aceptación

Todas las rutas comparten la misma identidad; login, navegación, dashboard, tablas, formularios, diálogos, gráficos y configuración se sienten parte del mismo instrumento. La interfaz es distintiva de minería y presupuesto, no intercambiable con una fintech o un CRM.
