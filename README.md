# HealthTech

Prototipo de una plataforma de consultas médicas online. Los pacientes buscan un profesional, reservan y pagan un turno, y se atienden por videollamada.

![Inicio del paciente](docs/capturas/03-paciente-inicio.png)

Todas las pantallas están en [docs/HealthTech-capturas.pdf](docs/HealthTech-capturas.pdf) y en [docs/capturas](docs/capturas).

## Qué hace

- **Paciente:** busca profesionales por especialidad, obra social o puntuación. Reserva un turno con el descuento de su obra social, lo paga, chatea con el médico y entra a la videollamada. También consulta su historia clínica.
- **Médico:** configura horarios, precio y obras sociales, elige un plan, atiende por videollamada y carga la historia clínica.
- **Administrador:** gestiona usuarios, planes, obras sociales y especialidades, verifica médicos, liquida pagos y consulta estadísticas.

## Origen

El proyecto nació en 2024 como trabajo final en equipo: [RBosio/consultoria-medica-online](https://github.com/RBosio/consultoria-medica-online). Ahí están el historial completo y los aportes de cada integrante (RBosio, Fiido, AlanHoltz y Mar7inY7).

Este repositorio continúa ese trabajo. Sobre la base original se sumaron:

- un rediseño visual de casi todas las páginas;
- controles de permisos: cada turno lo ven solo su paciente, su médico y un administrador;
- el precio y el pago verificados en el servidor, sin turnos duplicados;
- cancelación de turnos con reglas de reembolso;
- la videollamada actualizada y en español;
- un modo de pago simulado para demostraciones;
- datos de prueba que se generan con fechas actuales;
- tests automáticos de turnos y pagos.

## Tecnologías

| Parte | Tecnologías |
|---|---|
| Frontend | Next.js 14, React, TypeScript, MUI, Tailwind CSS |
| Backend | NestJS 9, TypeORM, JWT |
| Base de datos | MySQL 8.4 en Docker |
| Servicios | Zoom Video SDK, Mercado Pago |

## Cómo levantarlo

Hace falta Node.js 20 y Docker.

1. Copiar los archivos de configuración y completar las claves:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

2. Levantar la base y el backend (puerto 3000):

   ```bash
   cd backend
   docker compose up -d
   npm ci
   npm start
   ```

3. En otra terminal, levantar el frontend (puerto 4200):

   ```bash
   cd frontend
   npm ci
   npm run build
   npm start
   ```

4. Abrir http://localhost:4200 e ingresar con una cuenta de prueba: `user@gmail.com` (paciente), `doctor@gmail.com` (médico) o `admin@gmail.com` (administrador). Las cuentas y su contraseña se crean en `loadUsers`, en [user.service.ts](backend/src/user/user.service.ts).

La videollamada necesita credenciales propias de Zoom Video SDK. El resto funciona sin ellas.

Con `DB_DROP=true`, la base se borra y se recarga en cada arranque, con un turno en curso para poder probar la videollamada.

## Tests

```bash
cd backend
npm test
```

## Límites del prototipo

- Los pagos son simulados. La integración con Mercado Pago está escrita, pero no se probó con credenciales vigentes.
- El registro de usuarios depende de la API pública de provincias de datos.gob.ar.
- Las personas, historias clínicas, matrículas y títulos son ficticios.
