# Gaby Club: web + ruleta

- `/`        página institucional (hero, slider de promos, cómo funciona, mapa + contacto, redes)
- `/ruleta`  la ruleta
- `/io`      panel del dueño (contraseña). Abre en Página y Negocio
- `/compras` Club de Compras (tarjeta virtual, compras y premios por cantidad de compras)

Stack: HTML estático (`public/`) + funciones serverless (`api/`) + MongoDB externo. Sin build.

## Correr local
1. Completá `MONGODB_URI` en `.env`
2. `npm install`
3. `npm run dev` y abrí http://localhost:3000

## Subir a Vercel
1. Subí la carpeta a GitHub (el `.env` no se sube) o usá la CLI de Vercel
2. En Vercel: Settings > Environment Variables, cargá `MONGODB_URI`, `MONGODB_DB`, `ADMIN_PASSWORD_HASH` (solo la parte `scrypt$...`), `SESSION_SECRET` (32+ caracteres). En producción sin base de datos la app falla a propósito y el panel avisa
3. Deploy

## Cómo funciona la ruleta
- Modo "Por tiempo": el dueño la activa en /io y se apaga sola. Modo "Siempre activa": juegan cuando quieran.
- Tiros: cada persona (dispositivo) puede girar X veces cada Y horas. El servidor decide el premio y cuenta los tiros.
- Al ganar, la persona deja nombre y WhatsApp y recibe un código de canje con vencimiento (días configurables).
- En /io > Premios se ve todo, se busca por código/nombre/WhatsApp y se marca como canjeado.
- En MongoDB (base `MONGODB_DB`): colección `config` (todo lo editable), `spins` (giros) y `claims` (premios reclamados).

## Cambiar la contraseña
`npm run hash -- "nueva-contraseña"` y pegá el resultado en `ADMIN_PASSWORD_HASH` (local y Vercel).

## Seguridad
- Contraseña guardada solo como hash scrypt con sal. Sesión en cookie firmada, HttpOnly, SameSite=Strict, 12 h.
- Bloqueo de 15 min tras 5 intentos fallidos por IP.
- El premio lo sortea el servidor; todo guardado se valida en el servidor y requiere sesión de admin.

## Panel: cómo se edita
- Todo lo configurable se cambia con **Editar** y se guarda con **Guardar cambios**.
- Lo único inmediato es activar/desactivar la ruleta.
- `_legacy/` guarda el sistema viejo de puntos/QR (no se despliega ni está enlazado).
