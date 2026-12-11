const fs = require('fs');
const path = require('path');
const Certificate = require('../models/Certificate');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /api/certificates/my (Student)
const getMyCertificates = asyncHandler(async (req, res) => {
  const certificates = await Certificate.find({ student: req.user._id })
    .populate({
      path: 'event',
      select: 'title category startDate venue organizer',
      populate: [
        { path: 'venue', select: 'name' },
        { path: 'organizer', select: 'name clubName' },
      ],
    })
    .sort({ issuedAt: -1 });

  return sendSuccess(res, {
    message: 'Certificates fetched',
    data: certificates,
  });
});

// GET /api/certificates/:id/download (Student owner / Admin)
const downloadCertificate = asyncHandler(async (req, res) => {
  const cert = await Certificate.findById(req.params.id).populate('event', 'title');
  if (!cert) throw new ApiError(404, 'Certificate not found');

  if (
    req.user.role !== 'admin' &&
    String(cert.student) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'Not authorized to download this certificate');
  }

  const absolutePath = path.resolve(__dirname, '..', cert.filePath.replace(/^\//, ''));
  if (!fs.existsSync(absolutePath)) {
    throw new ApiError(404, 'Certificate PDF file not found on server');
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${cert.certificateNumber}.pdf"`
  );
  return res.sendFile(absolutePath);
});

module.exports = {
  getMyCertificates,
  downloadCertificate,
};
