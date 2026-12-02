import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

import Config from './config.js';
import Logger from '../utils/logger.js';

/** Mitigate GHSA-j965-2qgj-vjmq: reject unexpected region strings before SDK use. */
function assertSafeAwsRegion(region) {
  const r = String(region || '').trim();
  if (!/^[a-z]{2}-[a-z0-9-]+-\d{1}$/.test(r)) {
    throw new Error('Invalid AWS region configuration');
  }
  return r;
}

let cachedClient = null;

/** SES v2 client. Built on first send so a missing region fails the send, not process startup. */
export function getSesClient() {
  if (!cachedClient) {
    const clientConfig = { region: assertSafeAwsRegion(Config.region) };
    if (Config.accessKey && Config.secretAccessKey) {
      clientConfig.credentials = {
        accessKeyId: Config.accessKey,
        secretAccessKey: Config.secretAccessKey,
      };
    } else {
      Logger.warn('AWS static credentials not set; SES will use the default provider chain.');
    }
    cachedClient = new SESv2Client(clientConfig);
  }
  return cachedClient;
}

export function sendSesEmail({ to, subject, html }) {
  const input = {
    FromEmailAddress: Config.mailFrom,
    Destination: { ToAddresses: to },
    Content: {
      Simple: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: {
          Html: { Data: html, Charset: 'UTF-8' },
        },
      },
    },
  };

  if (Config.mailReplyTo) {
    input.ReplyToAddresses = [Config.mailReplyTo];
  }
  if (Config.sesConfigurationSet) {
    input.ConfigurationSetName = Config.sesConfigurationSet;
  }

  return getSesClient().send(new SendEmailCommand(input));
}
