// Outgoing mail over SMTP (nodemailer). Configure with env vars:
//   SMTP_HOST, SMTP_PORT (465 = SSL, 587 = STARTTLS), SMTP_USER, SMTP_PASS,
//   MAIL_FROM (e.g. "NirveonX HR <hr@nirveonx.one>"; defaults to SMTP_USER)
// sendMail never throws: it returns { ok, error? } so callers decide what to do.

const nodemailer = require("nodemailer");

let transporter = null;

function isMailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

async function sendMail({ to, subject, text, html, attachments }) {
  if (!isMailConfigured()) {
    return { ok: false, error: "Email isn't set up on the server (SMTP_HOST / SMTP_USER / SMTP_PASS missing)" };
  }
  try {
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
      attachments,
    });
    return { ok: true };
  } catch (err) {
    console.error("[mailer] send failed:", err.message);
    return { ok: false, error: `Email failed to send: ${err.message}` };
  }
}

// Where to reach a person: their login email plus a different contact email, if any.
function recipientsFor(user) {
  const list = [user.email, user.contactEmail]
    .map((e) => (e || "").trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(list)];
}

module.exports = { sendMail, isMailConfigured, recipientsFor };
