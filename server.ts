/**
 * Isolated design-preview Express server for the RIFAD Mobile-First UI/UX Redesign.
 * Serves realistic synthetic Saudi livestock data matching the existing RIFAD API contracts
 * without connecting to any production database or altering backend business logic.
 */
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDefaultCmsDocs } from './src/lib/cms/defaults';
import { createDefaultSiteCustomization } from './src/lib/site-customization';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '5mb' }));

const now = new Date();
const isoAgo = (minutes: number) => new Date(now.getTime() - minutes * 60 * 1000).toISOString();

const categories = [
  { id: 'cat_sheep', name: 'الأغنام', slug: 'sheep', parentId: null, sortOrder: 1, description: 'نعيمي وحري ونجدي وسواكني' },
  { id: 'cat_goats', name: 'الماعز', slug: 'goats', parentId: null, sortOrder: 2, description: 'عارضي وشامي وحجازي' },
  { id: 'cat_camels', name: 'الإبل', slug: 'camels', parentId: null, sortOrder: 3, description: 'مغاتير ومجاهيم وحيران' },
  { id: 'cat_cattle', name: 'الأبقار', slug: 'cattle', parentId: null, sortOrder: 4, description: 'عجول وحلوب وأبقار لحم' },
  { id: 'cat_breeding', name: 'الفحول والإنتاج', slug: 'breeding', parentId: null, sortOrder: 5, description: 'فحول منتجة ونوادر ومزاين' },
  { id: 'sub_naimi', name: 'نعيمي', slug: 'naimi', parentId: 'cat_sheep', sortOrder: 1 },
  { id: 'sub_harri', name: 'حري', slug: 'harri', parentId: 'cat_sheep', sortOrder: 2 },
  { id: 'sub_najdi', name: 'نجدي', slug: 'najdi', parentId: 'cat_sheep', sortOrder: 3 },
  { id: 'sub_sawakni', name: 'سواكني', slug: 'sawakni', parentId: 'cat_sheep', sortOrder: 4 },
  { id: 'sub_ardhi', name: 'عارضي', slug: 'ardhi', parentId: 'cat_goats', sortOrder: 1 },
  { id: 'sub_show', name: 'فحول منتجة', slug: 'show-sires', parentId: 'cat_breeding', sortOrder: 1 },
];

const regions = [
  { id: 'reg_riyadh', name: 'الرياض', parentId: null, sortOrder: 1 },
  { id: 'reg_makkah', name: 'مكة المكرمة', parentId: null, sortOrder: 2 },
  { id: 'reg_eastern', name: 'المنطقة الشرقية', parentId: null, sortOrder: 3 },
  { id: 'reg_qassim', name: 'القصيم', parentId: null, sortOrder: 4 },
  { id: 'reg_madinah', name: 'المدينة المنورة', parentId: null, sortOrder: 5 },
  { id: 'reg_asir', name: 'عسير', parentId: null, sortOrder: 6 },
  { id: 'reg_tabuk', name: 'تبوك', parentId: null, sortOrder: 7 },
  { id: 'reg_hail', name: 'حائل', parentId: null, sortOrder: 8 },
];

const breeds = [
  {
    id: 'brd_naimi',
    categoryId: 'cat_sheep',
    name: 'نعيمي',
    slug: 'naimi',
    origin: 'شمال ووسط المملكة',
    summary: 'من أكثر السلالات طلباً للذبائح والمناسبات لجودة لحمها وتوازن دهنها.',
    avgWeightKg: '42 - 68 كجم',
    priceRangeSar: '1,450 - 2,400 ر.س',
    imageUrl: '/src/assets/images/breed_naimi_sheep_1794608169331.webp',
    characteristics: ['جودة لحم عالية', 'مناسبة للضيافة', 'تحمّل ممتاز للحرارة'],
  },
  {
    id: 'brd_harri',
    categoryId: 'cat_sheep',
    name: 'حري',
    slug: 'harri',
    origin: 'الحجاز وتهامة',
    summary: 'سلالة أصيلة مشهورة ببياض الصوف وطراوة اللحم وسرعة التسمين.',
    avgWeightKg: '38 - 62 كجم',
    priceRangeSar: '1,250 - 2,100 ر.س',
    imageUrl: '/src/assets/images/breed_harri_sheep_1794608169989.webp',
    characteristics: ['مناسبة للولائم', 'صوف أبيض نقي', 'إقبال مرتفع'],
  },
  {
    id: 'brd_najdi',
    categoryId: 'cat_sheep',
    name: 'نجدي',
    slug: 'najdi',
    origin: 'منطقة نجد',
    summary: 'الأصالة النجدية بقامة مهيبة، مطلوبة للتربية والنوادر والمناسبات الفاخرة.',
    avgWeightKg: '45 - 75 كجم',
    priceRangeSar: '1,800 - 4,500 ر.س',
    imageUrl: '/src/assets/images/breed_najdi_sheep_1794608169810.webp',
    characteristics: ['سلالة أصيلة', 'قامة مرتفعة', 'طلب مرتفع للنوادر'],
  },
  {
    id: 'brd_ardhi',
    categoryId: 'cat_goats',
    name: 'عارضي',
    slug: 'ardhi',
    origin: 'العرض ونجد',
    summary: 'ماعز عارضي فاخر بصفات جرم وملمس وشعر مطلوب عند المربين.',
    avgWeightKg: '35 - 58 كجم',
    priceRangeSar: '1,300 - 3,800 ر.س',
    imageUrl: '/src/assets/images/breed_ardhi_goat_1794608169786.webp',
    characteristics: ['مواصفات إنتاج قوية', 'إدرار حليب جيد', 'مرونة في التربية'],
  },
  {
    id: 'brd_sawakni',
    categoryId: 'cat_sheep',
    name: 'سواكني',
    slug: 'sawakni',
    origin: 'مرابط التربية المعتمدة',
    summary: 'خيار اقتصادي ممتاز للتسمين والولائم بكميات متوفرة طوال العام.',
    avgWeightKg: '34 - 52 كجم',
    priceRangeSar: '850 - 1,450 ر.س',
    imageUrl: '/src/assets/images/breed_sawakni_camels_1794608171012.webp',
    characteristics: ['قيمة اقتصادية ممتازة', 'وزن جيد', 'تتوفر جمله ومفرق'],
  },
  {
    id: 'brd_maghateer',
    categoryId: 'cat_camels',
    name: 'مغاتير',
    slug: 'maghateer',
    origin: 'الشرقية والشمال',
    summary: 'إبل مغاتير وضح منتقاة من مرابط معروفة للإنتاج والمزاين.',
    avgWeightKg: '380 - 540 كجم',
    priceRangeSar: '18,000 - 65,000 ر.س',
    imageUrl: '/src/assets/images/cat_maghateer_camels_1795789306949.jpg',
    characteristics: ['لون صافي', 'أصل موثق', 'سلالة مزاين'],
  },
  {
    id: 'brd_beef_cattle',
    categoryId: 'cat_cattle',
    name: 'عجول لحم',
    slug: 'beef-cattle',
    origin: 'القصيم وحائل',
    summary: 'عجول بلدية مهجنة مسمنة على الأعلاف الطبيعية جاهزة للذبح أو التربية.',
    avgWeightKg: '220 - 380 كجم',
    priceRangeSar: '5,200 - 9,800 ر.س',
    imageUrl: '/src/assets/images/cat_beef_cattle_1795789307135.jpg',
    characteristics: ['معدل تحويل ممتاز', 'فحص بيطري مكتمل', 'نقل متاح'],
  },
];

const sellers = [
  {
    userId: 'sel_1',
    displayName: 'مرابط العز للنعيمي',
    bio: 'مربٍّ متخصص في النعيمي البلدي الفاخر والفحول المنتجة منذ 14 عاماً في منطقة الرياض.',
    regionId: 'reg_riyadh',
    city: 'الرياض',
    phone: '+966501234567',
    whatsapp: '+966501234567',
    verificationStatus: 'Verified' as const,
    verified: true,
    verifiedAt: isoAgo(12000),
    contactAvailable: true,
    yearsExperience: 14,
    specialty: 'نعيمي فاخر وفحول منتجة',
    rating: 4.9,
    ratingCount: 47,
    totalSales: 128,
  },
  {
    userId: 'sel_2',
    displayName: 'حلال نجد الأصيل',
    bio: 'مزرعة متخصصة في السلالات النجدية والحرية المنتقاة بإشراف بيطري دوري.',
    regionId: 'reg_qassim',
    city: 'بريدة',
    phone: '+966551112233',
    whatsapp: '+966551112233',
    verificationStatus: 'Verified' as const,
    verified: true,
    verifiedAt: isoAgo(24000),
    contactAvailable: true,
    yearsExperience: 11,
    specialty: 'نجدي وحري أصيل',
    rating: 4.8,
    ratingCount: 31,
    totalSales: 86,
  },
  {
    userId: 'sel_3',
    displayName: 'مزرعة الروابي للماعز العارضي',
    bio: 'إنتاج عارضي خصم وفحول منتجة من سلالات معروفة ومحصنة بالكامل.',
    regionId: 'reg_riyadh',
    city: 'الخرج',
    phone: '+966549998877',
    whatsapp: '+966549998877',
    verificationStatus: 'Verified' as const,
    verified: true,
    verifiedAt: isoAgo(19000),
    contactAvailable: true,
    yearsExperience: 9,
    specialty: 'ماعز عارضي فاخر',
    rating: 4.9,
    ratingCount: 22,
    totalSales: 64,
  },
  {
    userId: 'sel_4',
    displayName: 'مراح الصمان للإبل',
    bio: 'بيع وشراء المغاتير والمجاهيم والحيران الموثقة مع إمكانية التوصيل لجميع المناطق.',
    regionId: 'reg_eastern',
    city: 'الأحساء',
    phone: '+966564443322',
    whatsapp: '+966564443322',
    verificationStatus: 'Verified' as const,
    verified: true,
    verifiedAt: isoAgo(30000),
    contactAvailable: true,
    yearsExperience: 18,
    specialty: 'إبل مغاتير ومجاهيم',
    rating: 4.7,
    ratingCount: 19,
    totalSales: 41,
  },
  {
    userId: 'sel_5',
    displayName: 'أسواق الحجاز للمواشي',
    bio: 'حري بلدي طري وتيس عارضي جاهز للمناسبات والولائم مع توصيل سريع داخل جدة ومكة.',
    regionId: 'reg_makkah',
    city: 'جدة',
    phone: '+966532221100',
    whatsapp: '+966532221100',
    verificationStatus: 'Verified' as const,
    verified: true,
    verifiedAt: isoAgo(9000),
    contactAvailable: true,
    yearsExperience: 7,
    specialty: 'حري بلدي وذبائح ولائم',
    rating: 4.8,
    ratingCount: 38,
    totalSales: 112,
  },
];

let listings = [
  {
    id: 'lst_1',
    sellerId: 'sel_1',
    categoryId: 'cat_sheep',
    subCategoryId: 'sub_naimi',
    breedId: 'brd_naimi',
    regionId: 'reg_riyadh',
    city: 'الرياض',
    title: 'هرفي نعيمي جذع ناهي ومشروط للولائم',
    description: 'هرفي نعيمي بلدي نظيف، تربية مزرعة على شعير وبرسيم طبيعي، خالٍ من العيوب ومحصن بالكامل. التسليم من المراح أو بالتوصيل داخل الرياض.',
    priceAmount: 1850,
    expectedPrice: 1900,
    currency: 'SAR',
    sex: 'ذكر' as const,
    ageMonths: 6,
    weightKg: 48,
    quantity: 12,
    isNegotiable: true,
    allowPriceOffers: true,
    vaccinated: true,
    status: 'Published' as const,
    isFeatured: true,
    likesCount: 34,
    viewsCount: 418,
    highestBid: 1780,
    bidsCount: 6,
    images: [
      { id: 'img_1a', url: '/src/assets/images/breed_naimi_sheep_1794608169331.webp', position: 0 },
      { id: 'img_1b', url: '/src/assets/images/hero_saudi_livestock_1794608168927.webp', position: 1 },
    ],
    publishedAt: isoAgo(45),
    createdAt: isoAgo(90),
    updatedAt: isoAgo(30),
    seller: sellers[0],
  },
  {
    id: 'lst_2',
    sellerId: 'sel_5',
    categoryId: 'cat_sheep',
    subCategoryId: 'sub_harri',
    breedId: 'brd_harri',
    regionId: 'reg_makkah',
    city: 'جدة',
    title: 'طليان حرية فاخرة تربية مراح للضيافة',
    description: 'مجموعة طليان حرية جبره وشهية مفتوحة، مناسبة للثلاجة أو العقيقة والمناسبات العائلية. الصور مطابقة للواقع.',
    priceAmount: 1550,
    currency: 'SAR',
    sex: 'ذكر' as const,
    ageMonths: 5,
    weightKg: 42,
    quantity: 8,
    isNegotiable: false,
    allowPriceOffers: false,
    vaccinated: true,
    status: 'Published' as const,
    isFeatured: true,
    likesCount: 28,
    viewsCount: 312,
    highestBid: null,
    bidsCount: 0,
    images: [
      { id: 'img_2a', url: '/src/assets/images/breed_harri_sheep_1794608169989.webp', position: 0 },
    ],
    publishedAt: isoAgo(110),
    createdAt: isoAgo(140),
    updatedAt: isoAgo(80),
    seller: sellers[4],
  },
  {
    id: 'lst_3',
    sellerId: 'sel_2',
    categoryId: 'cat_sheep',
    subCategoryId: 'sub_najdi',
    breedId: 'brd_najdi',
    regionId: 'reg_qassim',
    city: 'بريدة',
    title: 'فحل نجدي رباع منتج ومشروط النسف',
    description: 'فحل نجدي أصيل بقامة مهيبة وراس ناهي ووبرة فاخرة. إنتاجه موجود بالمراح ويمكن المعاينة في أي وقت.',
    priceAmount: 4200,
    currency: 'SAR',
    sex: 'ذكر' as const,
    ageMonths: 22,
    weightKg: 74,
    quantity: 1,
    isNegotiable: true,
    allowPriceOffers: true,
    vaccinated: true,
    status: 'Published' as const,
    isFeatured: true,
    likesCount: 62,
    viewsCount: 894,
    highestBid: 3950,
    bidsCount: 11,
    images: [
      { id: 'img_3a', url: '/src/assets/images/breed_najdi_sheep_1794608169810.webp', position: 0 },
    ],
    publishedAt: isoAgo(210),
    createdAt: isoAgo(260),
    updatedAt: isoAgo(60),
    seller: sellers[1],
  },
  {
    id: 'lst_4',
    sellerId: 'sel_3',
    categoryId: 'cat_goats',
    subCategoryId: 'sub_ardhi',
    breedId: 'brd_ardhi',
    regionId: 'reg_riyadh',
    city: 'الخرج',
    title: 'جفار عارضية خصم عدد 5 متابع لأمهاتها',
    description: 'جفار عارضية طيبة جرم وشعره وأذن طيبة، محصنة معوي ودموي وسليمة من الخراريج.',
    priceAmount: 1750,
    currency: 'SAR',
    sex: 'أنثى' as const,
    ageMonths: 4,
    weightKg: 26,
    quantity: 5,
    isNegotiable: true,
    allowPriceOffers: true,
    vaccinated: true,
    status: 'Published' as const,
    isFeatured: false,
    likesCount: 19,
    viewsCount: 245,
    highestBid: 1620,
    bidsCount: 4,
    images: [
      { id: 'img_4a', url: '/src/assets/images/breed_ardhi_goat_1794608169786.webp', position: 0 },
    ],
    publishedAt: isoAgo(300),
    createdAt: isoAgo(360),
    updatedAt: isoAgo(120),
    seller: sellers[2],
  },
  {
    id: 'lst_5',
    sellerId: 'sel_4',
    categoryId: 'cat_camels',
    subCategoryId: null,
    breedId: 'brd_maghateer',
    regionId: 'reg_eastern',
    city: 'الأحساء',
    title: 'بكرة وضحى مفرودة طيبة السنام والراس',
    description: 'بكرة مغاتير وضحى هادية الطباع ومن سلالة معروفة بالمنطقة الشرقية. جاهزة للفحص والمعاينة.',
    priceAmount: 24500,
    currency: 'SAR',
    sex: 'أنثى' as const,
    ageMonths: 14,
    weightKg: 340,
    quantity: 1,
    isNegotiable: true,
    allowPriceOffers: true,
    vaccinated: true,
    status: 'Published' as const,
    isFeatured: true,
    likesCount: 53,
    viewsCount: 730,
    highestBid: 22800,
    bidsCount: 8,
    images: [
      { id: 'img_5a', url: '/src/assets/images/cat_maghateer_camels_1795789306949.jpg', position: 0 },
    ],
    publishedAt: isoAgo(420),
    createdAt: isoAgo(480),
    updatedAt: isoAgo(190),
    seller: sellers[3],
  },
  {
    id: 'lst_6',
    sellerId: 'sel_2',
    categoryId: 'cat_cattle',
    subCategoryId: null,
    breedId: 'brd_beef_cattle',
    regionId: 'reg_hail',
    city: 'حائل',
    title: 'عجل بلدي مهجن مسمن وزن تقريبي 290 كجم',
    description: 'عجل بلدي بصحة ممتازة، تغذية متوازنة شعير وتبن وبرسيم، مناسب للملاحم أو التربية والتسمين.',
    priceAmount: 7400,
    currency: 'SAR',
    sex: 'ذكر' as const,
    ageMonths: 11,
    weightKg: 290,
    quantity: 2,
    isNegotiable: false,
    allowPriceOffers: false,
    vaccinated: true,
    status: 'Published' as const,
    isFeatured: false,
    likesCount: 15,
    viewsCount: 198,
    highestBid: null,
    bidsCount: 0,
    images: [
      { id: 'img_6a', url: '/src/assets/images/cat_beef_cattle_1795789307135.jpg', position: 0 },
    ],
    publishedAt: isoAgo(580),
    createdAt: isoAgo(600),
    updatedAt: isoAgo(400),
    seller: sellers[1],
  },
  {
    id: 'lst_7',
    sellerId: 'sel_1',
    categoryId: 'cat_sheep',
    subCategoryId: 'sub_sawakni',
    breedId: 'brd_sawakni',
    regionId: 'reg_riyadh',
    city: 'الرياض',
    title: 'حلال سواكني مرابي جبره عدد 10 رؤوس',
    description: 'سواكني مرابي أكثر من 3 شهور، شحم ولحم ممتاز بسعر مناسب للمناسبات والجملة.',
    priceAmount: 1120,
    currency: 'SAR',
    sex: 'ذكر' as const,
    ageMonths: 7,
    weightKg: 40,
    quantity: 10,
    isNegotiable: true,
    allowPriceOffers: false,
    vaccinated: true,
    status: 'Published' as const,
    isFeatured: false,
    likesCount: 24,
    viewsCount: 277,
    highestBid: null,
    bidsCount: 0,
    images: [
      { id: 'img_7a', url: '/src/assets/images/breed_sawakni_camels_1794608171012.webp', position: 0 },
    ],
    publishedAt: isoAgo(720),
    createdAt: isoAgo(800),
    updatedAt: isoAgo(500),
    seller: sellers[0],
  },
  {
    id: 'lst_8',
    sellerId: 'sel_4',
    categoryId: 'cat_camels',
    subCategoryId: null,
    breedId: 'brd_maghateer',
    regionId: 'reg_tabuk',
    city: 'تبوك',
    title: 'ناقة مجاهيم خلفة مع قعودها سالمة من العيوب',
    description: 'ناقة مجاهيم طيبة وحليبها وافر، هديه في الحلب وتحتها قعود عمره شهرين.',
    priceAmount: 31000,
    currency: 'SAR',
    sex: 'أنثى' as const,
    ageMonths: 60,
    weightKg: 480,
    quantity: 1,
    isNegotiable: true,
    allowPriceOffers: true,
    vaccinated: true,
    status: 'Published' as const,
    isFeatured: false,
    likesCount: 41,
    viewsCount: 512,
    highestBid: 29500,
    bidsCount: 5,
    images: [
      { id: 'img_8a', url: '/src/assets/images/cat_majaheem_camels_1795789306172.jpg', position: 0 },
    ],
    publishedAt: isoAgo(950),
    createdAt: isoAgo(1020),
    updatedAt: isoAgo(700),
    seller: sellers[3],
  },
];

const indicativePrices = [
  { id: 'ip_1', breedId: 'brd_naimi', breedName: 'نعيمي', categoryName: 'الأغنام', ageGroup: 'هرفي 4–6 أشهر', minPrice: 1450, maxPrice: 1950, avgPrice: 1720, trend: 'up', regionNote: 'الرياض والقصيم', updatedAt: isoAgo(120) },
  { id: 'ip_2', breedId: 'brd_harri', breedName: 'حري', categoryName: 'الأغنام', ageGroup: 'طلي 4–6 أشهر', minPrice: 1250, maxPrice: 1750, avgPrice: 1520, trend: 'stable', regionNote: 'مكة وجدة والمدينة', updatedAt: isoAgo(180) },
  { id: 'ip_3', breedId: 'brd_najdi', breedName: 'نجدي', categoryName: 'الأغنام', ageGroup: 'جذع 6–9 أشهر', minPrice: 1750, maxPrice: 2800, avgPrice: 2250, trend: 'up', regionNote: 'الرياض وحائل', updatedAt: isoAgo(240) },
  { id: 'ip_4', breedId: 'brd_ardhi', breedName: 'عارضي', categoryName: 'الماعز', ageGroup: 'تيس 5–8 أشهر', minPrice: 1100, maxPrice: 1900, avgPrice: 1480, trend: 'stable', regionNote: 'الخرج والرياض', updatedAt: isoAgo(300) },
  { id: 'ip_5', breedId: 'brd_sawakni', breedName: 'سواكني', categoryName: 'الأغنام', ageGroup: 'مرابي 6–8 أشهر', minPrice: 950, maxPrice: 1350, avgPrice: 1150, trend: 'down', regionNote: 'معظم المناطق', updatedAt: isoAgo(360) },
];

const faqs = [
  { id: 'faq_1', question: 'كيف أضمن موثوقية البائع قبل الشراء؟', answer: 'ابحث عن شارة التوثيق بجانب اسم المربي واطلع على التقييمات والمبيعات السابقة، ويفضّل معاينة الحلال أو طلب فيديو حديث قبل التحويل.', sortOrder: 1 },
  { id: 'faq_2', question: 'هل يأخذ رِفاد عمولة على البيع؟', answer: 'تخضع الصفقات التي تتم عبر المنصة لنسبة عمولة شفافة قدرها 1% يدفعها البائع بعد إتمام البيع، مع إعفاءات ترويجية للمشتركين الجدد.', sortOrder: 2 },
  { id: 'faq_3', question: 'كيف أضيف إعلان مواشي جديد؟', answer: 'اضغط على زر "أضف إعلان" في الشريط السفلي أو العلوي، اختر الفئة والسلالة، أضف صوراً واضحة وبيانات العمر والوزن والسعر ثم انشر الإعلان.', sortOrder: 3 },
  { id: 'faq_4', question: 'هل تتوفر خدمة توصيل المواشي بين المدن؟', answer: 'نعم، يمكنك عبر صفحة الخدمات وحاسبة النقل طلب عرض سعر لنقل المواشي بسيارات مجهزة بين جميع مناطق المملكة.', sortOrder: 4 },
];

const previewUser = {
  id: 'usr_preview',
  phone: '+966501234567',
  username: 'abdulrahman_farms',
  email: 'preview@rifad.sa',
  name: 'عبدالرحمن العتيبي',
  role: 'seller' as const,
  status: 'active' as const,
  createdAt: isoAgo(40000),
  phoneVerifiedAt: isoAgo(39000),
  isDemo: true,
  hasPassword: true,
};

let currentUser: typeof previewUser | null = null;
let favoriteIds = new Set<string>(['lst_1', 'lst_3']);
let likedListingIds = new Set<string>(['lst_1']);

let notifications = [
  {
    id: 'ntf_1',
    userId: 'usr_preview',
    type: 'offer_accepted' as const,
    title: 'سوم جديد على إعلانك',
    body: 'تم تقديم سوم بقيمة 1,780 ر.س على هرفي نعيمي جذع.',
    listingId: 'lst_1',
    read: false,
    createdAt: isoAgo(20),
  },
  {
    id: 'ntf_2',
    userId: 'usr_preview',
    type: 'new_message' as const,
    title: 'رسالة من مشترٍ',
    body: 'السلام عليكم، هل التوصيل متاح إلى شمال الرياض؟',
    conversationId: 'conv_1',
    listingId: 'lst_1',
    read: false,
    createdAt: isoAgo(65),
  },
  {
    id: 'ntf_3',
    userId: 'usr_preview',
    type: 'seller_verified' as const,
    title: 'تم توثيق حسابك كمربٍّ',
    body: 'ظهرت شارة التوثيق الآن بجانب اسمك في جميع إعلاناتك.',
    read: true,
    createdAt: isoAgo(1440),
  },
];

let conversations = [
  {
    id: 'conv_1',
    listingId: 'lst_1',
    listingTitle: listings[0].title,
    listingImageUrl: listings[0].images[0].url,
    listingPriceAmount: listings[0].priceAmount,
    listingCity: listings[0].city,
    buyerId: 'usr_buyer_1',
    sellerId: 'usr_preview',
    otherParticipantId: 'usr_buyer_1',
    otherParticipantName: 'سعد الدوسري',
    otherParticipantVerified: false,
    otherParticipantCity: 'الرياض',
    updatedAt: isoAgo(18),
    unreadCount: 1,
    messages: [
      { id: 'msg_1', conversationId: 'conv_1', senderId: 'usr_buyer_1', body: 'السلام عليكم، هل الهرفي النعيمي ما زال متاحاً؟', createdAt: isoAgo(30) },
      { id: 'msg_2', conversationId: 'conv_1', senderId: 'usr_preview', body: 'وعليكم السلام ورحمة الله، نعم متاح والمراح مفتوح للمعاينة.', createdAt: isoAgo(24) },
      { id: 'msg_3', conversationId: 'conv_1', senderId: 'usr_buyer_1', body: 'ممتاز، هل التوصيل متاح إلى شمال الرياض؟', createdAt: isoAgo(18) },
    ],
  },
];

const commissionSettings = {
  commissionRatePercent: 1,
  promoEnabled: true,
  promoFreeDays: 30,
  promoFreeListingsCount: 3,
  featuredWeeklyPriceSar: 45,
  bankName: 'مصرف الراجحي',
  accountHolderName: 'منصة رِفاد لتقنية المعلومات',
  iban: 'SA0000000000000000000000',
  updatedAt: isoAgo(10000),
};

const cmsDocs = createDefaultCmsDocs();
const siteCustomization = createDefaultSiteCustomization();

function buildCmsPublic() {
  return {
    version: 'preview-1',
    generatedAt: new Date().toISOString(),
    nextRefreshAt: null,
    preview: true,
    docs: cmsDocs,
    media: {},
    authoritative: {
      commissionRatePercent: commissionSettings.commissionRatePercent,
      promoEnabled: commissionSettings.promoEnabled,
      promoFreeDays: commissionSettings.promoFreeDays,
      promoFreeListingsCount: commissionSettings.promoFreeListingsCount,
      featuredWeeklyPriceSar: commissionSettings.featuredWeeklyPriceSar,
      bankName: commissionSettings.bankName,
      accountHolderName: commissionSettings.accountHolderName,
      iban: commissionSettings.iban,
    },
  };
}

// --- API Routes ---

app.get('/api/v1/bootstrap', (_req, res) => {
  res.json({
    currentUser,
    csrfToken: 'preview-csrf-token',
    googleAuth: { enabled: false, clientId: null },
    facebookAuth: { enabled: false, appId: null },
    categories,
    breeds,
    regions,
    sellers,
    listings,
    allListings: listings,
    favoriteIds: Array.from(favoriteIds),
    likedListingIds: Array.from(likedListingIds),
    conversations: currentUser ? conversations : [],
    priceOffers: [],
    notifications: currentUser ? notifications : [],
    indicativePrices,
    faqs,
    reports: [],
    auditLogs: [],
    commissionSettings,
    commissionEligibility: {
      isExempt: true,
      reason: 'promo_free_listings',
      reasonLabel: 'أول 3 صفقات مجانية للمشتركين الجدد',
      remainingPromoDays: 22,
      remainingFreeListings: 2,
      priorPlatformSalesCount: 1,
      effectiveRatePercent: 0,
      promoEnabled: true,
    },
    myCommissionRecords: [],
    siteCustomization,
    cms: buildCmsPublic(),
  });
});

// Preview-only endpoint matching the production /api/v1/me/activity contract.
app.get('/api/v1/me/activity', (_req, res) => {
  res.json({
    favoriteIds: currentUser ? Array.from(favoriteIds) : [],
    likedListingIds: currentUser ? Array.from(likedListingIds) : [],
    conversations: currentUser ? conversations : [],
    priceOffers: [],
    notifications: currentUser ? notifications : [],
    reports: [],
    auditLogs: [],
    commissionSettings,
    commissionEligibility: {
      isExempt: true,
      reason: 'promo_free_listings',
      reasonLabel: 'أول 3 صفقات مجانية للمشتركين الجدد',
      remainingPromoDays: 22,
      remainingFreeListings: 2,
      priorPlatformSalesCount: 1,
      effectiveRatePercent: 0,
      promoEnabled: true,
    },
    myCommissionRecords: [],
  });
});

app.get('/api/v1/cms/public', (_req, res) => {
  res.json(buildCmsPublic());
});

app.get('/api/v1/listings', (req, res) => {
  const { q, categoryId, breedId, regionId, sort, featured, minPrice, maxPrice, limit, offset } = req.query;
  let result = [...listings];
  if (typeof q === 'string' && q.trim()) {
    const term = q.trim().toLowerCase();
    result = result.filter(
      (l) =>
        l.title.toLowerCase().includes(term) ||
        l.description.toLowerCase().includes(term) ||
        l.city.toLowerCase().includes(term),
    );
  }
  if (typeof categoryId === 'string' && categoryId) result = result.filter((l) => l.categoryId === categoryId);
  if (typeof breedId === 'string' && breedId) result = result.filter((l) => l.breedId === breedId);
  if (typeof regionId === 'string' && regionId) result = result.filter((l) => l.regionId === regionId);
  if (featured === 'true' || featured === '1') result = result.filter((l) => l.isFeatured);
  if (minPrice) result = result.filter((l) => l.priceAmount >= Number(minPrice));
  if (maxPrice) result = result.filter((l) => l.priceAmount <= Number(maxPrice));
  if (sort === 'price_asc') result.sort((a, b) => a.priceAmount - b.priceAmount);
  else if (sort === 'price_desc') result.sort((a, b) => b.priceAmount - a.priceAmount);
  else if (sort === 'popular') result.sort((a, b) => b.viewsCount - a.viewsCount);

  const total = result.length;
  const off = Math.max(0, Number(offset || 0));
  const lim = Math.min(100, Math.max(1, Number(limit || 24)));
  const items = result.slice(off, off + lim);
  res.json({
    items,
    listings: items,
    total,
    totalCount: total,
    limit: lim,
    offset: off,
    hasMore: off + lim < total,
  });
});

app.get('/api/v1/listings/:id', (req, res) => {
  const found = listings.find((l) => l.id === req.params.id);
  if (!found) return res.status(404).json({ error: 'Listing not found' });
  res.json({ listing: found });
});

app.get('/api/v1/listings/:id/offers', (req, res) => {
  const found = listings.find((l) => l.id === req.params.id);
  res.json({
    listingId: req.params.id,
    allowPriceOffers: Boolean(found?.allowPriceOffers),
    highestBid: found?.highestBid ?? null,
    bidsCount: found?.bidsCount ?? 0,
    acceptedBidId: null,
    offers: found?.allowPriceOffers
      ? [
          {
            id: 'off_1',
            listingId: found.id,
            bidderDisplayName: 'خالد المطيري',
            offeredPrice: found.highestBid ?? Math.round(found.priceAmount * 0.94),
            quantity: 1,
            note: 'صامل والمعاينة اليوم إن شاء الله',
            status: 'pending',
            createdAt: isoAgo(55),
          },
          {
            id: 'off_2',
            listingId: found.id,
            bidderDisplayName: 'فهد الشمري',
            offeredPrice: Math.round((found.highestBid ?? found.priceAmount * 0.92) * 0.96),
            quantity: 1,
            status: 'pending',
            createdAt: isoAgo(180),
          },
        ]
      : [],
  });
});

app.get('/api/v1/listings/:id/comments', (_req, res) => {
  res.json({
    comments: [
      {
        id: 'cmt_1',
        listingId: _req.params.id,
        parentId: null,
        authorId: 'usr_buyer_2',
        authorName: 'أبو ناصر الحربي',
        body: 'ما شاء الله تبارك الله، الله يبارك لكم في حلالكم. كم آخر الحد للصامل؟',
        isEdited: false,
        createdAt: isoAgo(95),
        updatedAt: isoAgo(95),
        replies: [
          {
            id: 'cmt_2',
            listingId: _req.params.id,
            parentId: 'cmt_1',
            authorId: 'sel_1',
            authorName: 'مرابط العز للنعيمي',
            body: 'حياك الله يا أبو ناصر، التواصل عبر الخاص أو الواتساب ويبشر بالخير.',
            isEdited: false,
            createdAt: isoAgo(70),
            updatedAt: isoAgo(70),
            isSeller: true,
            isVerifiedSeller: true,
            isListingSeller: true,
          },
        ],
      },
    ],
    totalCount: 2,
  });
});

app.post('/api/v1/listings/:id/view', (req, res) => {
  const found = listings.find((l) => l.id === req.params.id);
  if (found) found.viewsCount += 1;
  res.json({ listingId: req.params.id, viewsCount: found?.viewsCount ?? 1 });
});

app.get('/api/v1/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const matchedListings = q
    ? listings.filter((l) => l.title.toLowerCase().includes(q) || l.city.toLowerCase().includes(q))
    : listings.slice(0, 4);
  const matchedBreeds = q ? breeds.filter((b) => b.name.toLowerCase().includes(q)) : breeds.slice(0, 3);
  const matchedSellers = q ? sellers.filter((s) => s.displayName.toLowerCase().includes(q)) : sellers.slice(0, 3);
  res.json({
    query: q,
    listings: matchedListings.slice(0, 6),
    breeds: matchedBreeds.slice(0, 4),
    sellers: matchedSellers.slice(0, 4),
    categories: categories.filter((c) => !c.parentId).slice(0, 5),
    pages: [],
  });
});

app.post('/api/v1/auth/login', (_req, res) => {
  currentUser = { ...previewUser };
  res.json({ user: currentUser, csrfToken: 'preview-csrf-token' });
});

app.post('/api/v1/auth/logout', (_req, res) => {
  currentUser = null;
  res.json({ ok: true });
});

app.post('/api/v1/favorites/toggle', (req, res) => {
  const id = String(req.body?.listingId || '');
  if (!id) return res.json({ favoriteIds: Array.from(favoriteIds), isFavorite: false });
  let isFavorite = false;
  if (favoriteIds.has(id)) {
    favoriteIds.delete(id);
  } else {
    favoriteIds.add(id);
    isFavorite = true;
  }
  res.json({ favoriteIds: Array.from(favoriteIds), isFavorite });
});

app.get('/api/v1/conversations', (_req, res) => {
  res.json({ conversations });
});

app.post('/api/v1/notifications/read-all', (_req, res) => {
  notifications = notifications.map((n) => ({ ...n, read: true }));
  res.json({ ok: true });
});

app.post('/api/v1/notifications/:id/read', (req, res) => {
  notifications = notifications.map((n) => (n.id === req.params.id ? { ...n, read: true } : n));
  res.json({ ok: true });
});

app.get('/api/v1/sellers/:id/reviews', (req, res) => {
  const seller = sellers.find((s) => s.userId === req.params.id) || sellers[0];
  res.json({
    sellerId: seller.userId,
    reviews: [
      {
        id: 'rev_1',
        sellerId: seller.userId,
        reviewerId: 'usr_r1',
        reviewerName: 'عبدالله السبيعي',
        rating: 5,
        comment: 'مصداقية عالية وحلال نظيف ومطابق للوصف، الله يبارك له.',
        createdAt: isoAgo(2880),
        updatedAt: isoAgo(2880),
      },
      {
        id: 'rev_2',
        sellerId: seller.userId,
        reviewerId: 'usr_r2',
        reviewerName: 'محمد القحطاني',
        rating: 5,
        comment: 'تعامل راقٍ وسرعة في التنسيق والتوصيل.',
        createdAt: isoAgo(7200),
        updatedAt: isoAgo(7200),
      },
    ],
    totalCount: 2,
    averageRating: seller.rating,
    ratingBreakdown: { 5: 2, 4: 0, 3: 0, 2: 0, 1: 0 },
    rating: seller.rating,
    ratingCount: seller.ratingCount,
    limit: 10,
    offset: 0,
    hasMore: false,
    nextOffset: null,
  });
});

app.get('/api/v1/seller/reports/analytics', (_req, res) => {
  res.json({
    totalViews: 1942,
    totalLikes: 147,
    totalOffers: 21,
    activeListings: 5,
    soldListings: 3,
    series: [
      { date: 'سبت', views: 210, offers: 2 },
      { date: 'أحد', views: 290, offers: 4 },
      { date: 'إثنين', views: 245, offers: 3 },
      { date: 'ثلاثاء', views: 340, offers: 5 },
      { date: 'أربعاء', views: 312, offers: 2 },
      { date: 'خميس', views: 280, offers: 3 },
      { date: 'جمعة', views: 265, offers: 2 },
    ],
  });
});

app.get('/api/v1/admin/overview', (_req, res) => {
  res.json({
    stats: {
      totalUsers: 1284,
      activeUsers: 1249,
      suspendedUsers: 35,
      totalSellers: 312,
      verifiedSellers: 184,
      pendingSellers: 19,
      totalListings: 642,
      publishedListings: 518,
      pendingListings: 24,
      soldListings: 94,
      openReports: 3,
      totalComments: 1840,
    },
  });
});

// Safe fallback for any other preview /api/* calls
app.all('/api/*', (_req, res) => {
  if (_req.method === 'GET') {
    return res.json({ ok: true, items: [], data: [], stats: {} });
  }
  return res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`RIFAD Preview Server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
