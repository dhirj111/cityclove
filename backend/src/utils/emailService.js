// ============================================================
// CityClove — Email OTP Service (Resend)
// ============================================================

const { Resend } = require('resend');

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
};

/**
 * Send a 6-digit OTP verification email via Resend.
 */
const sendOtpEmail = async (to, otp, purpose = 'auth') => {
  const resend = getResendClient();
  if (!resend) {
    throw new Error('RESEND_API_KEY is not configured');
  }

  const fromAddress = process.env.EMAIL_FROM || 'CityClove <auth@modernleet.com>';
  const isSignup = purpose === 'signup';
  const heading = isSignup ? 'Verify your CityClove email' : 'Your CityClove login code';
  const instruction = isSignup
    ? 'Enter this verification code in CityClove to complete your sign up:'
    : 'Enter this verification code in CityClove to sign in:';
  const subject = `${otp} is your CityClove verification code`;

  const { data, error } = await resend.emails.send({
    from: fromAddress,
    to: [to],
    subject,
    text: `${instruction}\nYour code is ${otp}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; color: #18181b; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 12px; color: #0f172a;">${heading}</h2>
        <p style="margin: 0 0 16px; color: #475569; font-size: 14px;">${instruction}</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 16px 20px; background: #f8fafc; border-radius: 8px; text-align: center; color: #0066cc;">
          ${otp}
        </div>
        <p style="margin: 16px 0 6px; color: #475569; font-size: 13px;">This code expires in <strong>10 minutes</strong>.</p>
        <p style="margin: 0; color: #94a3b8; font-size: 12px;">If you did not request this code, you can safely ignore this email.</p>
      </div>
    `,
  });

  if (error) {
    console.error('❌ [Resend] Email send error:', error);
    throw new Error(error.message || 'Failed to send verification email');
  }

  return data;
};

module.exports = { sendOtpEmail };
