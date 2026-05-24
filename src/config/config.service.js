import { config } from "dotenv";
import path from "path";

// 1. جلب قيمة بيئة التشغيل وتنظيفها من أي مسافات مخفية (بسبب الويندوز)
const mode = process.env.NODE_ENV ? process.env.NODE_ENV.trim() : "development";

// 2. تحديد اسم ملف الـ env بناءً على البيئة
const envFileName = mode === "production" ? ".env.production" : ".env.development";

// 3. دمج المسار بشكل صريح ومضمون 100% لتجنب أي تداخل في السيرفر
const fullPath = path.resolve(process.cwd(), "src", "config", envFileName);

// 4. تحميل الإعدادات من الملف
config({ path: fullPath });

console.log(`Checking config for: ${mode} mode 🛠️`);
console.log(`Loading file from: ${fullPath}`);

// 5. تصدير المتغيرات ليقرأها ملف الـ connection والمشروع بالكامل
export const NODE_ENV = mode;
export const port = process.env.PORT || 3000;
export const DB_URL = process.env.DB_URL;

export const JWT_SECRET = process.env.JWT_SECRET;
export const SALT_ROUND = Number(process.env.SALT_ROUND) || 8;
export const EMAIL_USER = process.env.EMAIL_USER;
export const EMAIL_PASS = process.env.EMAIL_PASS;

export const CLOUD_NAME = process.env.CLOUD_NAME;
export const API_KEY = process.env.API_KEY;
export const API_SECRET = process.env.API_SECRET;