# Reverie Studio: arquitectura agentica nativa

## Objetivo

Convertir la interfaz existente en una aplicación Tauri sin arriesgar las conversaciones guardadas y hacer que todo acceso local atraviese un broker nativo con una política explícita por conversación.

## Modos de permisos

| Modo | Filesystem | Procesos | Red | Aprobaciones |
| --- | --- | --- | --- | --- |
| Solo chat | Sin acceso | Sin acceso | Sin acceso | No aplica |
| Solo lectura | Lectura del workspace | Sin acceso | Sin acceso | Solo escalaciones |
| Agente | Lectura y escritura del workspace | Confinados al workspace | Solo tras aprobación | Según riesgo |
| Full access | Acceso completo | Sin sandbox | Acceso completo | Nunca |

`Full access` es deliberadamente irrestricto: el broker ejecuta con los permisos del proceso de la aplicación. Los demás modos se validan en Rust y no dependen de controles visuales del frontend.

## Fronteras de confianza

1. La WebView selecciona y muestra la política solicitada.
2. El broker Rust persiste la política efectiva por `conversationId`.
3. Cada comando de filesystem o procesos consulta de nuevo el broker.
4. En Linux, el modo Agente ejecuta procesos con Bubblewrap, monta el workspace como única zona escribible y mantiene la red aislada salvo aprobación explícita.
5. La salida HTML del modelo se sanitiza antes de insertarse en el DOM para evitar que contenido generado alcance el IPC nativo.

## IPC nativo disponible

- `get_permission_policy`
- `set_permission_policy`
- `set_conversation_workspace`
- `list_agent_directory`
- `read_agent_text_file`
- `write_agent_text_file`
- `run_agent_command`

Las escrituras se realizan mediante archivo temporal, `sync_all` y reemplazo final. Las lecturas y salidas de procesos tienen límites, y los procesos cuentan con timeout y cancelación al descartar el comando.

## Circuito funcional actual

Cuando Studio se ejecuta dentro de Tauri y el modelo seleccionado es Gemini, la interfaz declara al modelo únicamente las herramientas compatibles con el modo activo. Los `functionCall` pasan por el broker Rust y sus resultados vuelven a Gemini como `functionResponse` hasta obtener una respuesta final.

- Solo chat no declara herramientas.
- Solo lectura declara listado y lectura.
- Agente y Full access declaran listado, lectura, escritura y comandos.
- El ciclo tiene un máximo de ocho pasos.
- La interfaz muestra cada operación y su estado sin guardar contenidos completos de archivos en la tarjeta visual.
- Las respuestas de tools y los argumentos de escritura se recortan antes de persistirlos o reenviarlos al modelo.
- Los modelos Gemma mantienen el chat y los adjuntos, pero no reciben estas herramientas nativas; una instalación nueva usa `gemini-2.5-flash` por defecto.

## Persistencia

- Los chats existentes continúan en IndexedDB sin cambio de esquema ni migración destructiva.
- El modo se guarda como metadato aditivo de cada conversación y de cada mensaje.
- Los chats nuevos heredan un modo predeterminado configurable.
- La política nativa se guarda de forma atómica en el directorio privado de datos de Tauri.
- Exportaciones, importaciones y revisiones existentes conservan el nuevo metadato automáticamente.

## Trabajo opcional posterior

1. Migrar chats y adjuntos desde el respaldo de Studio hacia SQLite mediante importación verificada.
2. Añadir una vista de diffs y una cola avanzada de aprobaciones; la versión actual solo solicita aprobación explícita cuando un comando en modo Agente pide red.
3. Mover la API key a Stronghold o al keychain del sistema.
4. Añadir sandboxes equivalentes para macOS y Windows antes de habilitar el modo Agente en esas plataformas; `Full access` puede seguir funcionando de forma directa.
5. Firmar binarios y actualizaciones antes de distribuir la aplicación.
