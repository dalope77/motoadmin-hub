# Guía de Despliegue y Configuración Multicanal

Esta guía detalla los pasos para activar el **Sistema de Administración de Inscripciones** en tu proyecto de Supabase (`ypuhvucfaeitekrbcofw`) junto con **Telegram**, **Email (Resend)** y alertas automáticas de vencimiento.

---

## 1. Aplicar la migración de Base de Datos

Desde la raíz del proyecto (`C:\Users\Marbella\Desktop\reserva_calendario\reserva_calendario`):

```powershell
supabase login
supabase link --project-ref ypuhvucfaeitekrbcofw
supabase db push
```

Esto crea las tablas `inscriptos`, `tipos_inscripcion`, `requisitos_documentales`, `inscripciones`, `documentos`, `pagos`, `enlace_tokens` y `historial_comunicaciones`, junto con sus políticas RLS, triggers, RPCs (`transition_inscripcion_estado`, `revisar_documento`, `conciliar_pago`), Realtime y el seed inicial de tipos de inscripción.

---

## 2. Configurar Secretos en Supabase (Backend)

> **Importante:** Nunca coloques estas claves en `.env` con prefijo `VITE_`. Deben vivir únicamente en Supabase Secrets.

```powershell
supabase secrets set `
  TELEGRAM_BOT_TOKEN="123456789:AA..." `
  TELEGRAM_WEBHOOK_SECRET="un-secreto-aleatorio-largo" `
  RESEND_API_KEY="re_..." `
  EMAIL_FROM="Inscripciones <no-reply@tudominio.com>" `
  APP_PUBLIC_URL="https://tudominio.com" `
  ALLOWED_ORIGINS="http://localhost:8080,https://tudominio.com" `
  LOVABLE_API_KEY="..."
```

---

## 3. Desplegar las Edge Functions

```powershell
supabase functions deploy public-inscripcion-init
supabase functions deploy tracking-portal
supabase functions deploy telegram-webhook
supabase functions deploy dispatch-notifications
supabase functions deploy check-vencimientos
supabase functions deploy ocr-comprobante
supabase functions deploy verificar-identidad
```

---

## 4. Registrar el Webhook del Bot de Telegram

1. Creá tu bot con `@BotFather` en Telegram y obtené el `TELEGRAM_BOT_TOKEN`.
2. Ejecutá el siguiente comando en PowerShell para vincular el webhook con el secreto configurado:

```powershell
$botToken = "TU_TELEGRAM_BOT_TOKEN"
$secret   = "TU_TELEGRAM_WEBHOOK_SECRET"
$hookUrl  = "https://ypuhvucfaeitekrbcofw.supabase.co/functions/v1/telegram-webhook"

Invoke-RestMethod -Method Post `
  -Uri "https://api.telegram.org/bot$botToken/setWebhook" `
  -ContentType "application/json" `
  -Body (@{ url = $hookUrl; secret_token = $secret } | ConvertTo-Json)
```

### Comandos disponibles para los inscriptos en Telegram
- `/start INS-2026-XXXXXX` (o `/start <DNI>`): vincula su chat con su ficha en `inscriptos`.
- `/estado`: muestra el estado actual, checklist documental y saldo pendiente.
- `/subir`: instrucciones para enviar fotos/PDFs directamente (escribir `pago` en el comentario para comprobantes de transferencia).
- Cualquier mensaje de texto libre queda registrado automáticamente en la **Bandeja Unificada** (`/admin` -> *Bandeja Unificada*).

---

## 5. Programar Alertas Diarias de Vencimiento (Opcional, `pg_cron`)

En el **SQL Editor** de Supabase, podés programar `check-vencimientos` para ejecutarse todos los días a las 09:00 UTC (requiere extensiones `pg_cron` y `pg_net` habilitadas):

```sql
SELECT cron.schedule(
  'alertas-vencimientos-pagos',
  '0 9 * * *',
  $$
  SELECT net.http_post(
    url := 'https://ypuhvucfaeitekrbcofw.supabase.co/functions/v1/check-vencimientos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := '{}'::jsonb
  );
  $$
);
```

También podés disparar las alertas manualmente en cualquier momento desde `/admin` -> **Pagos y Cuotas** -> **Alertar vencimientos**.

---

## 6. Verificación End-to-End Local

1. Iniciá el frontend:
   ```powershell
   npm run dev
   ```
2. Entrá a `http://localhost:8080/inscribirse`, creá una inscripción de prueba y copiá el **Código Único** y el **Enlace directo**.
3. Accedé a `/seguimiento`, subí un documento y registrá un pago.
4. Ingresá a `/admin` con un usuario que tenga rol `admin` en `public.user_roles`:
   - Revisá el checklist en **Inscripciones** (aprobá u observá un documento para disparar el Magic Link).
   - Conciliá el pago en **Pagos y Cuotas**.
   - Respondé al inscripto por Email/Telegram desde la **Bandeja Unificada**.
