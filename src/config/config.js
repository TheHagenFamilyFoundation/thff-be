import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const packageJsonPath = path.join(__dirname, '../../package.json');
const appConfig = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

const Config = {
  nodeEnv: (process.env.NODE_ENV || 'development'),
  appEnv: process.env.APP_ENV,
  appName: appConfig.name,
  appPort: (process.env.PORT || process.env.APP_PORT || 1337),
  appURL: process.env.APP_URL || 'http://localhost:1337',
  appVersion: appConfig.version,
  // appSecretKey: process.env.SECRET_KEY,

  feURL: process.env.FE_URL || 'http://localhost:4200',

  //mongodb
  databaseURI: process.env.DATABASE_URI,

  /** Redis connection URL. When set, enables the Socket.IO Redis adapter for multi-instance fan-out. */
  redisURL: process.env.REDIS_URL,

  //AWS
  accessKey: process.env.AWS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY,
  region: process.env.AWS_REGION,
  bucket: process.env.AWS_S3_BUCKET_NAME,
  s3Path: process.env.AWS_S3_PATH,

  /** Optional SES configuration set name for bounce and complaint events. */
  sesConfigurationSet: process.env.SES_CONFIGURATION_SET || '',

  interalEmailAddress: process.env.INTERNAL_EMAIL_ADDRESS,
  /** Outbound From / Reply-To. Must use a domain that accepts mail (hagenfamilyfoundation.org). */
  mailFrom:
    process.env.MAIL_FROM
    || 'The Hagen Family Foundation <admin@hagenfamilyfoundation.org>',
  mailReplyTo:
    process.env.MAIL_REPLY_TO
    || 'The Hagen Family Foundation <grants@hagenfamilyfoundation.org>',

  /** Grant-cycle reminder job. Off until explicitly enabled. */
  grantCycleEmailsEnabled:
    process.env.GRANT_CYCLE_EMAILS_ENABLED === '1'
    || process.env.GRANT_CYCLE_EMAILS_ENABLED === 'true',
  /** Shared secret for the EventBridge call that starts the daily job. */
  grantCycleJobSecret: process.env.GRANT_CYCLE_JOB_SECRET || '',

}

export default Config;
