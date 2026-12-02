# Doble Eme · hub y overlay de Kick

Sitio de Doble Eme (Kick en vivo, la colección Cromo, encargos y redes) y overlay para OBS. Next.js 16, Vercel.

## Overlay en OBS

Cada escena es una **Fuente → Navegador** de **1920 × 1080**. Marca «Controlar audio desde OBS» para escuchar las alertas.

| Escena | Enlace | Cámaras (posición en OBS) |
|---|---|---|
| Enhebrando (empezamos pronto) | `/overlay/enhebrando?min=5` | — |
| Taller (diseño y confección) | `/overlay/taller` | Mesa: 48,48 · 1344×756 — Cara: 1424,48 · 448×252 |
| Probador (charla) | `/overlay/probador` | Cara: 48,48 · 1344×756 |
| Partida (juego) | `/overlay/partida` | Juego a pantalla completa debajo — Cara: 1440,780 · 448×252 |
| Cambio de hilo (pausa) | `/overlay/cambio-de-hilo` | — |
| Remate (cierre) | `/overlay/remate` | — |

Las cámaras van **debajo** de la fuente del overlay. Sueltos: `/overlay/chat` (448×700) y `/overlay/alertas` (1920×1080). Índice con enlaces: `/overlay`.

Opciones: `?demo=1` (chat y alertas de prueba) · `tema=Texto` · `min=5` o `hasta=20:30` · `chat=0` · `alertas=0` · `sonido=0` · `k=CLAVE` (alertas por la API oficial).

## Cómo llegan chat y alertas

API pública de Kick → `/api/kick/webhook` (firma RSA verificada) → Supabase Realtime → overlay. Chat (`chat.message.sent`), seguidores, suscripciones, regalos y KICKs llegan por ahí. Se activa al poner `?k=OVERLAY_KEY` en los enlaces de OBS. Sin eso, el overlay solo muestra el modo `?demo=1`.

El socket no oficial de Kick dejó de aceptar la llave conocida en 2026. Queda como respaldo opcional con `NEXT_PUBLIC_KICK_PUSHER_KEY` y `NEXT_PUBLIC_KICK_PUSHER_CLUSTER`.

### Activar la API oficial (una vez)

1. Crear una app en kick.com/settings/developer. Activar webhooks con la URL `https://TU-DOMINIO/api/kick/webhook`.
2. Crear un proyecto de Supabase y copiar la URL, la publishable key y la secret key.
3. En Vercel, variables de `.env.example`. Redesplegar.
4. Abrir `https://TU-DOMINIO/api/kick/setup?clave=OVERLAY_KEY&accion=suscribir` para suscribir los eventos del canal.

La pastilla «En vivo» del sitio usa `/api/kick/status` (token de app, sin login de Doble Eme).

## Desarrollo

```bash
npm install
npm run dev
```
