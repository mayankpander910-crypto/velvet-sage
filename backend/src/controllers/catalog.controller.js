import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/AppError.js';
import { getPublicSettings, getSettings } from '../services/settings.service.js';

/**
 * Public catalog endpoints — everything the storefront needs to render
 * the Services page, the booking wizard and site-wide contact details.
 */

/** GET /api/catalog/services — active categories with their active services */
export const listServices = asyncHandler(async (_req, res) => {
  const categories = await prisma.serviceCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      services: {
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { staff: { select: { staffId: true } } },
      },
    },
  });
  res.json({
    success: true,
    data: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      imageUrl: c.imageUrl,
      services: c.services.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        description: s.description,
        price: Number(s.price),
        durationMinutes: s.durationMinutes,
        imageUrl: s.imageUrl,
        isFeatured: s.isFeatured,
        staffIds: s.staff.map((x) => x.staffId),
      })),
    })),
  });
});

/** GET /api/catalog/staff — active stylists with services they perform, working days */
export const listStaff = asyncHandler(async (_req, res) => {
  const staff = await prisma.staff.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      services: { select: { serviceId: true } },
      workingHours: { select: { dayOfWeek: true, startMinute: true, endMinute: true } },
    },
  });
  res.json({
    success: true,
    data: staff.map((s) => ({
      id: s.id,
      name: s.name,
      title: s.title,
      bio: s.bio,
      photoUrl: s.photoUrl,
      serviceIds: s.services.map((x) => x.serviceId),
      workingDays: s.workingHours.map((w) => w.dayOfWeek),
    })),
  });
});

/** GET /api/catalog/settings — public salon settings (no secrets) */
export const publicSettings = asyncHandler(async (_req, res) => {
  const settings = await getPublicSettings();
  res.json({ success: true, data: settings });
});

/** GET /api/catalog/hours — salon opening hours for the footer/contact page */
export const publicHours = asyncHandler(async (_req, res) => {
  const hours = await prisma.salonHour.findMany({ orderBy: { dayOfWeek: 'asc' } });
  res.json({
    success: true,
    data: hours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      isClosed: h.isClosed,
      openMinute: h.openMinute,
      closeMinute: h.closeMinute,
    })),
  });
});

/** GET /api/catalog/gallery — active gallery images */
export const publicGallery = asyncHandler(async (_req, res) => {
  const images = await prisma.galleryImage.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });
  res.json({ success: true, data: images });
});

/** GET /api/catalog/reviews — verified reviews (when enabled) or showcase reviews */
export const publicReviews = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  const rows = await prisma.review.findMany({
    where: settings.showVerifiedReviews ? { isApproved: true } : { isShowcase: true },
    orderBy: settings.showVerifiedReviews ? { createdAt: 'desc' } : { sortOrder: 'asc' },
    take: 24,
  });
  res.json({
    success: true,
    data: rows.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, authorName: r.authorName, createdAt: r.createdAt })),
  });
});
