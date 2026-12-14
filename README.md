# Galactic Ace: 50 Levels

Shooter espacial 2D tipo arcade desarrollado con React, TypeScript y Canvas. El juego tiene 50 niveles, enemigos con patrones diferenciados, jefes, mejoras, estadísticas locales y controles para escritorio y móvil.

## Cómo jugar

- **Mover:** WASD o flechas. En móvil, usa los controles táctiles o arrastra la nave.
- **Disparar:** mantén pulsado el botón izquierdo del ratón o el botón FUEGO en móvil.
- **Apuntar:** mueve el cursor para dirigir los proyectiles.
- **Bomba:** barra espaciadora.
- **Pausa:** tecla P o Escape, o el botón PAUSA.

## Funcionalidades

- 50 niveles con dificultad progresiva y jefes en cada décimo nivel.
- Tres arquetipos de enemigos: básicos, rápidos y resistentes/perseguidores.
- Colisiones de proyectiles, nave, enemigos y puntos débiles de jefes.
- Vidas, invulnerabilidad temporal, bombas y mejoras de arma.
- Power-ups de arma, bomba y vida.
- Menú, instrucciones, configuración, pausa, Game Over y victoria.
- Efectos visuales, música y sonidos sintetizados con Web Audio API; se pueden activar por separado.
- Récords, historial de las diez mejores partidas y estadísticas guardadas en localStorage.
- Controles táctiles y diseño adaptable.

## Arquitectura

```text
src/
  components/Game.tsx       Coordinación de partida, render Canvas, HUD y eventos
  game/
    types.ts                Tipos del dominio y estado del HUD\n    gameManager.ts          Ciclo de vida, estado inicial y pausa
    progression.ts          Reglas de vida y dificultad por nivel
    enemyFactory.ts         Creación de enemigos según arquetipo
    bulletController.ts     Creación y actualización de proyectiles\n    bossController.ts       Movimiento, fases y ataques de jefes
    collisionController.ts Detección geométrica y puntos débiles
    audio.ts                Efectos y música con Web Audio API
    storage.ts              Persistencia de récords y preferencias
```

## Desarrollo y validación

Instala dependencias con `bun install` (o `npm install`) y ejecuta:

- `npm run dev`: servidor local.
- `npm run test`: pruebas unitarias.
- `npm run lint`: análisis estático.
- `npm run build`: compilación de producción.

Los récords y preferencias se guardan localmente en el navegador; no se sincronizan entre dispositivos.
