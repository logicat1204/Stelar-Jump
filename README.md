# 🍄 Salto Estelar — Aventura de 10 niveles

Un plataformas 2D estilo Mario Bros. hecho **solo con HTML, CSS y JavaScript**, sin
imágenes, fuentes ni librerías externas: todo el apartado gráfico se dibuja con
primitivas de `<canvas>` y el sonido se genera con la Web Audio API.

## ▶️ Cómo jugar

Abre `index.html` con doble clic en tu navegador. También puedes servirlo en local:

```bash
# desde la carpeta salto-estelar
python -m http.server 8123     # o  npx serve .
# luego abre http://localhost:8123
```

En la pantalla de título elige nivel en la rejilla. Los niveles se desbloquean al
completarlos (el progreso se guarda en `localStorage`) y hay un botón
**“🔓 Desbloquear todo”** para saltar directo a cualquiera.

## 🎮 Controles

| Acción | Teclado | Táctil |
| --- | --- | --- |
| Moverse | `←` `→` o `A` `D` | ◀ ▶ |
| Saltar | `Espacio`, `↑`, `W` o `Z` | ▲ |
| Correr | `Shift` | RUN |
| **Usar poder** | `X`, `J` o `Ctrl` | PODER |
| Pausa | `P` o `Esc` | — |
| Silenciar | `M` | botón 🔊 |

> El botón **PODER** solo sirve mientras tengas una habilidad activa (la franja
> superior lo indica, p. ej. `GRANDE · RAYO`).

## 🧩 Mecánicas

- **Salto alto tipo Mario**: el impulso base es de ~190 px y crece con la velocidad
  horizontal. Mantener pulsado el botón salta más alto (si lo sueltas, el salto se corta).
  Hay *coyote time* y *buffer* de salto para que el control sea agradable.
- **Bloques `?`**: golpéalos con la cabeza para que suelten una moneda, un **hongo**, un
  **corazón** (1 vida extra) o uno de los **4 poderes** (ver más abajo). Los bloques ya
  usados quedan vacíos. En cada nivel hay **4 bloques `?` garantizados** con un poder
  distinto.
- **Hongo 🍄 = escudo**: te hace **grande** y te da **una vida de escudo**. Si te tocan
  estando grande, encoges y quedas invulnerable 1,8 s; si te tocan siendo pequeño, pierdes
  una vida.
- **Pisotón**: salta sobre la cabeza de un enemigo para eliminarlo. Al pisar recuperas
  el salto (puedes volver a saltar en el aire) y tienes un instante de gracia sin daño.
- **Monedas**: 100 monedas = 1 vida extra.
- **Puntos de control**: hay dos por nivel (34 % y 68 % del recorrido); si mueres,
  reapareces en el último alcanzado.
- **Bandera**: al final de cada nivel (excepto el 10) hay un mástil; tócalo para completar
  el nivel.

## ⚡ Poderes

Recoger un poder **te hace grande** (igual que el hongo) y además te equipa una
**habilidad especial** que se mantiene hasta que te hagan daño o mueras. Se activan con
la tecla `X` (o el botón táctil `PODER`), salvo las que son pasivas.

| Poder | Color | Cómo se usa |
| --- | --- | --- |
| **Rayo** ⚡ | Negro y amarillo | `X`: lanza una **onda de choque** a tu alrededor que arrasa a los enemigos cercanos en un radio grande (reutilizable cada ~1 s). |
| **Vuelo** 🪽 | Azul claro | **Aletear** en el aire manteniendo pulsado el botón de salto (estilo *Flappy Bird*); te permite remontar poco a poco. |
| **Súper salto** 🦘 | Verde | **Doble salto**: vuelve a pulsar salto en el aire para ganar unos 150 px de altura extra. |
| **Bola de fuego** 🔥 | Naranja | `X`: **dispara bolas de fuego** hacia delante; matan de un golpe y atraviesan el escenario. |

## 👾 Enemigos

| Enemigo | Aspecto | Comportamiento | Cómo se elimina |
| --- | --- | --- | --- |
| **Básico** (`goomba`) | Marrón, lento | Camina y da media vuelta en bordes y paredes | 1 pisotón |
| **Corredor** (`runner`) | Naranja, rápido | Corre al doble de velocidad | **2 pisotones**: al primero queda aturdido y acelera |
| **Lanzallamas** (`thrower`) | Oscuro con fuego | Te lanza **bolas de fuego** desde ≤ 600 px; las bolas se pueden pisar | 1 pisotón |
| **Onda** (`onda`) | Morado con núcleo blanco | Cada **5 s** emite una **onda expansiva mediana** que **paraliza** al jugador si está en el suelo (sáltala para esquivarla) | 1 pisotón (o el rayo) |
| **Bomba** (`bomber`) | Rojo con mecha | Si entras en su rango activa el **modo explosión**: cuenta atrás de **3 s** y **acelera mucho** para alcanzarte; al estallar hace un daño en área | 1 pisotón **antes** de que estalle |
| **Volador** (`volador`) | Azul con alas | **Vuela** y se **lanza en picado** en barrido al acercarte | 1 pisotón |
| **Saltarín** (`saltarin`) | Verde | Da **saltos rápidos hacia arriba** y avanza a brincos | 1 pisotón |
| **Clon** (`clon`) | Cian | Se **clona cada 6 s** creando un duplicado (los clones no vuelven a clonarse) | 1 pisotón por cada uno |

Los enemigos patrullan una zona acotada alrededor de su punto de aparición, así que
nunca se plantan justo delante de un precipicio. El rayo, las bolas de fuego del jugador
y las explosiones de la bomba eliminan al instante a casi todos ellos.

## 👑 Nivel 10 — Castillo del Rey Sombra

Es una **arena de jefe** (sin bandera). El Rey Sombra tiene 3 puntos de vida y tres
acciones:

1. **Embestir**: se queda quieto un instante (aviso) y luego carga a gran velocidad
   durante 1,5 s. Sáltala.
2. **Hacerse gigante**: durante **3 segundos** crece, es más rápido y **no se le puede
   pisar**; tocar su cuerpo hace daño (en cambio, rebotar sobre su cabeza es inofensivo).
3. **Recargar**: al terminar la transformación entran **30 segundos** de recarga antes
   de volver a hacerse gigante.

Además, mientras camina alterna acercarse y **retroceder** por intervalos, y si te le
pegas demasiado se aparta. Para dañarlo, písale la cabeza cuando **no** esté gigante.

## 🗺️ Los 10 niveles

| # | Nombre | Tema | Ancho | Enemigos (total) |
| --- | --- | --- | --- | --- |
| 1 | Pradera Verde | pradera | 40 000 px | 24 básicos |
| 2 | Colinas Soleadas | pradera | 42 816 px | 29: + corredores + **ondas** |
| 3 | Desierto Ardiente | desierto | 45 600 px | 36: + lanzallamas + **bombas** |
| 4 | Cuevas Azules | cueva | 48 416 px | 44: + **voladores** |
| 5 | Bosque Helado | nieve | 51 200 px | 52: + **saltarines** |
| 6 | Selva Profunda | selva | 54 016 px | 59: + **clones** |
| 7 | Costa Coral | playa | 56 800 px | 62: ya aparecen todos los tipos |
| 8 | Volcán Rugiente | volcán | 59 616 px | 67: todos los tipos |
| 9 | Reino de las Nubes | cielo | 62 400 px | 70: todos los tipos |
| 10 | Castillo del Rey Sombra | castillo | 3 616 px | 👑 jefe |

Cada nivel se genera de forma **procedural pero determinista** (semilla fija por nivel),
de modo que el escenario es idéntico al reintentar. La dificultad sube poco a poco: más
enemigos, más corredores y lanzallamas, y **un tipo de enemigo nuevo por nivel** (ondas,
bombas, voladores, saltarines y clones), además de algún que otro precipicio.

## 📁 Estructura

```
salto-estelar/
├── index.html          # estructura, HUD, pantallas y controles táctiles
├── style.css           # estilo retro y diseño adaptable (16:9)
└── js/
    ├── core.js         # constantes, física, temas, generador de niveles y utilidades
    ├── entities.js     # jugador, enemigos (clásicos y nuevos), poderes, ítems, partículas y jefe
    ├── world.js        # baldosas, colisiones, bloques, puntos de control y bandera
    ├── game.js         # estados del juego, pantallas, HUD y bucle principal
    └── render.js       # todo el dibujado en canvas
```

Los módulos se cargan como `<script>` clásicos en ese orden, así que comparten el
ámbito global (por eso `Game`, `Input`, `TILE`, etc. se ven entre archivos).

> Nota: hicimos una prueba automática (bot) que recorre los 10 niveles de principio a
> fin; los completa todos con apenas unas pocas muertes sueltas.
