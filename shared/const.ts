export const COOKIE_NAME = "app_session_id";
export const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;
export const AXIOS_TIMEOUT_MS = 30_000;
export const UNAUTHED_ERR_MSG = 'Please login (10001)';
export const NOT_ADMIN_ERR_MSG = 'You do not have required permission (10002)';

export const CLASS_10_SUBJECTS = [
  "Hindi", "English", "Mathematics", "Science & Technology",
  "Social Science", "Business Studies", "Home Science",
  "Psychology", "Data Entry Operations"
] as const;

export const CLASS_12_SUBJECTS = [
  "Physics", "Chemistry", "Biology", "History",
  "Political Science", "Geography", "Economics",
  "Accountancy", "Sociology"
] as const;

export const MATERIAL_TYPES = [
  "TMA", "Solved Papers", "Guess Papers", "Notes", "Study Material"
] as const;

export const CLASS_LEVELS = ["10th", "12th"] as const;

export const WHATSAPP_NUMBER = "7860213141";
export const BRAND_NAME = "Doon Winner Academy";
