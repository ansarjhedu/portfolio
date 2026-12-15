import { PortalError, canonicalEmail } from './portal-security.mjs';

// One SMTP implementation for verification and background alerts. No supplied
// message content, filename, URL, or header is passed through to SMTP.
export function createPortalMailer(environment = process.env) {
  let transport;
  const configured = () => Boolean(environment.SMTP_HOST && environment.SMTP_USER && environment.SMTP_PASS
    && /^[^\r\n]+$/.test(environment.SMTP_FROM || environment.SMTP_USER));
  async function send(to, subject, text, notificationId) {
    if (!configured() || !canonicalEmail(to)) throw new PortalError(503, 'Email delivery is temporarily unavailable.');
    if (!transport) {
      const { default: nodemailer } = await import('nodemailer');
      const port = Number(environment.SMTP_PORT || 465);
      const secure = ['true', '1'].includes(environment.SMTP_SECURE) || (environment.SMTP_SECURE === undefined && port === 465);
      transport = nodemailer.createTransport({ host: environment.SMTP_HOST, port, secure, requireTLS: !secure,
        auth: { user: environment.SMTP_USER, pass: environment.SMTP_PASS }, tls: { minVersion: 'TLSv1.2' },
        connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000, logger: false, debug: false });
    }
    await transport.sendMail({ from: environment.SMTP_FROM || environment.SMTP_USER, to, subject, text,
      ...(notificationId ? { messageId: '<' + notificationId + '@portfolio-notifications.local>' } : {}),
      disableFileAccess: true, disableUrlAccess: true });
  }
  return {
    isConfigured: configured,
    sendCode({ email, code }) {
      return send(email, 'Your private workspace verification code', 'Your verification code is: ' + code
        + '\n\nThis code expires in 10 minutes and can only be used once. Email verification helps prevent spam and protects your private conversation with Muhammad Ansar.\n\nIf you did not request this code, you can ignore this email.');
    },
    sendNotification({ email, url, notificationId }) {
      return send(email, 'A new message in your private workspace',
        'There is a new message in your private conversation with Muhammad Ansar.\n\nOpen your workspace: ' + url
        + '\n\nNo message content or attachments are included in this notification.', notificationId);
    },
    sendInquiryNotice({ email, url, notificationId }) {
      return send(email, 'A new portfolio inquiry', 'A new inquiry is waiting in your private owner inbox.\n\nOpen your inbox: '
        + url + '\n\nNo contact details or inquiry content are included in this notification.', notificationId);
    },
    sendProjectNotice({ email, url, notificationId }) {
      return send(email, 'An update in your project workspace', 'Project details, a review, or a meeting request have been updated in your private workspace.\n\nOpen your workspace: '
        + url + '\n\nNo project details, meeting notes, or private files are included in this notification.', notificationId);
    },
    close() { transport?.close(); transport = undefined; },
  };
}
