/**
 * Database seed — run with `npm run seed`.
 *
 * Creates:
 *  - Salon settings (from defaults; edit later in Admin → Settings)
 *  - Salon opening hours (Mon–Sat 10:00–19:00, Sun closed; Thu late 10:00–20:00)
 *  - Service categories + services (original content for Velvet & Sage)
 *  - Stylists with assigned services + individual working hours
 *  - Gallery images and showcase reviews
 *  - The initial admin account from ADMIN_EMAIL / ADMIN_PASSWORD env vars
 *    (never hard-code production credentials — they come from the environment)
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();
const prisma = new PrismaClient();

const toDbDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

async function main() {
  console.log('→ Seeding settings');
  const settings = {
    salonName: 'Velvet & Sage Hair Studio',
    tagline: 'Hair Studio · Vadodara',
    phone: '+91 98250 12345',
    whatsappNumber: '919825012345',
    email: 'hello@velvetsage.in',
    addressLine1: '104, Sage Arcade, Gotri–Sevasi Road',
    addressLine2: 'Vadodara, Gujarat 390021',
    mapQuery: 'Gotri Sevasi Road Vadodara Gujarat 390021',
    instagramUrl: 'https://instagram.com/velvetsagehair',
    facebookUrl: 'https://facebook.com/velvetsagehair',
    currency: 'INR',
    currencySymbol: '₹',
    timezone: 'Asia/Kolkata',
    locale: 'en-IN',
    bookingIntervalMinutes: 15,
    defaultBufferMinutes: 10,
    minLeadTimeMinutes: 120,
    maxAdvanceDays: 45,
    maxServicesPerBooking: 3,
    autoConfirmBookings: false,
    showVerifiedReviews: false,
  };
  for (const [key, value] of Object.entries(settings)) {
    const exists = await prisma.setting.findUnique({ where: { key } });
    if (!exists) await prisma.setting.create({ data: { key, value: JSON.stringify(value) } });
  }

  console.log('→ Seeding opening hours');
  // dayOfWeek 0 = Sunday
  const hours = [
    { dayOfWeek: 0, isClosed: true, openMinute: 0, closeMinute: 0 },
    { dayOfWeek: 1, isClosed: false, openMinute: 600, closeMinute: 1140 }, // Mon 10:00–19:00
    { dayOfWeek: 2, isClosed: false, openMinute: 600, closeMinute: 1140 },
    { dayOfWeek: 3, isClosed: false, openMinute: 600, closeMinute: 1140 },
    { dayOfWeek: 4, isClosed: false, openMinute: 600, closeMinute: 1200 }, // Thu 10:00–20:00
    { dayOfWeek: 5, isClosed: false, openMinute: 600, closeMinute: 1200 }, // Fri
    { dayOfWeek: 6, isClosed: false, openMinute: 540, closeMinute: 1200 }, // Sat 09:00–20:00
  ];
  for (const h of hours) {
    await prisma.salonHour.upsert({ where: { dayOfWeek: h.dayOfWeek }, update: h, create: h });
  }

  console.log('→ Seeding categories & services');
  const categories = [
    { name: 'Haircuts', slug: 'haircuts', description: 'Precision cuts tailored to your face, hair type and lifestyle.', imageUrl: '/images/svc-cutting.jpg', sortOrder: 1 },
    { name: 'Colour & Highlights', slug: 'colour', description: 'From sun-kissed balayage to full transformations — colour crafted to last.', imageUrl: '/images/svc-colour.jpg', sortOrder: 2 },
    { name: 'Styling', slug: 'styling', description: 'Blowouts, event hair and occasion styling for every celebration.', imageUrl: '/images/svc-styling.jpg', sortOrder: 3 },
    { name: 'Treatments', slug: 'treatments', description: 'Restorative rituals that bring shine and strength back to your hair.', imageUrl: '/images/svc-treatments.jpg', sortOrder: 4 },
  ];
  const cats = {};
  for (const c of categories) {
    cats[c.slug] = await prisma.serviceCategory.upsert({
      where: { slug: c.slug }, update: { name: c.name, description: c.description, imageUrl: c.imageUrl, sortOrder: c.sortOrder, isActive: true }, create: c,
    });
  }

  const services = [
    // Haircuts
    { slug: 'ladies-haircut', category: 'haircuts', name: 'Ladies Haircut', price: 650, durationMinutes: 45, description: 'Consultation, wash, precision cut and a smooth blow-dry finish.', imageUrl: '/images/svc-cutting.jpg', featured: true },
    { slug: 'wash-cut-blowdry', category: 'haircuts', name: 'Wash, Cut & Blowdry', price: 900, durationMinutes: 60, description: 'Our signature wash-and-cut with a full blow-dry styled to your vibe.', imageUrl: '/images/gallery-16.jpg', featured: false },
    { slug: 'mens-haircut', category: 'haircuts', name: 'Men’s Haircut', price: 400, durationMinutes: 30, description: 'Clean, considered cuts — scissor or clipper — finished with a wash and style.', imageUrl: '/images/gallery-15.jpg', featured: false },
    { slug: 'kids-haircut', category: 'haircuts', name: 'Kids’ Haircut (under 12)', price: 350, durationMinutes: 25, description: 'Gentle, patient first cuts and trims in a relaxed chair.', imageUrl: '/images/gallery-3.jpg', featured: false },
    { slug: 'fringe-trim', category: 'haircuts', name: 'Fringe Trim', price: 200, durationMinutes: 15, description: 'A quick refresh for your fringe between full cuts.', imageUrl: '/images/gallery-7.jpg', featured: false },
    // Colour
    { slug: 'global-colour', category: 'colour', name: 'Global Colour', price: 2800, durationMinutes: 120, description: 'Full-head colour in your chosen shade, finished with a wash and blow-dry.', imageUrl: '/images/svc-colour.jpg', featured: true },
    { slug: 'root-touch-up', category: 'colour', name: 'Root Touch-Up', price: 1800, durationMinutes: 90, description: 'Seamless regrowth coverage that blends into your existing colour.', imageUrl: '/images/gallery-11.jpg', featured: false },
    { slug: 'balayage-package', category: 'colour', name: 'Balayage Package', price: 5500, durationMinutes: 180, description: 'Hand-painted, lived-in colour with a soft, sunlit melt. Includes toner and blow-dry.', imageUrl: '/images/gallery-9.jpg', featured: true },
    { slug: 'partial-highlights', category: 'colour', name: 'Partial Highlights', price: 4200, durationMinutes: 150, description: 'Face-framing dimension around the crown and hairline, with toner and style.', imageUrl: '/images/gallery-5.jpg', featured: false },
    { slug: 'fullhead-highlights', category: 'colour', name: 'Full-Head Highlights', price: 6200, durationMinutes: 210, description: 'All-over brightness from root to tip, toned and styled to finish.', imageUrl: '/images/gallery-2.jpg', featured: false },
    { slug: 'keratin-smoothing', category: 'colour', name: 'Keratin Smoothing', price: 4500, durationMinutes: 150, description: 'Frizz-taming smoothing treatment for glassy, manageable hair for months.', imageUrl: '/images/gallery-15.jpg', featured: false },
    // Styling
    { slug: 'blowdry', category: 'styling', name: 'Blow-Dry & Style', price: 800, durationMinutes: 45, description: 'A bouncy, polished blowout — smooth, wavy or voluminous, your call.', imageUrl: '/images/svc-styling.jpg', featured: true },
    { slug: 'curls-waves', category: 'styling', name: 'Curls & Waves Styling', price: 1200, durationMinutes: 60, description: 'Tonged curls or soft waves set to last through the night.', imageUrl: '/images/gallery-14.jpg', featured: false },
    { slug: 'event-updo', category: 'styling', name: 'Event Updo', price: 2200, durationMinutes: 75, description: 'Occasion hair — bridal-inspired updos, braids and elegant chignons.', imageUrl: '/images/svc-updo.jpg', featured: false },
    { slug: 'bridal-hair-trial', category: 'styling', name: 'Bridal Hair (trial + day)', price: 8500, durationMinutes: 180, description: 'A full trial session plus wedding-day styling with touch-up kit.', imageUrl: '/images/gallery-17.jpg', featured: false },
    // Treatments
    { slug: 'hair-spa', category: 'treatments', name: 'Hair Spa Ritual', price: 1400, durationMinutes: 60, description: 'Deep-conditioning mask, scalp massage and steam to reset tired hair.', imageUrl: '/images/svc-treatments.jpg', featured: true },
    { slug: 'deep-conditioning', category: 'treatments', name: 'Deep Conditioning Mask', price: 900, durationMinutes: 40, description: 'Intensive repair for dry, coloured or heat-stressed hair.', imageUrl: '/images/gallery-10.jpg', featured: false },
    { slug: 'scalp-detox', category: 'treatments', name: 'Scalp Detox', price: 1100, durationMinutes: 45, description: 'Clarifying scalp treatment that removes buildup and restores balance.', imageUrl: '/images/gallery-8.jpg', featured: false },
    { slug: 'hair-extensions-consult', category: 'treatments', name: 'Hair Extensions Consultation', price: 0, durationMinutes: 20, description: 'Complimentary consultation for tape-in, keratin bond or weft extensions.', imageUrl: '/images/extensions.jpg', featured: false },
  ];
  const svc = {};
  for (let i = 0; i < services.length; i++) {
    const s = services[i];
    svc[s.slug] = await prisma.service.upsert({
      where: { slug: s.slug },
      update: { name: s.name, description: s.description, price: s.price, durationMinutes: s.durationMinutes, imageUrl: s.imageUrl, isFeatured: s.featured, isActive: true, categoryId: cats[s.category].id, sortOrder: i },
      create: { slug: s.slug, name: s.name, description: s.description, price: s.price, durationMinutes: s.durationMinutes, imageUrl: s.imageUrl, isFeatured: s.featured, isActive: true, categoryId: cats[s.category].id, sortOrder: i },
    });
  }

  console.log('→ Seeding stylists');
  const staffData = [
    {
      name: 'Anaya Desai', title: 'Founder & Creative Director', sortOrder: 1, photoUrl: '/images/staff-anaya.jpg',
      bio: 'Anaya founded Velvet & Sage in 2016 with a simple belief — great hair begins with genuinely listening. With 14 years behind the chair, she is a master colourist who loves lived-in blondes and confident, wearable transformations.',
      services: ['ladies-haircut', 'wash-cut-blowdry', 'global-colour', 'root-touch-up', 'balayage-package', 'partial-highlights', 'fullhead-highlights', 'keratin-smoothing', 'blowdry', 'event-updo', 'bridal-hair-trial', 'hair-spa'],
      days: [1, 2, 3, 4, 5, 6],
    },
    {
      name: 'Meera Joshi', title: 'Senior Stylist · Colour Specialist', sortOrder: 2, photoUrl: '/images/staff-meera.jpg',
      bio: 'Meera trained in Mumbai and Ahmedabad and has spent a decade perfecting dimensional colour. Balayage, babylights and corrective colour are her happy place — and she will absolutely talk you into a fringe.',
      services: ['ladies-haircut', 'wash-cut-blowdry', 'mens-haircut', 'global-colour', 'root-touch-up', 'balayage-package', 'partial-highlights', 'fullhead-highlights', 'keratin-smoothing', 'blowdry', 'curls-waves', 'event-updo', 'deep-conditioning', 'hair-spa'],
      days: [1, 2, 3, 4, 6],
    },
    {
      name: 'Rhea Kapadia', title: 'Stylist · Extensions & Treatment Expert', sortOrder: 3, photoUrl: '/images/staff-rhea.jpg',
      bio: 'Rhea is our go-to for hair health. From scalp detoxes and spa rituals to tape-in and keratin-bond extensions, she pairs technical precision with a calm, unhurried chair. Extension consultations with Rhea are always complimentary.',
      services: ['ladies-haircut', 'mens-haircut', 'kids-haircut', 'fringe-trim', 'blowdry', 'curls-waves', 'event-updo', 'hair-spa', 'deep-conditioning', 'scalp-detox', 'hair-extensions-consult', 'keratin-smoothing'],
      days: [2, 3, 4, 5, 6],
    },
    {
      name: 'Kian Shah', title: 'Barber & Stylist', sortOrder: 4, photoUrl: '/images/staff-kian.jpg',
      bio: 'Kian brings sharp, modern barbering to the studio — textured crops, classic scissor cuts and clean fades, always finished with a hot-towel wash and a considered style.',
      services: ['mens-haircut', 'kids-haircut', 'fringe-trim', 'wash-cut-blowdry'],
      days: [1, 2, 3, 4, 5],
    },
  ];

  for (const s of staffData) {
    const existing = await prisma.staff.findFirst({ where: { name: s.name } });
    const staff = existing || await prisma.staff.create({
      data: { name: s.name, title: s.title, bio: s.bio, photoUrl: s.photoUrl, sortOrder: s.sortOrder, isActive: true },
    });
    if (existing) {
      await prisma.staff.update({ where: { id: existing.id }, data: { title: s.title, bio: s.bio, photoUrl: s.photoUrl, sortOrder: s.sortOrder } });
    }
    // Services
    await prisma.staffService.deleteMany({ where: { staffId: staff.id } });
    for (const slug of s.services) {
      if (svc[slug]) await prisma.staffService.create({ data: { staffId: staff.id, serviceId: svc[slug].id } });
    }
    // Working hours (Thu + Fri late, Sat long day, others 10–19)
    await prisma.staffWorkingHour.deleteMany({ where: { staffId: staff.id } });
    for (const d of s.days) {
      let start = 600, end = 1140;
      if (d === 4 || d === 5) end = 1200;
      if (d === 6) { start = 540; end = 1200; }
      await prisma.staffWorkingHour.create({ data: { staffId: staff.id, dayOfWeek: d, startMinute: start, endMinute: end } });
    }
  }

  console.log('→ Seeding showcase reviews');
  const showcase = [
    { authorName: 'Priya Mehta', rating: 5, comment: '“I walked in nervous about a big colour change and walked out feeling like the best version of myself. The balayage is soft, grown-out and exactly what I asked for. The studio itself is so calm — it feels like a little retreat.”', sortOrder: 1 },
    { authorName: 'Sneha Trivedi', rating: 5, comment: '“Anaya took the time to actually understand my hair history before touching a single strand. Three months later my colour is still gorgeous and my hair is healthier than it’s been in years. Worth every rupee.”', sortOrder: 2 },
    { authorName: 'Kavita Nair', rating: 5, comment: '“Booked a hair spa and blow-dry before my sister’s wedding and the whole experience was lovely — warm welcome, zero rush, and my hair held its bounce for three full days. Already booked my next visit.”', sortOrder: 3 },
    { authorName: 'Dhruvi Patel', rating: 5, comment: '“I’ve been to a lot of salons in Vadodara and this is the first one where the stylist listened to everything I said. Meera nailed my curtain bangs and the cut has grown out beautifully on my thick, wavy hair. 10/10.”', sortOrder: 4 },
    { authorName: 'Rohan Bhatt', rating: 5, comment: '“Clean, stylish and genuinely friendly. Kian gave me the best scissor cut I’ve had — sharp, easy to style at home, and he explained exactly how to keep it looking fresh. Parking is easy too, which is a bonus!”', sortOrder: 5 },
  ];
  for (const r of showcase) {
    const existing = await prisma.review.findFirst({ where: { authorName: r.authorName, isShowcase: true } });
    if (!existing) await prisma.review.create({ data: { ...r, isShowcase: true, isApproved: true } });
  }

  console.log('→ Seeding gallery');
  const gallery = [
    { url: '/images/gallery-1.jpg', alt: 'Hair colour bowl and brush at Velvet & Sage', category: 'Behind the scenes', sortOrder: 1 },
    { url: '/images/gallery-2.jpg', alt: 'Long layered highlighted hair styled after a salon visit', category: 'Colour', sortOrder: 2 },
    { url: '/images/gallery-3.jpg', alt: 'Soft curled blow-dry with warm brown tones', category: 'Styling', sortOrder: 3 },
    { url: '/images/gallery-4.jpg', alt: 'Stylist finishing a glossy blow-dry by the window', category: 'Behind the scenes', sortOrder: 4 },
    { url: '/images/gallery-5.jpg', alt: 'Face-framing highlights from behind', category: 'Colour', sortOrder: 5 },
    { url: '/images/gallery-6.jpg', alt: 'Salon interior with styling chairs and mirrors', category: 'Studio', sortOrder: 6 },
    { url: '/images/gallery-7.jpg', alt: 'Textured lob haircut in natural light', category: 'Haircuts', sortOrder: 7 },
    { url: '/images/gallery-8.jpg', alt: 'Shampoo and conditioning bottles in the studio', category: 'Studio', sortOrder: 8 },
    { url: '/images/gallery-9.jpg', alt: 'Balayage waves flowing over a dark top', category: 'Colour', sortOrder: 9 },
    { url: '/images/gallery-10.jpg', alt: 'Hair washing in the shampoo basin', category: 'Behind the scenes', sortOrder: 10 },
    { url: '/images/gallery-11.jpg', alt: 'Copper waves styled from behind', category: 'Colour', sortOrder: 11 },
    { url: '/images/gallery-12.jpg', alt: 'Auburn hair styled in soft curls', category: 'Colour', sortOrder: 12 },
    { url: '/images/gallery-13.jpg', alt: 'Blonde waves with dimension and shine', category: 'Colour', sortOrder: 13 },
    { url: '/images/gallery-14.jpg', alt: 'Soft glam waves from the side', category: 'Styling', sortOrder: 14 },
    { url: '/images/gallery-15.jpg', alt: 'Keratin smoothing treatment in progress', category: 'Treatments', sortOrder: 15 },
    { url: '/images/gallery-16.jpg', alt: 'Long smooth hair after a keratin treatment', category: 'Treatments', sortOrder: 16 },
    { url: '/images/gallery-17.jpg', alt: 'Blonde bridal updo with soft tendrils', category: 'Styling', sortOrder: 17 },
    { url: '/images/gallery-18.jpg', alt: 'Occasion hair with fresh flowers', category: 'Styling', sortOrder: 18 },
  ];
  for (const g of gallery) {
    const existing = await prisma.galleryImage.findFirst({ where: { url: g.url } });
    if (!existing) await prisma.galleryImage.create({ data: { ...g, isActive: true } });
  }

  console.log('→ Seeding admin account from env');
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) {
    console.warn('  ⚠ ADMIN_EMAIL / ADMIN_PASSWORD missing or too short (<10 chars) — skipping admin account creation.');
    console.warn('    Set them in backend/.env and re-run `npm run seed`.');
  } else {
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      console.log(`  ✓ Admin ${email} already exists`);
    } else {
      await prisma.adminUser.create({
        data: {
          email,
          name: process.env.ADMIN_NAME || 'Salon Admin',
          passwordHash: await bcrypt.hash(password, 12),
          role: 'SUPER_ADMIN',
        },
      });
      console.log(`  ✓ Created admin ${email}`);
    }
  }

  console.log('✔ Seed complete');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
