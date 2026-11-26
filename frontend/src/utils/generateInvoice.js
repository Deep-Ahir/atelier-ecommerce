import { jsPDF } from 'jspdf';

const formatInvoiceINR = (amount) => {
  const num = Math.round(Number(amount) || 0);
  return `INR ${num.toLocaleString('en-IN')}`;
};

export const generateInvoice = (order) => {
  if (!order) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const orderIdShort = `ATL-${String(order._id || '').slice(-6).toUpperCase()}`;
  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN');

  // Warm Alabaster Header Band (#FAF9F6)
  doc.setFillColor(250, 249, 246);
  doc.rect(0, 0, pageWidth, 44, 'F');
  doc.setDrawColor(229, 224, 216);
  doc.setLineWidth(0.35);
  doc.line(0, 44, pageWidth, 44);

  // Brand Header
  doc.setTextColor(26, 26, 26);
  doc.setFont('times', 'normal');
  doc.setFontSize(22);
  doc.text('A T E L I E R', margin, 21);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(102, 102, 102);
  doc.text('MINIMALIST LUXURY READY-TO-WEAR  |  MILANO / MUMBAI', margin, 28);
  doc.text('GSTIN: 27AAACA1234F1Z5  |  CONCIERGE@ATELIER.IN', margin, 33);

  // Invoice Title on Right
  doc.setTextColor(26, 26, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('TAX INVOICE', pageWidth - margin, 20, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(68, 71, 72);
  doc.text(`Order Ref: #${orderIdShort}`, pageWidth - margin, 27, {
    align: 'right',
  });
  doc.text(`Date: ${orderDate}`, pageWidth - margin, 33, { align: 'right' });

  // Order & Shipping Meta Box
  let y = 54;
  doc.setDrawColor(229, 224, 216);
  doc.rect(margin, y, contentWidth, 34);
  doc.line(margin + contentWidth / 2, y, margin + contentWidth / 2, y + 34);

  const addr = order.shippingAddress || {};

  // Left: Shipping Destination
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(102, 102, 102);
  doc.text('SHIPPING DESTINATION', margin + 5, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(26, 26, 26);
  doc.text(String(addr.fullName || 'Client'), margin + 5, y + 13);

  doc.setFontSize(8);
  doc.setTextColor(68, 71, 72);
  const streetLines = doc.splitTextToSize(
    `${addr.street || ''}`,
    contentWidth / 2 - 10
  );
  doc.text(streetLines.slice(0, 1), margin + 5, y + 18.5);
  doc.text(
    `${addr.city || ''}, ${addr.state || ''} - ${addr.pincode || ''}`,
    margin + 5,
    y + 23.5
  );
  doc.text(`Tel: ${addr.phone || ''}`, margin + 5, y + 28.5);

  // Right: Acquisition Details
  const rightColX = margin + contentWidth / 2 + 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(102, 102, 102);
  doc.text('ACQUISITION METADATA', rightColX, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(26, 26, 26);
  doc.text(`Order ID: #${orderIdShort}`, rightColX, y + 13.5);
  doc.text(
    `Payment: ${order.paymentMethod || 'COD'} (${order.paymentStatus || 'Pending'})`,
    rightColX,
    y + 19
  );
  doc.text(`Fulfillment: ${order.orderStatus || 'Placed'}`, rightColX, y + 24.5);
  if (order.couponCode) {
    doc.text(`Applied Privilege: ${order.couponCode}`, rightColX, y + 30);
  }

  // Itemized Table Header
  y += 46;
  doc.setFillColor(244, 243, 241);
  doc.rect(margin, y, contentWidth, 9, 'F');
  doc.setDrawColor(26, 26, 26);
  doc.line(margin, y, pageWidth - margin, y);
  doc.line(margin, y + 9, pageWidth - margin, y + 9);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(26, 26, 26);

  const colGarment = margin + 3;
  const colSize = margin + 92;
  const colColor = margin + 110;
  const colQty = margin + 142;
  const colAmount = pageWidth - margin - 3;

  doc.text('GARMENT', colGarment, y + 6);
  doc.text('SIZE', colSize, y + 6);
  doc.text('COLOR', colColor, y + 6);
  doc.text('QTY', colQty, y + 6);
  doc.text('AMOUNT', colAmount, y + 6, { align: 'right' });

  y += 9;

  // Item Rows
  const items = order.items || [];
  let itemsSubtotal = 0;

  items.forEach((item) => {
    const qty = Number(item.quantity) || 1;
    const unitPrice = Number(item.price) || 0;
    const lineTotal = qty * unitPrice;
    itemsSubtotal += lineTotal;

    const rowHeight = 12;
    if (y + rowHeight > 245) {
      doc.addPage();
      y = 20;
    }

    doc.setFont('times', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(26, 26, 26);
    const titleText = doc.splitTextToSize(String(item.title || 'Garment'), 84);
    doc.text(titleText[0], colGarment, y + 7.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(68, 71, 72);
    doc.text(String(item.size || '-'), colSize, y + 7.5);
    doc.text(String(item.color || '-').slice(0, 16), colColor, y + 7.5);
    doc.text(String(qty), colQty + 2, y + 7.5);

    doc.setTextColor(26, 26, 26);
    doc.text(formatInvoiceINR(lineTotal), colAmount, y + 7.5, {
      align: 'right',
    });

    doc.setDrawColor(229, 224, 216);
    doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
    y += rowHeight;
  });

  // Totals & 18% GST Breakdown
  y += 8;
  const summaryX = margin + 90;
  const valX = pageWidth - margin - 3;

  const discountAmount = Number(order.discountAmount) || 0;
  const grandTotal = Number(order.totalAmount) || Math.max(0, itemsSubtotal - discountAmount);
  const taxableValue = Math.round(grandTotal / 1.18);
  const totalGst = Math.max(0, grandTotal - taxableValue);
  const cgst = Math.floor(totalGst / 2);
  const sgst = totalGst - cgst;

  const drawSummaryLine = (label, value, bold = false, muted = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 8.5);
    doc.setTextColor(muted ? 102 : 26, muted ? 102 : 26, muted ? 102 : 26);
    doc.text(label, summaryX, y);
    doc.text(value, valX, y, { align: 'right' });
    y += bold ? 7 : 5.8;
  };

  drawSummaryLine('Items Subtotal', formatInvoiceINR(itemsSubtotal));

  if (discountAmount > 0) {
    drawSummaryLine(
      `Promo Discount (${order.couponCode || 'PRIVILEGE'})`,
      `- ${formatInvoiceINR(discountAmount)}`
    );
  }

  drawSummaryLine('White-Glove Courier', 'Complimentary', false, true);

  doc.setDrawColor(229, 224, 216);
  doc.line(summaryX, y - 2, pageWidth - margin, y - 2);
  y += 3;

  drawSummaryLine('Taxable Value (Excl. 18% GST)', formatInvoiceINR(taxableValue), false, true);
  drawSummaryLine('CGST (9% Included)', formatInvoiceINR(cgst), false, true);
  drawSummaryLine('SGST (9% Included)', formatInvoiceINR(sgst), false, true);

  doc.setDrawColor(26, 26, 26);
  doc.line(summaryX, y - 1.5, pageWidth - margin, y - 1.5);
  y += 4.5;

  drawSummaryLine('GRAND TOTAL (INCL. ALL TAXES)', formatInvoiceINR(grandTotal), true);

  // Footer
  const footerY = 276;
  doc.setFillColor(250, 249, 246);
  doc.rect(0, footerY - 8, pageWidth, 30, 'F');
  doc.setDrawColor(229, 224, 216);
  doc.line(0, footerY - 8, pageWidth, footerY - 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(102, 102, 102);
  doc.text(
    'ATELIER DIGITAL HOUSE  •  THIS IS A COMPUTER-GENERATED TAX INVOICE & REQUIRES NO SIGNATURE.',
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );

  doc.save(`ATELIER-Invoice-${orderIdShort}.pdf`);
};
