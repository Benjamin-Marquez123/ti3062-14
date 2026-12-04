# Sistema de gestión del proyecto · TI3062-14

Aplicación web que reemplaza el informe tradicional del Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes (TI3062).
Registra la planificación, la problemática y los requerimientos, el análisis cloud, los controles NIST SP 800-53 Rev. 5, la bitácora de
implementación, las evidencias, las pruebas, los hallazgos y la evaluación final, y **genera el documento técnico en PDF a partir de esos datos**.

- **Autor:** Benjamin Alejandro Márquez Duque · N° de lista 14 · Sede La Serena
- **URL publicada:** https://ti3062-14.pages.dev
- **Repositorio:** https://github.com/Benjamin-Marquez123/ti3062-14
- **Datos del proyecto:** [`data/proyecto-14.json`](data/proyecto-14.json)

## Instrucciones de uso
1. Abre la URL publicada. La primera vez se cargan los datos de `data/proyecto-14.json`; después todo se guarda automáticamente en el navegador (IndexedDB).
2. Completa cada sección desde el menú lateral. El **Resumen** calcula los indicadores y lista lo que falta frente a la pauta.
3. **Controles NIST:** arrastra controles del catálogo a “Controles aplicados” (o márcalos y usa “Añadir seleccionados”) y describe el riesgo y el punto de aplicación.
4. **Análisis cloud:** registra los precios de la calculadora oficial de cada proveedor; el costo mensual se calcula solo.
5. **Bitácora, pruebas y hallazgos:** adjunta capturas como evidencia (sin llaves privadas, secretos MFA, códigos QR ni códigos de emergencia).
6. **Documento y datos:** “Vista previa” o “Descargar PDF”. “Exportar JSON” descarga `proyecto-14.json`; “Importar JSON” restaura el proyecto completo.

## Flujo de trabajo con el repositorio
1. Trabaja en el sitio y exporta el JSON al terminar cada sesión.
2. Reemplaza `data/proyecto-14.json` en el repositorio y haz commit (un commit por sesión de trabajo, con un mensaje que diga qué se agregó).
3. Cloudflare Pages publica automáticamente cada `push` a `main`.

## Estructura
```
index.html            Página principal
css/styles.css        Estilos
js/core.js            Estado, almacenamiento en el navegador, importar/exportar JSON
js/schema.js          Campos y columnas de cada sección
js/dash.js            Indicadores del resumen y verificación frente a la pauta
js/ui.js              Tablas, formularios, cloud, selector NIST, evidencias
js/pdf.js             Generador del documento técnico (PDF)
js/main.js            Arranque y eventos
data/proyecto-14.json Datos del proyecto
data/nist-catalogo.json Catálogo de controles NIST con descripciones
vendor/pdf-lib.min.js Librería pdf-lib (MIT), incluida localmente
```

## Despliegue en Cloudflare Pages
Sin paso de compilación: el sitio es estático.
- **Con Git:** Workers & Pages → Create → Pages → Connect to Git → repositorio `ti3062-14` → nombre del proyecto `ti3062-14`,
  framework “None”, comando de compilación vacío y directorio de salida `/` → Save and Deploy.
- **Subida directa:** Workers & Pages → Create → Pages → Upload assets → nombre `ti3062-14` → arrastra la carpeta del proyecto.
- **Línea de comandos:** `npx wrangler pages deploy . --project-name ti3062-14`
