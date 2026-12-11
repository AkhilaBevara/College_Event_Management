const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const certificatesDir = path.resolve(__dirname, '../uploads/certificates');
if (!fs.existsSync(certificatesDir)) {
  fs.mkdirSync(certificatesDir, { recursive: true });
}

/**
 * Generate a styled landscape PDF certificate for an attended student.
 * Returns { certificateNumber, relativePath, absolutePath }.
 */
function generateCertificatePdf({
  certificateNumber,
  studentName,
  studentId,
  department,
  eventTitle,
  eventCategory,
  eventDate,
  venueName,
  organizerName,
}) {
  return new Promise((resolve, reject) => {
    const filename = `cert-${certificateNumber}.pdf`;
    const absolutePath = path.join(certificatesDir, filename);
    const relativePath = `/uploads/certificates/${filename}`;

    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 40,
    });

    const stream = fs.createWriteStream(absolutePath);
    doc.pipe(stream);

    const width = doc.page.width;
    const height = doc.page.height;

    // Background & outer double border
    doc.rect(0, 0, width, height).fill('#fafaf9');
    doc
      .lineWidth(4)
      .strokeColor('#1e3a8a')
      .rect(24, 24, width - 48, height - 48)
      .stroke();
    doc
      .lineWidth(1.5)
      .strokeColor('#d97706')
      .rect(34, 34, width - 68, height - 68)
      .stroke();

    // Header
    doc
      .fillColor('#1e3a8a')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text('COLLEGE EVENT MANAGEMENT SYSTEM', 0, 68, { align: 'center' });

    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(34)
      .text('CERTIFICATE OF PARTICIPATION', 0, 102, { align: 'center' });

    // Divider line
    doc
      .moveTo(width / 2 - 120, 152)
      .lineTo(width / 2 + 120, 152)
      .lineWidth(2)
      .strokeColor('#d97706')
      .stroke();

    // Recipient
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(15)
      .text('This is to proudly certify that', 0, 178, { align: 'center' });

    doc
      .fillColor('#1e3a8a')
      .font('Helvetica-Bold')
      .fontSize(28)
      .text(studentName, 60, 208, { align: 'center', width: width - 120 });

    const subDetails = [studentId ? `ID: ${studentId}` : null, department || null]
      .filter(Boolean)
      .join('  |  ');
    if (subDetails) {
      doc
        .fillColor('#64748b')
        .font('Helvetica')
        .fontSize(12)
        .text(subDetails, 0, 244, { align: 'center' });
    }

    // Event description
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(15)
      .text('has successfully participated in the ' + (eventCategory || 'campus') + ' event', 0, 276, {
        align: 'center',
      });

    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(`"${eventTitle}"`, 60, 306, { align: 'center', width: width - 120 });

    const formattedDate = new Date(eventDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(13)
      .text(`Held on ${formattedDate}${venueName ? ` at ${venueName}` : ''}`, 0, 344, {
        align: 'center',
      });

    // Signatures & Metadata
    const sigY = height - 120;
    doc
      .moveTo(110, sigY)
      .lineTo(290, sigY)
      .lineWidth(1)
      .strokeColor('#64748b')
      .stroke();
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(organizerName || 'Event Organizer', 110, sigY + 8, { width: 180, align: 'center' });
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(10)
      .text('Event Organizer', 110, sigY + 24, { width: 180, align: 'center' });

    doc
      .moveTo(width - 290, sigY)
      .lineTo(width - 110, sigY)
      .lineWidth(1)
      .strokeColor('#64748b')
      .stroke();
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('Faculty Dean / Admin', width - 290, sigY + 8, { width: 180, align: 'center' });
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(10)
      .text('Authorized Signatory', width - 290, sigY + 24, { width: 180, align: 'center' });

    doc
      .fillColor('#94a3b8')
      .font('Helvetica')
      .fontSize(9)
      .text(`Certificate ID: ${certificateNumber}`, 0, height - 58, { align: 'center' });

    doc.end();

    stream.on('finish', () => {
      resolve({ certificateNumber, relativePath, absolutePath });
    });
    stream.on('error', reject);
  });
}

module.exports = { generateCertificatePdf, certificatesDir };
