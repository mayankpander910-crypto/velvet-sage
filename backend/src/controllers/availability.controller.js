import { asyncHandler } from '../utils/AppError.js';
import { getDayAvailability, getMonthAvailability } from '../services/availability.service.js';

/** GET /api/availability?date=YYYY-MM-DD&duration=45&staffId=...&serviceIds=a,b */
export const day = asyncHandler(async (req, res) => {
  const { date, duration, staffId } = req.query;
  const serviceIds = req.query.serviceIds ? String(req.query.serviceIds).split(',').filter(Boolean) : [];
  const result = await getDayAvailability({ date, duration, staffId: staffId || null, serviceIds });
  res.json({ success: true, data: result });
});

/** GET /api/availability/month?month=YYYY-MM&duration=45&staffId=...&serviceIds=a,b */
export const month = asyncHandler(async (req, res) => {
  const { month: m, duration, staffId } = req.query;
  const serviceIds = req.query.serviceIds ? String(req.query.serviceIds).split(',').filter(Boolean) : [];
  const days = await getMonthAvailability({ month: m, duration, staffId: staffId || null, serviceIds });
  res.json({ success: true, data: days });
});
