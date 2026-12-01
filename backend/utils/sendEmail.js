const nodemailer = require('nodemailer');

const formatINR = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const createTransporter = () => {
  const user = process.env.EMAIL_USER?.trim();
  const pass = process.env.EMAIL_PASS?.trim();
  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    family: 4,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
};

const buildOrderEmailHtml = ({ order, customerName, type = 'CONFIRMATION' }) => {
  const orderRef = `#ATL-${String(order._id).slice(-6).toUpperCase()}`;
  const isStatusUpdate = type === 'STATUS_UPDATE';
  const isCancelled = type === 'CANCELLED' || order.orderStatus === 'Cancelled';
  const status = order.orderStatus || 'Placed';

  const statusCopyMap = {
    Packed: {
      heading: 'Your Atelier Selection Is Prepared',
      intro: `Your archival selection (${orderRef}) has been pressed, placed in unbleached linen presentation sleeves, and marked as Packed for white-glove courier collection.`,
    },
    Shipped: {
      heading: 'Your Atelier Dispatch Is In Transit',
      intro: `Your archival selection (${orderRef}) has departed our studio via white-glove courier and is now marked as Shipped.`,
    },
    Delivered: {
      heading: 'Your Atelier Piece Has Arrived',
      intro: `Your archival selection (${orderRef}) has been delivered. We trust each silhouette brings enduring poise to your wardrobe.`,
    },
    Cancelled: {
      heading:
        order.paymentStatus === 'Refunded' || order.refundStatus === 'INITIATED'
          ? 'Order Cancelled & Refund Initiated'
          : 'Order Cancelled',
      intro: `Your Atelier order (${orderRef}) has been cancelled as requested. Reserved archival stock has been returned to our studio inventory.${
        order.paymentStatus === 'Refunded' || order.refundStatus === 'INITIATED'
          ? ` A full refund of ${formatINR(order.totalAmount)} has been automatically initiated via Razorpay${
              order.refundId ? ` (Refund ID: ${order.refundId})` : ''
            } and will reflect in your original payment method within 5–7 business days.`
          : order.paymentStatus === 'Paid'
          ? ' Any captured payment will be refunded to your original payment method within 5–7 business days.'
          : ''
      }`,
    },
  };

  const heading = isCancelled
    ? statusCopyMap.Cancelled.heading
    : isStatusUpdate
    ? statusCopyMap[status]?.heading || `Order Status: ${status}`
    : 'Acquisition Confirmed';

  const introCopy = isCancelled
    ? statusCopyMap.Cancelled.intro
    : isStatusUpdate
    ? statusCopyMap[status]?.intro ||
      `Your archival selection (${orderRef}) status has been updated to ${status}.`
    : `Thank you for your acquisition with Atelier. Your order (${orderRef}) has been entered into our studio preparation queue.`;

  const itemRows = (order.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:16px 0;border-bottom:1px solid #E5E0D8;vertical-align:top;">
          <div style="font-family:Georgia,'Playfair Display',serif;font-size:15px;color:#1A1A1A;line-height:1.4;">
            ${escapeHtml(item.title)}
          </div>
          <div style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#666666;margin-top:4px;">
            Color: ${escapeHtml(item.color)} &nbsp;|&nbsp; Size: ${escapeHtml(item.size)} &nbsp;|&nbsp; Qty: ${Number(item.quantity) || 1}
          </div>
        </td>
        <td style="padding:16px 0;border-bottom:1px solid #E5E0D8;text-align:right;vertical-align:top;font-family:'Inter',Arial,sans-serif;font-size:14px;color:#1A1A1A;white-space:nowrap;">
          ${escapeHtml(formatINR((Number(item.price) || 0) * (Number(item.quantity) || 1)))}
        </td>
      </tr>
    `
    )
    .join('');

  const addr = order.shippingAddress || {};

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Atelier — ${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF9F6;color:#1A1A1A;font-family:'Inter',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E5E0D8;">
          <!-- Header -->
          <tr>
            <td style="padding:32px 36px 24px 36px;border-bottom:1px solid #E5E0D8;">
              <div style="font-family:Georgia,'Playfair Display',serif;font-size:22px;letter-spacing:0.18em;text-transform:uppercase;color:#1A1A1A;">
                ATELIER
              </div>
              <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#666666;margin-top:6px;">
                Minimalist Luxury Ready-to-Wear • Milano / Mumbai
              </div>
            </td>
          </tr>

          <!-- Hero Title -->
          <tr>
            <td style="padding:32px 36px 24px 36px;border-bottom:1px solid #E5E0D8;">
              <div style="display:inline-block;padding:4px 10px;background-color:#1A1A1A;color:#FFFFFF;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;margin-bottom:14px;">
                Status: ${escapeHtml(status)}
              </div>
              <h1 style="margin:0 0 12px 0;font-family:Georgia,'Playfair Display',serif;font-size:28px;font-weight:400;line-height:1.25;color:#1A1A1A;">
                ${escapeHtml(heading)}
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.65;color:#444748;">
                Dear ${escapeHtml(customerName || addr.fullName || 'Client')},<br /><br />
                ${escapeHtml(introCopy)}
              </p>
            </td>
          </tr>

          <!-- Order Meta -->
          <tr>
            <td style="padding:20px 36px;background-color:#FAF9F6;border-bottom:1px solid #E5E0D8;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#666666;">
                    Order Reference<br />
                    <span style="color:#1A1A1A;font-size:13px;letter-spacing:0.08em;display:inline-block;margin-top:4px;">${escapeHtml(orderRef)}</span>
                  </td>
                  <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#666666;text-align:right;">
                    Payment<br />
                    <span style="color:#1A1A1A;font-size:13px;letter-spacing:0.08em;display:inline-block;margin-top:4px;">${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Itemized List -->
          <tr>
            <td style="padding:24px 36px 8px 36px;">
              <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#666666;padding-bottom:8px;border-bottom:1px solid #1A1A1A;">
                Itemized Selection
              </div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                ${itemRows}
              </table>
            </td>
          </tr>

          <!-- Totals -->
          <tr>
            <td style="padding:16px 36px 28px 36px;border-bottom:1px solid #E5E0D8;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:13px;color:#666666;padding:4px 0;">White-Glove Courier</td>
                  <td style="font-size:13px;color:#666666;text-align:right;padding:4px 0;">Complimentary</td>
                </tr>
                <tr>
                  <td style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#1A1A1A;padding-top:12px;border-top:1px solid #E5E0D8;">
                    Total (Incl. Duties &amp; Taxes)
                  </td>
                  <td style="font-family:Georgia,'Playfair Display',serif;font-size:20px;color:#1A1A1A;text-align:right;padding-top:12px;border-top:1px solid #E5E0D8;">
                    ${escapeHtml(formatINR(order.totalAmount))}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Shipping Address -->
          <tr>
            <td style="padding:24px 36px 32px 36px;">
              ${
                order.estimatedDeliveryDate && order.orderStatus !== 'Cancelled'
                  ? `<div style="margin-bottom:20px;padding:14px 16px;background-color:#FAF9F6;border:1px solid #E5E0D8;">
                <div style="font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#666666;margin-bottom:4px;">
                  Estimated Delivery
                </div>
                <div style="font-family:Georgia,'Playfair Display',serif;font-size:16px;color:#1A1A1A;">
                  ${escapeHtml(order.estimatedDeliveryDate)}
                </div>
                <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#666666;margin-top:4px;">
                  Delivery Window: ${escapeHtml(order.deliveryWindow || '10:00 AM – 8:00 PM')}
                </div>
              </div>`
                  : ''
              }
              <div style="font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#666666;margin-bottom:8px;">
                Delivery Destination
              </div>
              <div style="font-size:13px;line-height:1.6;color:#1A1A1A;">
                ${escapeHtml(addr.fullName)}<br />
                ${escapeHtml(addr.street)}<br />
                ${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} — ${escapeHtml(addr.pincode)}<br />
                ${escapeHtml(addr.phone)}
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 36px;background-color:#F4F3F1;border-top:1px solid #E5E0D8;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#666666;">
              © 2026 ATELIER DIGITAL HOUSE • ARCHIVAL GARMENT CARE &amp; CONCIERGE
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
};

const sendViaBrevo = async ({ to, subject, html, text, attachments, apiKey }) => {
  const senderEmail = (process.env.SENDER_EMAIL || process.env.EMAIL_USER || '').trim();
  if (!senderEmail) {
    console.warn('Email skipped: SENDER_EMAIL or EMAIL_USER not configured for Brevo sender');
    return { skipped: true, provider: 'brevo', reason: 'Brevo sender email missing' };
  }

  const payload = {
    sender: {
      name: 'ATELIER',
      email: senderEmail,
    },
    to: [{ email: String(to).trim() }],
    subject,
    htmlContent: html,
  };

  if (text) {
    payload.textContent = text;
  }

  if (Array.isArray(attachments) && attachments.length > 0) {
    const formattedAttachments = attachments
      .filter((att) => att?.filename && att?.content)
      .map((att) => ({
        name: att.filename,
        content: Buffer.isBuffer(att.content)
          ? att.content.toString('base64')
          : Buffer.from(att.content).toString('base64'),
      }));
    if (formattedAttachments.length > 0) {
      payload.attachment = formattedAttachments;
    }
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });

  const rawBody = await response.text();
  let parsedBody = null;
  try {
    parsedBody = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    parsedBody = null;
  }

  if (!response.ok) {
    const detail = parsedBody?.message || rawBody || `HTTP ${response.status}`;
    throw new Error(`Brevo API error (${response.status}): ${detail}`);
  }

  const messageId = parsedBody?.messageId || 'brevo-accepted';
  console.log(`[EMAIL_BREVO_SENT] to=${to} messageId=${messageId}`);
  return { sent: true, provider: 'brevo', messageId };
};

const sendEmail = async ({ to, subject, html, text, attachments }) => {
  try {
    if (!to) {
      return { skipped: true, reason: 'No recipient email address provided' };
    }

    const brevoApiKey = process.env.BREVO_API_KEY?.trim();
    if (brevoApiKey) {
      return await sendViaBrevo({
        to,
        subject,
        html,
        text,
        attachments,
        apiKey: brevoApiKey,
      });
    }

    const transporter = createTransporter();
    if (!transporter) {
      console.warn(
        'Email skipped: BREVO_API_KEY and SMTP credentials (EMAIL_USER / EMAIL_PASS) not configured'
      );
      return { skipped: true, reason: 'Email credentials missing' };
    }

    const senderEmail = process.env.EMAIL_USER?.trim();
    const mailOptions = {
      from: `"ATELIER" <${senderEmail}>`,
      to,
      subject,
      text: text || undefined,
      html,
    };

    if (Array.isArray(attachments) && attachments.length > 0) {
      mailOptions.attachments = attachments;
    }

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL_SMTP_SENT] to=${to} messageId=${info.messageId}`);

    return { sent: true, provider: 'smtp', messageId: info.messageId };
  } catch (error) {
    console.error(`Email delivery failed (${to}): ${error.message}`);
    return { sent: false, error: error.message };
  }
};

const sendOrderEmail = async ({
  to,
  customerName,
  order,
  type = 'CONFIRMATION',
  attachments,
}) => {
  try {
    const orderRef = `#ATL-${String(order._id).slice(-6).toUpperCase()}`;
    const subject =
      type === 'CANCELLED' || order.orderStatus === 'Cancelled'
        ? order.paymentStatus === 'Refunded' || order.refundStatus === 'INITIATED'
          ? `ATELIER — Order Cancelled & Refund Initiated ${orderRef}`
          : `ATELIER — Order Cancelled ${orderRef}`
        : type === 'STATUS_UPDATE'
        ? `ATELIER — Order ${orderRef} ${order.orderStatus}`
        : `ATELIER — Order Confirmation ${orderRef}`;

    const html = buildOrderEmailHtml({ order, customerName, type });
    return await sendEmail({ to, subject, html, attachments });
  } catch (error) {
    console.error(`Order email error: ${error.message}`);
    return { sent: false, error: error.message };
  }
};

const buildAdminNewOrderEmailHtml = ({ order, customerName, customerEmail }) => {
  const orderRef = `#ATL-${String(order._id).slice(-6).toUpperCase()}`;
  const addr = order.shippingAddress || {};
  const placedAt = new Date(order.createdAt || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const paymentBadge = `${String(order.paymentMethod || 'COD').toUpperCase()} - ${String(
    order.paymentStatus || 'Pending'
  ).toUpperCase()}`;

  const itemRows = (order.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #E5E0D8;vertical-align:top;">
          <div style="font-family:Georgia,'Playfair Display',serif;font-size:14px;color:#1A1A1A;">
            ${escapeHtml(item.title)}
          </div>
          <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#666666;margin-top:3px;">
            Color: ${escapeHtml(item.color)} | Size: ${escapeHtml(item.size)} | Qty: ${
        Number(item.quantity) || 1
      }
          </div>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #E5E0D8;text-align:right;vertical-align:top;font-size:13px;color:#1A1A1A;white-space:nowrap;">
          ${escapeHtml(formatINR((Number(item.price) || 0) * (Number(item.quantity) || 1)))}
        </td>
      </tr>
    `
    )
    .join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New Order Received — ${escapeHtml(orderRef)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF9F6;color:#1A1A1A;font-family:'Inter',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E5E0D8;">
          <tr>
            <td style="padding:26px 32px;border-bottom:1px solid #E5E0D8;background-color:#1A1A1A;color:#FAF9F6;">
              <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#D6CFC2;margin-bottom:6px;">
                ATELIER STUDIO ALERT
              </div>
              <div style="font-family:Georgia,'Playfair Display',serif;font-size:22px;font-weight:400;">
                New Order Received — ${escapeHtml(orderRef)} (${escapeHtml(formatINR(order.totalAmount))})
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 32px;background-color:#FAF9F6;border-bottom:1px solid #E5E0D8;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#666666;vertical-align:top;">
                    Order ID &amp; Time<br />
                    <span style="color:#1A1A1A;font-size:13px;display:inline-block;margin-top:4px;">${escapeHtml(orderRef)}</span><br />
                    <span style="color:#666666;font-size:11px;display:inline-block;margin-top:2px;">${escapeHtml(placedAt)} IST</span>
                  </td>
                  <td style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#666666;text-align:right;vertical-align:top;">
                    Payment Status<br />
                    <span style="color:#1A1A1A;font-size:13px;display:inline-block;margin-top:4px;font-weight:600;">${escapeHtml(paymentBadge)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 32px;border-bottom:1px solid #E5E0D8;">
              <div style="font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#666666;margin-bottom:8px;">
                Customer &amp; Shipping Destination
              </div>
              <div style="font-size:13px;line-height:1.6;color:#1A1A1A;">
                <strong>${escapeHtml(customerName || addr.fullName || 'Client')}</strong><br />
                Email: ${escapeHtml(customerEmail || 'N/A')} &nbsp;|&nbsp; Phone: ${escapeHtml(addr.phone || 'N/A')}<br />
                ${escapeHtml(addr.street || '')}<br />
                ${escapeHtml(addr.city || '')}, ${escapeHtml(addr.state || '')} — ${escapeHtml(addr.pincode || '')}
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 32px 8px 32px;">
              <div style="font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#666666;padding-bottom:8px;border-bottom:1px solid #1A1A1A;">
                Ordered Items
              </div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                ${itemRows}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 32px 26px 32px;background-color:#FAF9F6;border-top:1px solid #E5E0D8;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#1A1A1A;">
                    Total Order Amount
                  </td>
                  <td style="font-family:Georgia,'Playfair Display',serif;font-size:20px;color:#1A1A1A;text-align:right;">
                    ${escapeHtml(formatINR(order.totalAmount))}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
};

const sendAdminNewOrderEmail = async ({ order, customerName, customerEmail }) => {
  try {
    const adminEmail = (
      process.env.ADMIN_EMAIL ||
      process.env.SENDER_EMAIL ||
      process.env.EMAIL_USER ||
      ''
    ).trim();

    if (!adminEmail) {
      console.warn(
        'Admin new-order alert skipped: ADMIN_EMAIL, SENDER_EMAIL, or EMAIL_USER not configured'
      );
      return { skipped: true, reason: 'Admin recipient email missing' };
    }

    const orderRef = `#ATL-${String(order._id).slice(-6).toUpperCase()}`;
    const subject = `New Order Received — ${orderRef} (${formatINR(
      order.totalAmount
    )})`;
    const html = buildAdminNewOrderEmailHtml({
      order,
      customerName,
      customerEmail,
    });

    return await sendEmail({ to: adminEmail, subject, html });
  } catch (error) {
    console.error(`Admin order alert email error: ${error.message}`);
    return { sent: false, error: error.message };
  }
};

module.exports = {
  sendEmail,
  sendOrderEmail,
  sendAdminNewOrderEmail,
  buildOrderEmailHtml,
};
