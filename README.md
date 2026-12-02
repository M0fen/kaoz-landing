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

Opciones: `?demo=1` (chat y alertas de prueba) · `tema=Texto` · `min=5` o `hasta=20:30` · `chat=0` · `alertas=0` · `sonido=0` · `sb=127.0.0.1:8080` (Streamer.bot) · `sbclave=` · `k=CLAVE` (solo API oficial).

## Cómo llegan chat y alertas

**Streamer.bot (gratis, recomendado).** Corre en el mismo PC de OBS, se conecta a Kick con su integración oficial y reenvía chat, seguidores, suscripciones, regalos y KICKs por su servidor WebSocket local. El overlay se conecta solo a `ws://127.0.0.1:8080/` y reintenta cada 5 s.

1. Descargar Streamer.bot 1.0 o superior (streamer.bot) y abrirlo.
2. Platforms → Kick: conectar la cuenta de Doble Eme.
3. Servers/Clients → WebSocket Server: dirección 127.0.0.1, puerto 8080, marcar «Auto Start» y «Start Server».
4. Listo: los enlaces de OBS no necesitan nada más. Otro puerto: `&sb=127.0.0.1:PUERTO`. Con contraseña en Streamer.bot: `&sbclave=CONTRASEÑA`.

**API oficial de Kick + Supabase (opcional, sin apps locales).** `/api/kick/webhook` (firma RSA verificada) → Supabase Realtime → overlay, activado con `?k=OVERLAY_KEY`. Pasos en «Activar la API oficial».

El socket no oficial de Kick dejó de aceptar la llave conocida en 2026. Queda como respaldo opcional con `NEXT_PUBLIC_KICK_PUSHER_KEY` y `NEXT_PUBLIC_KICK_PUSHER_CLUSTER`.

### Activar la API oficial (opcional)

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
