import nodemailer from 'nodemailer';

const ADMIN_EMAIL = process.env.NOTIFY_ADMIN_EMAIL || 'dhingrmanthan78@gmail.com';

function toSafeString(value) {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function buildSubmissionDetails(submission) {
  return Object.entries(submission)
    .filter(([key, value]) => key !== 'emailNotifications' && value !== '' && value !== undefined && value !== null)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
}

function createTransporter() {
  const host = toSafeString(process.env.SMTP_HOST);
  const port = Number(process.env.SMTP_PORT || 587);
  const user = toSafeString(process.env.SMTP_USER);
  const pass = toSafeString(process.env.SMTP_PASS).replace(/\s+/g, '');
  const secure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';

  if (!host || !user || !pass) return null;

  const transportConfig = {
    host,
    port,
    secure,
    auth: { user, pass },
    tls: { minVersion: 'TLSv1.2' },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000
  };

  if (host.includes('gmail.com')) {
    transportConfig.service = 'gmail';
  }

  return nodemailer.createTransport(transportConfig);
}

export async function sendEmail({ to, subject, text, from: fromOverride } = {}) {
  const transporter = createTransporter();
  if (!transporter) {
    return {
      success: false,
      reason: 'SMTP is not configured'
    };
  }

  const from = toSafeString(fromOverride || process.env.SMTP_FROM || process.env.SMTP_USER);
  const mail = {
    from,
    to: toSafeString(to),
    subject: toSafeString(subject),
    text: toSafeString(text)
  };

  try {
    const info = await transporter.sendMail(mail);
    return {
      success: true,
      messageId: info.messageId,
      accepted: info.accepted || []
    };
  } catch (err) {
    return { success: false, ...toMailError(err) };
  }
}

function toMailError(err) {
  return {
    reason: err?.message || 'Unknown mail error',
    code: err?.code || null,
    command: err?.command || null,
    response: err?.response || null,
    responseCode: err?.responseCode || null
  };
}

function buildDebugMeta() {
  return {
    host: toSafeString(process.env.SMTP_HOST),
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    userPresent: Boolean(toSafeString(process.env.SMTP_USER)),
    passPresent: Boolean(toSafeString(process.env.SMTP_PASS))
  };
}

function getScenarioName(submissionType) {
  if (submissionType === 'visaApplication') return 'Application Visa (Apply Now)';
  if (submissionType === 'booking') return 'Services (Book Consultant)';
  if (submissionType === 'contact') return 'Contact Us';
  return submissionType;
}

export async function notifySubmission(submission) {
  const transporter = createTransporter();
  const debug = buildDebugMeta();
  if (!transporter) {
    return {
      configured: false,
      admin: { success: false, reason: 'SMTP is not configured' },
      user: { success: false, reason: 'SMTP is not configured' },
      debug
    };
  }

  const from = toSafeString(process.env.SMTP_FROM || process.env.SMTP_USER);
  const scenario = getScenarioName(submission.type);
  const userEmail = toSafeString(
    submission.email || submission.applicantEmail
  );

  const details = buildSubmissionDetails(submission);
  const adminMail = {
    from,
    to: ADMIN_EMAIL,
    subject: `New ${scenario} submission`,
    text: `A new submission was received.\n\nScenario: ${scenario}\n\n${details}`
  };

  const userMail = userEmail
    ? {
        from,
        to: userEmail,
        subject: `We received your ${scenario} request`,
        text: `Hi,\n\nThanks for contacting Voyage. We received your request for "${scenario}". Our team will contact you soon.\n\nYour submitted details:\n${details}\n\nRegards,\nVoyage Team`
      }
    : null;

  const result = {
    configured: true,
    admin: { success: false },
    user: { success: false, skipped: !userMail },
    debug
  };

  try {
    await transporter.verify();
    result.debug.connectionVerified = true;
  } catch (err) {
    result.debug.connectionVerified = false;
    result.debug.verifyError = toMailError(err);
    // eslint-disable-next-line no-console
    console.error('SMTP verify failed', result.debug.verifyError);
  }

  try {
    const adminInfo = await transporter.sendMail(adminMail);
    result.admin = {
      success: true,
      messageId: adminInfo.messageId,
      accepted: adminInfo.accepted || []
    };
  } catch (err) {
    result.admin = { success: false, ...toMailError(err) };
    // eslint-disable-next-line no-console
    console.error('Admin mail failed', result.admin);
  }

  if (userMail) {
    try {
      const userInfo = await transporter.sendMail(userMail);
      result.user = {
        success: true,
        messageId: userInfo.messageId,
        accepted: userInfo.accepted || []
      };
    } catch (err) {
      result.user = { success: false, ...toMailError(err) };
      // eslint-disable-next-line no-console
      console.error('User mail failed', result.user);
    }
  }

  return result;
}
