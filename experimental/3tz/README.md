# NEX Tile Stream Engine · V0.1 experimental
Visor_Nex / by LEAM

## Objetivo
Compatibilidad con 3TZ sin modificar CesiumJS 1.138 ni los modelos actuales. El Worker ofrece al visor una URL de tileset.json virtual; los URIs relativos de la geometría y texturas se conservan. No convierte coordenadas ni genera teselas.

## Piloto aislado
No desplegar sobre visor-nex-api-test ni modificar main. El repositorio es público; usar exclusivamente un modelo sintético sin información confidencial. CORS no es autenticación. La V0.1 expone únicamente un objeto R2 fijo configurado por el operador. No hay autenticación, subida, catálogo administrativo, comparación ni exportación en esta fase.

## Preparación
1. Crear un bucket R2 dedicado y privado llamado visor-nex-3tz-pilot (no habilitar r2.dev ni dominio público del bucket). No reutilizar buckets de producción.
2. Exportar un modelo pequeño a 3TZ conforme a la especificación. Si el origen es 3D Tiles, usar una herramienta de empaquetado 3TZ compatible; un ZIP renombrado no sirve. tileset.json en raíz, referencias relativas internas, índice @3dtilesIndex1@ final sin compresión. Para el piloto, elegir STORE o DEFLATE; Zstandard no se admite.
3. Cargar el archivo como pilot/demo-v001.3tz mediante R2. Para objetos grandes utilizar carga multipart (S3 compatible); no enviarlos completos al Worker.
4. Crear un Worker separado usando worker.mjs, con compatibilidad nodejs_compat y binding R2 NEX_3TZ_BUCKET. Configurar las variables de wrangler.toml. Mantener NEX_3TZ_ENABLED=false hasta revisar los permisos y el archivo de prueba. Se puede configurar desde el panel de Cloudflare; para desplegar con Wrangler desde esta carpeta, usar npx wrangler deploy (Node.js requerido solo en ese método).
5. Ejecutar las pruebas locales con Node.js 22+ desde la carpeta experimental/3tz: node --test worker.test.mjs.
6. Habilitar NEX_3TZ_ENABLED=true solo para un modelo público sintético. Abrir https://<worker>.workers.dev/3tz/pilot/tileset.json y comprobar el JSON.
7. En Visor_Nex, pegar esa URL en el formulario existente «Abrir URL». No requiere cambiar index.html.
8. Verificar en navegador: navegación, zoom, texturas, herramientas de medición, comportamiento móvil, solicitudes y memoria. Comparar el mismo modelo suelto y empaquetado (primer render, tiempo de navegación, bytes, operaciones R2 y errores).
9. Para detener el piloto, poner NEX_3TZ_ENABLED=false. No fusionar esta rama hasta aprobar las pruebas de integración.

## Diseño
- Lectura de directorio final ZIP/ZIP64, índice MD5 y búsqueda binaria.
- R2 GET por offset/length; ETag condicional durante cada lectura; índice acotado en memoria por isolate.
- Rutas /3tz/pilot/<ruta interna>; una sola clave R2 elegida por configuración; sin acceso a otros objetos ni al índice como recurso HTTP.
- STORE (stream directo) y DEFLATE (descompresión incremental con límite de tamaño).
- Límite experimental del índice: 12 MiB (~524.288 entradas); miembro máximo: 32 MiB. No es límite del tamaño total del 3TZ. ZIP64 de archivo completo compatible por diseño; entradas individuales ZIP64 y Zstandard rechazadas explícitamente.
- Sin caché HTTP persistente durante pruebas; el índice se reutiliza por ETag. Las operaciones R2 pueden aumentar: medir antes de producción.
- No verificación CRC32 del contenido ni validador integral de referencias; utilizar paquetes de confianza y validados. No asumir que empaquetar mejora el rendimiento.

## Criterios de aceptación antes de producción
- Mismo encuadre, geometría, texturas y coordenadas que el modelo original (comparar sobre idéntico LOD).
- Cada solicitud recupera únicamente un recurso, no el archivo completo; revisar logs R2.
- Prueba de >4 GiB total con ZIP64, modelos reales, Safari/Android, pérdida de conexión y reintentos; validar latencias y presupuesto.
- Revisar autorización por proyecto, URLs versionadas, caché, limitación de tráfico, control de costos y publicación segura. No usar datos empresariales hasta implementar controles de acceso reales.
- Fase siguiente: catálogo NEX Model Manager y registro de modelos 3TZ/3D Tiles; administración separada y privada.

## Referencias
- https://github.com/Maxar-Public/3tz-specification/blob/main/Specification.md
- https://developers.cloudflare.com/r2/api/workers/workers-api-reference/
