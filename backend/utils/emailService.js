const nodemailer = require('nodemailer');
const logger     = require('./logger');

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
  port:   parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

// ── Instagram-like branded email template ──────────────────────
const buildEmail = (preheader, body) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Aurea</title>
</head>
<body style="margin:0;padding:0;background:#FAFAFA;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <span style="display:none;max-height:0;overflow:hidden;">${preheader}</span>

  <!-- Wrapper -->
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAFAFA;padding:40px 0;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:468px;">

        <!-- Logo -->
        <tr><td align="center" style="padding-bottom:24px;">
          <h1 style="margin:0;font-size:32px;font-weight:700;letter-spacing:-0.5px;color:#262626;">Aurea</h1>
          <p style="margin:4px 0 0;font-size:12px;color:#8E8E8E;letter-spacing:0.05em;">by Aurea Corporation</p>
        </td></tr>

        <!-- Card -->
        <tr><td style="background:#FFFFFF;border:1px solid #DBDBDB;border-radius:4px;padding:40px 40px 32px;">
          ${body}
        </td></tr>

        <!-- Footer -->
        <tr><td style="padding:24px 0;text-align:center;">
          <p style="margin:0;font-size:12px;color:#8E8E8E;">
            © ${new Date().getFullYear()} Aurea Corporation. All rights reserved.
          </p>
          <p style="margin:4px 0 0;font-size:12px;color:#8E8E8E;">
            This is an automated message — please do not reply.
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

const btn = (url, label) =>
  `<a href="${url}" style="display:inline-block;margin:24px 0 8px;padding:10px 24px;
   background:#0095F6;color:#FFFFFF;font-size:14px;font-weight:600;
   text-decoration:none;border-radius:8px;">${label}</a>`;

const h2 = (text) =>
  `<h2 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#262626;">${text}</h2>`;

const p = (text) =>
  `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#262626;">${text}</p>`;

const muted = (text) =>
  `<p style="margin:0;font-size:12px;color:#8E8E8E;line-height:1.5;">${text}</p>`;

const divider = () =>
  `<hr style="border:none;border-top:1px solid #DBDBDB;margin:24px 0;"/>`;

// ── Templates ──────────────────────────────────────────────────
const templates = {
  verifyEmail: (username, url) => ({
    subject: 'Verify your email for Aurea',
    html: buildEmail('Confirm your email address to get started on Aurea.',
      h2('Confirm your email address') +
      p(`Hi <strong>${username}</strong>, thanks for signing up for Aurea!`) +
      p('Click the button below to confirm your email address.') +
      `<div style="text-align:center;">${btn(url, 'Confirm Email')}</div>` +
      divider() +
      muted('This link expires in 24 hours. If you didn\'t create an Aurea account, you can safely ignore this email.')
    ),
  }),

  resetPassword: (username, url) => ({
    subject: 'Reset your Aurea password',
    html: buildEmail('A password reset was requested for your Aurea account.',
      h2('Reset your password') +
      p(`Hi <strong>${username}</strong>,`) +
      p('We received a request to reset the password for your account. Click the button below to set a new password.') +
      `<div style="text-align:center;">${btn(url, 'Reset Password')}</div>` +
      divider() +
      muted('This link expires in 1 hour. If you didn\'t request a password reset, you can safely ignore this email — your password will not be changed.')
    ),
  }),

  verificationApproved: (username) => ({
    subject: '✓ You\'re now verified on Aurea',
    html: buildEmail('Congratulations! Your Aurea account is now verified.',
      `<div style="text-align:center;margin-bottom:24px;">
        <div style="display:inline-block;width:56px;height:56px;background:#0095F6;border-radius:50%;line-height:56px;font-size:28px;color:white;">✓</div>
      </div>` +
      h2('You\'re verified!') +
      p(`Congratulations, <strong>${username}</strong>! Your account has been reviewed and granted verified status on Aurea.`) +
      p('The blue verified badge will now appear next to your name on your profile and throughout the app.') +
      divider() +
      muted('Verified accounts represent authentic presences of notable people and brands. Please continue to follow Aurea\'s Community Guidelines.')
    ),
  }),

  verificationRejected: (username, reason) => ({
    subject: 'Update on your Aurea verification request',
    html: buildEmail('An update on your Aurea verification request.',
      h2('Verification request update') +
      p(`Hi <strong>${username}</strong>,`) +
      p('Thank you for submitting a verification request. After review, we\'re unable to approve it at this time.') +
      (reason ? `<div style="background:#FAFAFA;border:1px solid #DBDBDB;border-radius:4px;padding:16px;margin:16px 0;">${p('<strong>Reason:</strong> ' + reason)}</div>` : '') +
      p('You may submit a new request after 30 days. Make sure your profile is complete and public before reapplying.') +
      divider() +
      muted('This decision was made by the Aurea moderation team. If you believe this is an error, please contact support.')
    ),
  }),

  newFollower: (username, followerUsername) => ({
    subject: `${followerUsername} started following you on Aurea`,
    html: buildEmail(`${followerUsername} is now following you on Aurea.`,
      p(`<strong>${followerUsername}</strong> started following you on Aurea.`) +
      `<div style="text-align:center;">${btn(`${process.env.CLIENT_URL}/${followerUsername}`, 'View Profile')}</div>`
    ),
  }),

  followRequest: (username, requesterUsername) => ({
    subject: `${requesterUsername} wants to follow you on Aurea`,
    html: buildEmail(`${requesterUsername} sent you a follow request.`,
      p(`<strong>${requesterUsername}</strong> has requested to follow your private account on Aurea.`) +
      `<div style="text-align:center;">${btn(`${process.env.CLIENT_URL}/notifications`, 'View Request')}</div>`
    ),
  }),
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Aurea" <noreply@aurea.social>',
      to, subject, html,
    });
    logger.info(`Email sent: ${info.messageId} → ${to}`);
    return info;
  } catch(err) {
    logger.error(`Email error to ${to}:`, err.message);
    // Don't throw in dev so missing SMTP doesn't crash server
    if (process.env.NODE_ENV === 'production') throw err;
  }
};

module.exports = { sendEmail, templates };
