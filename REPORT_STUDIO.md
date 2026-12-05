# Visor_Nex Report Studio V1 — prueba de integración

## Abrir
Desde el visor, con un modelo cargado, pulse **Report Studio**. No se suben los documentos ni se modifican objetos R2. Los resultados importados son instantáneas del modelo activo. Para cambiar de cámara, vuelva al visor, encuadre, abra el editor de nuevo, seleccione una ventana y capture.

## Motores
- Composición SVG en milímetros: A1 841×594, A3 420×297, A4 210×297. Doce nombres de plantilla; las familias comparten distribuciones base. Páginas múltiples, desplazamiento, redimensionado, orden, duplicación, deshacer/rehacer.
- Cajetín editable: institución, proyecto, título, código, fecha, revisión, autor, CRS y nota. Las fotografías PNG/JPEG pueden utilizarse como logos; no incluye logos institucionales nuevos.
- Ventanas con captura PNG del canvas Cesium, sin modificar cámara ni teselas. Vista fija, no viewport vivo. La resolución es la del canvas y el LOD disponible. No se garantiza 300 DPI ni se implementa captura por mosaicos.
- Escala gráfica calculada por ventana ortográfica de planta (aproximada), o calibración manual explícita. Perspectiva sin escala. La reducción A1→A3 es uniforme, 420/841, y ajusta denominador aproximado. Imprimir a tamaño real, márgenes cero y sin encabezados del navegador.
- Perfiles SVG de muestras reales, distancia horizontal y altura elipsoidal; no interpolar huecos. Escalas de ejes independientes. Coordenadas UTM/WGS84/ECEF, mediciones finalizadas y cotas desde GeoTools. Tablas editables y CSV. Las cotas y norte manuales son símbolos de papel, no mediciones del modelo.
- Exportación SVG por página, PDF por diálogo de impresión del navegador (Guardar como PDF), CSV de tabla, JSON editable con capturas embebidas. Gestión de revisiones por campo y archivos locales, no repositorio de revisiones.
- Sin carga de documentos en R2, sin envío de información adicional a analítica. El proyecto JSON contiene imágenes y datos técnicos: protegerlo.

## Prueba de aceptación (pendiente en navegador real)
1. Abrir modelo demo. Verificar que la navegación y todas las herramientas anteriores siguen funcionando.
2. Abrir Report Studio, crear A1, seleccionar vista principal; capturar planta ortográfica. Verificar imagen, escala gráfica y LOD.
3. Volver al visor y seleccionar ISO, capturar segunda ventana: debe mostrar SIN ESCALA. Comprobar arrastre y tamaño en mm.
4. Generar perfil y medición finalizada, coordenadas y cotas; importar por separado. Comparar valores y huecos con los CSV originales. Verificar tablas largas: ampliar o exportar CSV.
5. Crear A3 y A4, añadir páginas, imágenes, texto, figuras; probar deshacer/rehacer y capas.
6. Guardar JSON, cerrar/reabrir, importar y verificar que no se pierdan datos. Exportar SVG y CSV.
7. Imprimir A1 original y A3 reducido. Medir la barra impresa con regla; confirmar formato físico, escala y ausencia de páginas extra. Probar A4 multipágina.
8. Verificar con consola que no existan errores JS ni solicitudes nuevas con datos del documento.
9. Probar en Chrome/Edge y con GPU real. Si hay errores, no fusionar.

## Pendiente de siguientes versiones
Ventanas dinámicas vinculadas a cámaras/capas por proyecto; dibujo de polígonos libres, alineación automática, cuadrícula UTM real, escalas técnicas objetivo con encuadre, perfiles a escala fija, plantilla de cajetín avanzada, captura alta resolución por bloques, PDF directo, DXF/GeoPDF, permisos Creator Studio y control de revisiones persistente en backend. El visor demo público no proporciona autorización de exportación empresarial. No usar datos confidenciales en el demo.

No sustituye CAD ni MDT validado. No certifica precisión. Se comprobó sintaxis JavaScript de los archivos modificados; falta prueba de ejecución y salida impresa.

## V1.1 — marco y cajetín técnico A1/A3
- Marco doble vectorial, referencias 1–12 y A–H y marcas centrales. Cajetín inferior derecho: A1 180×240 mm; A3 90×120 mm. Inspirado en el plano suministrado, sin incorporar sus datos ni archivo PDF al repositorio.
- Revisiones (4 filas visibles incluida la actual), referencias (3 filas), institución, dependencia, proyecto, fase, sector, título, responsables, fecha, código, hoja y revisión. Logo PNG/JPEG opcional y local, embebido en el JSON.
- Los elementos A1/A3 se limitan a la zona gráfica izquierda para evitar invadir el cajetín; al cargar un JSON anterior se reencuadran proporcionalmente. A4 conserva su presentación previa.
- Pruebas: sintaxis JS, generación SVG estructural mediante DOM simulado, dimensiones, límites de plantillas predeterminadas y lectura/escritura JSON A1/A3/A4. Falta prueba visual en navegador e impresión física. No fusionado en main.
