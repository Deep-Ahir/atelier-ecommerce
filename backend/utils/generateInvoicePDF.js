const PDFDocument = require('pdfkit');

const formatInvoiceINR = (amount) => {
  const num = Math.round(Number(amount) || 0);
  return `INR ${num.toLocaleString('en-IN')}`;
};

/**
 * Generates a minimalist monochrome luxury PDF GST invoice in memory as a Buffer.
 * @param {Object} order - Mongoose Order document or plain object
 * @returns {Promise<Buffer>}
 */
const generateInvoicePDF = (order) =>
  new Promise((resolve, reject) => {
    try {
      if (!order) {
        return reject(new Error('Order object is required to generate invoice PDF'));
      }

      const doc = new PDFDocument({
        size: 'A4',
        margin: 46,
        info: {
          Title: `ATELIER Invoice ${order._id || ''}`,
          Author: 'ATELIER Digital House',
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const pageWidth = doc.page.width;
      const margin = 46;
      const contentWidth = pageWidth - margin * 2;
      const rightEdge = pageWidth - margin;

      const orderIdShort = String(order._id || '').slice(-6).toUpperCase();
      const invoiceNumber = `INV-${orderIdShort}`;
      const orderDate = order.createdAt
        ? new Date(order.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : new Date().toLocaleDateString('en-IN');

      // Warm Alabaster Header Band (#FAF9F6)
      doc.rect(0, 0, pageWidth, 122).fill('#FAF9F6');
      doc
        .moveTo(0, 122)
        .lineTo(pageWidth, 122)
        .lineWidth(0.75)
        .stroke('#E5E0D8');

      // Left Brand Header
      doc
        .fillColor('#1A1A1A')
        .font('Times-Roman')
        .fontSize(22)
        .text('A T E L I E R', margin, 40);

      doc
        .fillColor('#666666')
        .font('Helvetica')
        .fontSize(7.5)
        .text(
          'MINIMALIST LUXURY READY-TO-WEAR  |  MILANO / MUMBAI',
          margin,
          70
        )
        .text('GSTIN: 27AAACA1234F1Z5  |  CONCIERGE@ATELIER.IN', margin, 83);

      // Right Invoice Metadata
      doc
        .fillColor('#1A1A1A')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('TAX INVOICE', margin, 40, {
          width: contentWidth,
          align: 'right',
        });

      doc
        .fillColor('#444748')
        .font('Helvetica')
        .fontSize(8.5)
        .text(`Invoice No: ${invoiceNumber}`, margin, 58, {
          width: contentWidth,
          align: 'right',
        })
        .text(`Order ID: #ATL-${orderIdShort}`, margin, 72, {
          width: contentWidth,
          align: 'right',
        })
        .text(`Order Date: ${orderDate}`, margin, 86, {
          width: contentWidth,
          align: 'right',
        });

      // Shipping & Acquisition Box
      let y = 144;
      const boxHeight = 96;
      doc.rect(margin, y, contentWidth, boxHeight).lineWidth(0.75).stroke('#E5E0D8');
      doc
        .moveTo(margin + contentWidth / 2, y)
        .lineTo(margin + contentWidth / 2, y + boxHeight)
        .lineWidth(0.75)
        .stroke('#E5E0D8');

      const addr = order.shippingAddress || {};

      // Left Box: Customer Shipping Address
      doc
        .fillColor('#666666')
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text('SHIPPING DESTINATION', margin + 14, y + 14);

      doc
        .fillColor('#1A1A1A')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(String(addr.fullName || 'Client'), margin + 14, y + 30);

      doc
        .fillColor('#444748')
        .font('Helvetica')
        .fontSize(8.5)
        .text(String(addr.street || ''), margin + 14, y + 45, {
          width: contentWidth / 2 - 28,
          lineBreak: true,
        })
        .text(
          `${addr.city || ''}, ${addr.state || ''} - ${addr.pincode || ''}`,
          margin + 14,
          y + 62
        )
        .text(`Tel: ${addr.phone || ''}`, margin + 14, y + 76);

      // Right Box: Acquisition Metadata
      const rightColX = margin + contentWidth / 2 + 14;
      doc
        .fillColor('#666666')
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text('ACQUISITION DETAILS', rightColX, y + 14);

      doc
        .fillColor('#1A1A1A')
        .font('Helvetica')
        .fontSize(8.5)
        .text(`Invoice Number: ${invoiceNumber}`, rightColX, y + 30)
        .text(
          `Payment: ${order.paymentMethod || 'COD'} (${order.paymentStatus || 'Pending'})`,
          rightColX,
          y + 45
        )
        .text(`Status: ${order.orderStatus || 'Placed'}`, rightColX, y + 60);

      if (order.couponCode) {
        doc.text(`Applied Privilege: ${order.couponCode}`, rightColX, y + 75);
      }

      // Itemized Table Header
      y += boxHeight + 24;
      doc.rect(margin, y, contentWidth, 24).fill('#F4F3F1');
      doc
        .moveTo(margin, y)
        .lineTo(rightEdge, y)
        .lineWidth(0.75)
        .stroke('#1A1A1A');
      doc
        .moveTo(margin, y + 24)
        .lineTo(rightEdge, y + 24)
        .lineWidth(0.75)
        .stroke('#1A1A1A');

      const colGarment = margin + 8;
      const colSize = margin + 258;
      const colColor = margin + 306;
      const colQty = margin + 394;
      const colAmountWidth = 72;
      const colAmountX = rightEdge - 8 - colAmountWidth;

      doc.fillColor('#1A1A1A').font('Helvetica-Bold').fontSize(7.5);
      doc.text('GARMENT', colGarment, y + 8);
      doc.text('SIZE', colSize, y + 8);
      doc.text('COLOR', colColor, y + 8);
      doc.text('QTY', colQty, y + 8);
      doc.text('AMOUNT', colAmountX, y + 8, {
        width: colAmountWidth,
        align: 'right',
      });

      y += 24;

      // Itemized Rows
      const items = order.items || [];
      let itemsSubtotal = 0;

      items.forEach((item) => {
        const qty = Number(item.quantity) || 1;
        const unitPrice = Number(item.price) || 0;
        const lineTotal = qty * unitPrice;
        itemsSubtotal += lineTotal;

        const rowH = 30;
        if (y + rowH > doc.page.height - 170) {
          doc.addPage();
          y = margin;
        }

        doc
          .fillColor('#1A1A1A')
          .font('Times-Roman')
          .fontSize(9.5)
          .text(String(item.title || 'Garment'), colGarment, y + 10, {
            width: 240,
            ellipsis: true,
          });

        doc
          .fillColor('#444748')
          .font('Helvetica')
          .fontSize(8.5)
          .text(String(item.size || '-'), colSize, y + 10)
          .text(String(item.color || '-'), colColor, y + 10, {
            width: 82,
            ellipsis: true,
          })
          .text(String(qty), colQty + 4, y + 10);

        doc
          .fillColor('#1A1A1A')
          .font('Helvetica')
          .fontSize(8.5)
          .text(formatInvoiceINR(lineTotal), colAmountX, y + 10, {
            width: colAmountWidth,
            align: 'right',
          });

        doc
          .moveTo(margin, y + rowH)
          .lineTo(rightEdge, y + rowH)
          .lineWidth(0.5)
          .stroke('#E5E0D8');

        y += rowH;
      });

      // Totals & 18% GST Breakdown
      y += 20;
      const summaryLabelX = margin + 235;
      const summaryValWidth = 105;
      const summaryValX = rightEdge - 8 - summaryValWidth;

      const discountAmount = Number(order.discountAmount) || 0;
      const grandTotal =
        Number(order.totalAmount) ||
        Math.max(0, itemsSubtotal - discountAmount);
      const taxableValue = Math.round(grandTotal / 1.18);
      const totalGst = Math.max(0, grandTotal - taxableValue);
      const cgst = Math.floor(totalGst / 2);
      const sgst = totalGst - cgst;

      const drawSummaryRow = (label, value, { bold = false, muted = false } = {}) => {
        doc
          .fillColor(muted ? '#666666' : '#1A1A1A')
          .font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(bold ? 10 : 8.5);
        doc.text(label, summaryLabelX, y);
        doc.text(value, summaryValX, y, {
          width: summaryValWidth,
          align: 'right',
        });
        y += bold ? 20 : 16;
      };

      drawSummaryRow('Items Subtotal', formatInvoiceINR(itemsSubtotal));

      if (discountAmount > 0) {
        drawSummaryRow(
          `Promo Discount (${order.couponCode || 'PRIVILEGE'})`,
          `- ${formatInvoiceINR(discountAmount)}`
        );
      }

      drawSummaryRow('White-Glove Courier', 'Complimentary', { muted: true });

      doc
        .moveTo(summaryLabelX, y - 4)
        .lineTo(rightEdge, y - 4)
        .lineWidth(0.5)
        .stroke('#E5E0D8');
      y += 6;

      drawSummaryRow(
        'Taxable Value (Excl. 18% GST)',
        formatInvoiceINR(taxableValue),
        { muted: true }
      );
      drawSummaryRow('CGST (9% Included)', formatInvoiceINR(cgst), {
        muted: true,
      });
      drawSummaryRow('SGST (9% Included)', formatInvoiceINR(sgst), {
        muted: true,
      });

      doc
        .moveTo(summaryLabelX, y - 2)
        .lineTo(rightEdge, y - 2)
        .lineWidth(0.75)
        .stroke('#1A1A1A');
      y += 8;

      drawSummaryRow('GRAND TOTAL (INCL. ALL TAXES)', formatInvoiceINR(grandTotal), {
        bold: true,
      });

      // Footer
      const footerTop = doc.page.height - 64;
      doc.rect(0, footerTop, pageWidth, 64).fill('#FAF9F6');
      doc
        .moveTo(0, footerTop)
        .lineTo(pageWidth, footerTop)
        .lineWidth(0.75)
        .stroke('#E5E0D8');

      doc
        .fillColor('#666666')
        .font('Helvetica')
        .fontSize(7.5)
        .text(
          'ATELIER DIGITAL HOUSE  •  COMPUTER-GENERATED TAX INVOICE  •  REQUIRES NO SIGNATURE',
          margin,
          footerTop + 26,
          { width: contentWidth, align: 'center' }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

module.exports = {
  generateInvoicePDF,
};
