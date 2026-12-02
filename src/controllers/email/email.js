import handlebars from 'handlebars';

import Config from '../../config/config.js';
import { sendSesEmail } from '../../config/ses.js';
import Logger from '../../utils/logger.js';
import { wrapInLayout } from '../../views/layout.js';

const AWS_REGION = /^[a-z]{2}-[a-z0-9-]+-\d{1}$/;

function compileTemplate(template, data) {
  const compiledTemplate = handlebars.compile(template);
  const body = compiledTemplate(data);
  return wrapInLayout(body);
}

/** Full HTML email body (layout + template), same as what SES sends. */
export function renderEmailWithTemplate(template, data) {
  return compileTemplate(template, data);
}

/** SES is configured when AWS_REGION is a real region. Credentials may come from the instance role. */
export function isEmailConfigured() {
  return AWS_REGION.test(String(Config.region || '').trim());
}

function recipientList(to) {
  const recipients = (Array.isArray(to) ? to : [to])
    .map((address) => String(address || '').trim())
    .filter(Boolean);
  if (!recipients.length) {
    throw new Error('Email recipient is required');
  }
  return recipients;
}

/** Send a pre-rendered HTML body through Amazon SES. Returns { id, provider }. */
export function sendHtmlEmail(to, subject, html) {
  if (!isEmailConfigured()) {
    Logger.error('SES not configured: AWS_REGION missing');
    return Promise.reject(new Error('Email service not configured'));
  }

  let recipients;
  try {
    recipients = recipientList(to);
  } catch (error) {
    return Promise.reject(error);
  }

  return sendSesEmail({ to: recipients, subject, html })
    .then((body) => {
      const result = {
        id: body?.MessageId || null,
        provider: 'ses',
      };
      Logger.info('Email sent successfully:', {
        provider: result.provider,
        to: recipients.join(', '),
        subject,
        messageId: result.id || 'unknown',
      });
      return result;
    })
    .catch((error) => {
      Logger.error('Error sending email:', {
        provider: 'ses',
        error: error.message || error,
        to: recipients.join(', '),
        subject,
        stack: error.stack,
      });
      throw error;
    });
}

export function sendEmailWithTemplate(to, subject, template, data) {
  const html = compileTemplate(template, data);
  return sendHtmlEmail(to, subject, html);
}
