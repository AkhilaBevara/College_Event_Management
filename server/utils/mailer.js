const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  } else {
    // Dev/test JSON transport so emails succeed without external SMTP credentials
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return transporter;
}

/**
 * Send a transactional email safely (logs failures without crashing API requests).
 */
async function sendEmail({ to, subject, html, text }) {
  try {
    const info = await getTransporter().sendMail({
      from: env.smtp.from,
      to,
      subject,
      text: text || html.replace(/<[^>]+>/g, ''),
      html,
    });

    if (!env.smtp.host && env.nodeEnv !== 'test') {
      console.log(`[MAILER:DEV] To=${to} | Subject="${subject}"`);
    }
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[MAILER:ERROR] Failed to send email to ${to}: ${err.message}`);
    return { sent: false, error: err.message };
  }
}

async function sendRegistrationConfirmation({ student, event, registrationId }) {
  const startStr = new Date(event.startDate).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return sendEmail({
    to: student.email,
    subject: `Registration Confirmed: ${event.title}`,
    html: `
      <h2>Registration Confirmed</h2>
      <p>Hi ${student.name},</p>
      <p>You are registered for <strong>${event.title}</strong>.</p>
      <ul>
        <li><strong>Date:</strong> ${startStr}</li>
        <li><strong>Registration ID:</strong> ${registrationId}</li>
        <li><strong>Fee:</strong> ${event.fee > 0 ? `$${event.fee}` : 'Free'}</li>
      </ul>
      <p>Open <strong>My Tickets</strong> in CampusEvents to view your QR pass.</p>
    `,
  });
}

async function sendEventReviewNotification({ organizer, event, status, comment }) {
  return sendEmail({
    to: organizer.email,
    subject: `Event ${status}: ${event.title}`,
    html: `
      <h2>Event Review Update</h2>
      <p>Hi ${organizer.name},</p>
      <p>Your event <strong>${event.title}</strong> has been <strong>${status}</strong>.</p>
      ${comment ? `<p><strong>Admin Comment:</strong> ${comment}</p>` : ''}
    `,
  });
}

module.exports = {
  sendEmail,
  sendRegistrationConfirmation,
  sendEventReviewNotification,
};
