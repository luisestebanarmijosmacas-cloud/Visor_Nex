# Nex SmartLink V1 · candidato independiente

Acortador público de enlaces a modelos autorizados. No modifica index.html, assets/app.js, perfiles, MDT, 3TZ ni las ramas de móvil. El repositorio principal solo contiene un catálogo DEMO; Creator todavía no está en esta rama. La administración se sirve en /admin del Worker y podrá vincularse desde Creator cuando esté disponible.

## Instalación en entorno TEST
Se usa Wrangler como en experimental/3tz. No modificar el Worker R2 existente.
1. Desde smartlink/, ejecutar `npx wrangler d1 create nex-smartlink-test` y copiar el ID en wrangler.toml (verificar cuenta).
2. `npx wrangler d1 migrations apply nex-smartlink-test --local`
3. Crear .dev.vars local con ADMIN_TOKEN aleatorio de al menos 32 caracteres; no subirlo al repositorio. `npx wrangler dev`.
4. `node --test worker.test.mjs` (Node 20+). Abrir /admin y crear alias demo con la URL real del catálogo, p.ej. VIEWER_BASE + ?model=demo. Revisar dominio y ruta exactos antes de publicar.
5. Para pruebas remotas: `npx wrangler d1 migrations apply nex-smartlink-test --remote`, `npx wrangler secret put ADMIN_TOKEN`, `npx wrangler deploy`. No desplegar hasta confirmar base y cuota. Abrir /admin en el workers.dev asignado. No introducir claves en el visor ni en el repositorio.
6. Dominio propio opcional mediante Custom Domains del Worker, previa autorización y DNS. El enlace compartido usa el origen actual del panel.

## V1
Alias únicos y no reutilizables, destino HTTPS limitado a VIEWER_BASE y un único parámetro model, expiración, revocar/reactivar, destino fijo o actualizable, copia, aperturas opcionales agregadas por día UTC/dispositivo. No son usuarios únicos; bots y previsualizadores pueden contar. No se guarda IP ni UA completo en D1. Revisar logs y retención de Cloudflare por separado. La tabla lista hasta 500 enlaces; estadísticas hasta 365 filas. No hay permisos privados: revocar el alias no revoca el URL directo ni R2. Los datos de modelos deben estar autorizados para publicación. Un destino fijo congela solo la URL: revisión técnica exige identificador y archivos inmutables. La ruta no valida que el modelo realmente exista; comprobarlo antes de compartir.

## Siguiente integración
Creator: seleccionar registro, obtener URL de modelo existente, abrir/vincular panel o implementar cliente autenticado (no exponer ADMIN_TOKEN). Mantener adaptador de modelos separado. Para privacidad, implementar autenticación de usuarios y autorización también en Worker de archivos/R2, nunca solo contraseña del alias. QR local, vistas guardadas, revisiones verificables, catálogo dinámico y permisos se implementarán tras inspección de Creator y contrato real del registro. No se han desplegado recursos, ni ejecutado pruebas en Cloudflare.
