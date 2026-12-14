# Arquitectura de Galactic Ace

## Objetivo
Separar reglas de dominio, creación de entidades, colisiones, proyectiles, audio y persistencia para reducir responsabilidades dentro de la interfaz.

## Componentes
- **Game.tsx:** coordina Canvas, entradas, HUD, audio y transiciones de pantalla.
- **GameManager:** inicializa el estado, reinicia partidas y administra pausa/reanudación.
- **bossController.ts:** crea jefes, actualiza su movimiento y genera patrones de ataque por fases.
- **types.ts:** contratos compartidos para el estado, enemigos, proyectiles, drops, estadísticas y preferencias.
- **progression.ts:** fórmulas puras de vida de enemigos y jefes.
- **enemyFactory.ts:** genera enemigos y define vida, velocidad, daño y puntuación por arquetipo.
- **bulletController.ts:** construye patrones de disparo configurables y actualiza la posición de proyectiles.
- **collisionController.ts:** centraliza intersecciones circulares y validación del punto débil del jefe.
- **audio.ts:** sintetiza música y efectos, con controles independientes.
- **storage.ts:** lee y escribe historial de partidas y configuración mediante localStorage.

## Flujo
```mermaid
flowchart TD
  UI[Game.tsx: Canvas + HUD + entradas] --> GM[GameManager]
  UI --> EF[EnemyFactory]
  UI --> BO[BossController]
  UI --> BC[BulletController]
  UI --> CC[CollisionController]
  UI --> PR[Progression]
  UI --> AU[GameAudio]
  UI --> ST[Storage]
  TY[Tipos del dominio] --> EF
  TY --> BC
  TY --> ST
```

## Persistencia
Se conservan las diez mejores partidas con fecha, puntos, nivel alcanzado, bajas y duración. También se conservan las preferencias de audio y controles táctiles. La información permanece en el navegador actual y puede borrarse al limpiar sus datos.

## Validación
Las reglas de progresión se prueban con Vitest. Antes de declarar una versión como validada en producción, ejecutar `npm run test`, `npm run lint` y `npm run build`, además de probar manualmente teclado, ratón, móvil, pausa, jefes, derrota, victoria y recarga del navegador.
