import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/AppError.js';

/** POST /api/contact — store a contact-form enquiry */
export const submit = asyncHandler(async (req, res) => {
  const { name, email, phone, message } = req.body;
  await prisma.contactMessage.create({
    data: { name, email, phone: phone || null, message },
  });
  res.status(201).json({ success: true, data: { message: 'Thanks for reaching out — we usually reply within one business day.' } });
});
