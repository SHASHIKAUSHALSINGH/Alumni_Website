const Notification = require('../models/Notification');

/**
 * Configurable email transport adapter (Phase 17).
 * Uses environment variables (`EMAIL_WEBHOOK_URL` / `EMAIL_ENABLED`) when configured;
 * safely records `SKIPPED_UNCONFIGURED` when external email credentials are absent.
 * Never logs sensitive tokens and never throws to callers.
 */
const dispatchEmailIfConfigured = async ({ to, subject, text }) => {
  if (!to || process.env.EMAIL_ENABLED !== 'true') {
    return 'SKIPPED_UNCONFIGURED';
  }

  const webhookUrl = process.env.EMAIL_WEBHOOK_URL;
  if (!webhookUrl) {
    return 'SKIPPED_UNCONFIGURED';
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.EMAIL_API_KEY
          ? { Authorization: `Bearer ${process.env.EMAIL_API_KEY}` }
          : {})
      },
      body: JSON.stringify({ to, subject, text })
    });
    return response.ok ? 'SENT' : 'FAILED';
  } catch (err) {
    console.error('⚠️ Email notification delivery failed:', err.message);
    return 'FAILED';
  }
};

/**
 * Centralized retry-safe notification dispatcher (Phase 17).
 * - Deduplicates via `dedupeKey` so retries never create duplicate notifications.
 * - Isolates failures so notification errors NEVER corrupt application state (Phase 6 requirement).
 */
const notifyEvent = async ({
  recipientEmail = '',
  recipientAlumniId = null,
  forAdmin = false,
  institutionId = null,
  eventType,
  title,
  message,
  destinationUrl = '',
  dedupeKey = undefined
}) => {
  try {
    if (dedupeKey) {
      const existing = await Notification.findOne({ dedupeKey });
      if (existing) return existing;
    }

    const emailStatus = recipientEmail
      ? await dispatchEmailIfConfigured({
          to: recipientEmail,
          subject: title,
          text: message
        })
      : 'DISABLED';

    const payload = {
      recipientEmail: recipientEmail ? String(recipientEmail).trim().toLowerCase() : '',
      recipientAlumniId: recipientAlumniId || null,
      forAdmin: Boolean(forAdmin),
      institutionId: institutionId || null,
      eventType,
      title,
      message,
      destinationUrl,
      emailDeliveryStatus: emailStatus
    };
    if (dedupeKey) payload.dedupeKey = dedupeKey;

    return await Notification.create(payload);
  } catch (err) {
    if (err && err.code === 11000 && dedupeKey) {
      return Notification.findOne({ dedupeKey });
    }
    console.error('⚠️ Failed to create notification:', err.message);
    return null;
  }
};

module.exports = {
  notifyEvent
};
