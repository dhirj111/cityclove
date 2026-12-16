// ============================================================
// CityClove — Email OTP Service (Brevo SMTP + Resend fallback)
// ============================================================

const nodemailer = require('nodemailer');
const { Resend } = require('resend');

const buildOtpTemplate = (otp, purpose = 'auth') => {
  const isSignup = purpose === 'signup';
  const heading = isSignup ? 'Verify your CityClove email' : 'Your CityClove login code';
  const instruction = isSignup
    ? 'Enter this verification code in CityClove to complete your sign up:'
    : 'Enter this verification code in CityClove to sign in:';
  const subject = `${otp} is your CityClove verification code`;
  const text = `${instruction}\nYour code is ${otp}. It expires in 10 minutes. If you did not request this, you can ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; color: #18181b; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="margin: 0 0 12px; color: #0f172a;">${heading}</h2>
      <p style="margin: 0 0 16px; color: #475569; font-size: 14px;">${instruction}</p>
      <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 16px 20px; background: #f8fafc; border-radius: 8px; text-align: center; color: #0066cc;">
        ${otp}
      </div>
      <p style="margin: 16px 0 6px; color: #475569; font-size: 13px;">This code expires in <strong>10 minutes</strong>.</p>
      <p style="margin: 0; color: #94a3b8; font-size: 12px;">If you did not request this code, you can safely ignore this email.</p>
    </div>
  `;
  return { subject, text, html };
};

const sendViaBrevoSmtp = async (to, { subject, text, html }) => {
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  const from = process.env.EMAIL_FROM || 'CityClove <jdreamcreations@gmail.com>';
  return transporter.sendMail({ from, to, subject, text, html });
};

const sendViaResend = async (to, { subject, text, html }) => {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const fromAddress = process.env.EMAIL_FROM || 'CityClove <auth@modernleet.com>';
  const { data, error } = await resend.emails.send({
    from: fromAddress,
    to: [to],
    subject,
    text,
    html,
  });

  if (error) {
    console.error('❌ [Resend] Email send error:', error);
    throw new Error(error.message || 'Failed to send verification email');
  }
  return data;
};

/**
 * Send a 6-digit OTP verification email.
 * Uses Brevo SMTP when SMTP_USER/SMTP_PASS are set, otherwise falls back to Resend.
 */
const sendOtpEmail = async (to, otp, purpose = 'auth') => {
  const content = buildOtpTemplate(otp, purpose);

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    return sendViaBrevoSmtp(to, content);
  }
  if (process.env.RESEND_API_KEY) {
    return sendViaResend(to, content);
  }
  throw new Error('No email provider configured (set SMTP_USER/SMTP_PASS or RESEND_API_KEY)');
};

module.exports = { sendOtpEmail };
