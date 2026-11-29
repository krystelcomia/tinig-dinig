export const BRAND = {
  name: "TINIG-DINIG",
  tagline: "Pakinggan ang Tinig. Unawain ang Diwa.",
  description:
    "Isang makabagong platapormang pang-edukasyon para sa pakikinig at sabayang pagbabasa ng panitikang Pilipino.",
  email: "suporta@tinigdinig.ph",
  schoolLabel: "Platapormang Pampanitikan para sa Mag-aaral na Pilipino",
} as const;

export interface GenreDefinition {
  slug: string;
  name: string;
  description: string;
  iconKey: string;
  sortOrder: number;
}

export const FILIPINO_GENRES: GenreDefinition[] = [
  {
    slug: "tula",
    name: "Tula",
    description: "Mga tulang may sukat, tugma, at malayang taludturan na puno ng damdamin at talinghaga.",
    iconKey: "feather",
    sortOrder: 1,
  },
  {
    slug: "maikling-kuwento",
    name: "Maikling Kuwento",
    description: "Mga masining na salaysay na sumasalamin sa karanasan, kultura, at aral sa buhay.",
    iconKey: "book-open",
    sortOrder: 2,
  },
  {
    slug: "sanaysay",
    name: "Sanaysay",
    description: "Mga mapanuri at makabuluhang sulatin tungkol sa lipunan, wika, at kaisipang Pilipino.",
    iconKey: "file-text",
    sortOrder: 3,
  },
  {
    slug: "nobela",
    name: "Nobela",
    description: "Mga piling kabanata at sipi mula sa mga dakilang nobelang Pilipino.",
    iconKey: "library",
    sortOrder: 4,
  },
  {
    slug: "alamat",
    name: "Alamat",
    description: "Mga kuwentong-bayan na nagpapaliwanag ng pinagmulan ng mga bagay, lugar, at tradisyon.",
    iconKey: "sparkles",
    sortOrder: 5,
  },
  {
    slug: "pabula",
    name: "Pabula",
    description: "Mga kuwentong may aral kung saan hayop ang mga pangunahing tauhan.",
    iconKey: "bird",
    sortOrder: 6,
  },
  {
    slug: "mitolohiya",
    name: "Mitolohiya",
    description: "Mga sagradong salaysay tungkol sa mga diyos, bayani, at sinaunang paniniwala.",
    iconKey: "sun",
    sortOrder: 7,
  },
  {
    slug: "dula",
    name: "Dula",
    description: "Mga akdang pampanitikan na itinatanghal sa entablado na may buhay na diyalogo.",
    iconKey: "theater",
    sortOrder: 8,
  },
  {
    slug: "talumpati",
    name: "Talumpati",
    description: "Mga makapangyarihang pahayag at panayam na humuhubog sa kamalayang pambansa.",
    iconKey: "mic",
    sortOrder: 9,
  },
  {
    slug: "kuwentong-pambata",
    name: "Kuwentong Pambata",
    description: "Mga magiliw at nakapagtuturong kuwentong angkop sa batang mambabasa at tagapakinig.",
    iconKey: "smile",
    sortOrder: 10,
  },
  {
    slug: "panitikang-pilipino",
    name: "Panitikang Pilipino",
    description: "Mga klasikong akda mula sa iba't ibang rehiyon at panahon ng kasaysayang Pilipino.",
    iconKey: "landmark",
    sortOrder: 11,
  },
  {
    slug: "iba-pang-mga-piyesa",
    name: "Iba pang mga Piyesa",
    description: "Mga natatanging monologo, spoken word, liham, at iba pang kontemporaryong piyesa.",
    iconKey: "layers",
    sortOrder: 12,
  },
];

export const CONTENT_TYPES = ["audio", "video", "text"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const PIECE_STATUSES = ["draft", "published", "archived"] as const;
export type PieceStatus = (typeof PIECE_STATUSES)[number];

export const COMPLETION_THRESHOLD_PERCENT = 90;

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const rounded = Math.floor(seconds);
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatListeningTimeLabel(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0 min";
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins} min`;
  }
  return `${secs} seg`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export interface PasswordStrengthResult {
  score: number; // 0..4
  label: string;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
  isValid: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  let score = 0;
  if (checks.minLength) score += 1;
  if (checks.hasUpper && checks.hasLower) score += 1;
  if (checks.hasNumber) score += 1;
  if (checks.hasSpecial) score += 1;

  const labels = ["Napakahina", "Mahina", "Katamtaman", "Malakas", "Napakalakas"];
  const isValid = checks.minLength && checks.hasUpper && checks.hasLower && checks.hasNumber;

  return {
    score,
    label: labels[score] ?? "Mahina",
    checks,
    isValid,
  };
}
