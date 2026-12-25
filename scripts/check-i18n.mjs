import fs from 'node:fs';
import path from 'node:path';

const MESSAGES_DIR = path.resolve(process.cwd(), 'apps/web/messages');
const SOURCE_LOCALE = 'en';
const TARGET_LOCALE = 'es';

const SPANISH_STOPWORD_REGEX =
  /\b(configuración|disponibilidad|especialistas|cancelación|recordatorios|recuperación|reservación|contraseña|iniciar sesión|lista de espera|sin resultados|mi horario|agendar cita)\b/i;
const SPANISH_ACCENT_REGEX = /[áéíóúñü¿¡]/i;
const ALLOWED_EN_SUBSTRINGS = ['Español', 'Clínica Aura', 'CupoFlow', 'Bogotá', 'México', 'España', 'Perú', 'José', 'Sofía', 'Martín', 'García', 'López', 'Gómez', 'Rodríguez', 'Fernández', 'González', 'Pérez', 'Sánchez', 'Torres', 'Vásquez', 'Méndez'];

function collectLeafEntries(value, prefix = '', out = new Map()) {
  if (typeof value === 'string') {
    out.set(prefix, value);
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      collectLeafEntries(item, `${prefix}[${index}]`, out);
    });
    return out;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      const nextKey = prefix ? `${prefix}.${key}` : key;
      collectLeafEntries(nested, nextKey, out);
    }
    return out;
  }
  out.set(prefix, value);
  return out;
}

function extractPlaceholders(text) {
  const placeholders = new Set();
  let depth = 0;
  let tokenStart = -1;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '{') {
      if (depth === 0) {
        tokenStart = i + 1;
      }
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0 && tokenStart !== -1) {
        const inner = text.slice(tokenStart, i).trim();
        const name = inner.split(',')[0]?.trim();
        if (name) {
          placeholders.add(name);
        }
        tokenStart = -1;
      }
    }
  }
  return placeholders;
}

function stripAllowedSpanish(text) {
  let cleaned = text;
  for (const allowed of ALLOWED_EN_SUBSTRINGS) {
    cleaned = cleaned.replaceAll(allowed, '');
  }
  return cleaned;
}

function listJsonFiles(locale) {
  const dir = path.join(MESSAGES_DIR, locale);
  if (!fs.existsSync(dir)) {
    throw new Error(`Missing locale directory: ${dir}`);
  }
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort();
}

function main() {
  const errors = [];
  const warnings = [];

  const enFiles = listJsonFiles(SOURCE_LOCALE);
  const esFiles = listJsonFiles(TARGET_LOCALE);

  for (const file of enFiles) {
    if (!esFiles.includes(file)) {
      errors.push(`Missing file in ${TARGET_LOCALE}: ${file}`);
    }
  }
  for (const file of esFiles) {
    if (!enFiles.includes(file)) {
      errors.push(`Extra file in ${TARGET_LOCALE} missing from ${SOURCE_LOCALE}: ${file}`);
    }
  }

  const sharedFiles = enFiles.filter((file) => esFiles.includes(file));
  let totalKeys = 0;

  for (const file of sharedFiles) {
    const enPath = path.join(MESSAGES_DIR, SOURCE_LOCALE, file);
    const esPath = path.join(MESSAGES_DIR, TARGET_LOCALE, file);

    const enJson = JSON.parse(fs.readFileSync(enPath, 'utf8'));
    const esJson = JSON.parse(fs.readFileSync(esPath, 'utf8'));

    const enLeaves = collectLeafEntries(enJson);
    const esLeaves = collectLeafEntries(esJson);

    for (const [key, enValue] of enLeaves.entries()) {
      totalKeys += 1;
      if (!esLeaves.has(key)) {
        errors.push(`[${file}] Missing key in ${TARGET_LOCALE}: ${key}`);
        continue;
      }

      const esValue = esLeaves.get(key);
      if (typeof enValue !== 'string' || enValue.trim().length === 0) {
        errors.push(`[${file}] Empty or non-string value in ${SOURCE_LOCALE}: ${key}`);
        continue;
      }
      if (typeof esValue !== 'string' || esValue.trim().length === 0) {
        errors.push(`[${file}] Empty or non-string value in ${TARGET_LOCALE}: ${key}`);
        continue;
      }

      const enPlaceholders = extractPlaceholders(enValue);
      const esPlaceholders = extractPlaceholders(esValue);
      for (const placeholder of enPlaceholders) {
        if (!esPlaceholders.has(placeholder)) {
          errors.push(
            `[${file}] Missing placeholder {${placeholder}} in ${TARGET_LOCALE}:${key}`,
          );
        }
      }
      for (const placeholder of esPlaceholders) {
        if (!enPlaceholders.has(placeholder)) {
          errors.push(
            `[${file}] Extra placeholder {${placeholder}} in ${TARGET_LOCALE}:${key}`,
          );
        }
      }

      const sanitizedEn = stripAllowedSpanish(enValue);
      if (SPANISH_STOPWORD_REGEX.test(sanitizedEn) || SPANISH_ACCENT_REGEX.test(sanitizedEn)) {
        warnings.push(`[${file}] Possible untranslated Spanish in ${SOURCE_LOCALE}:${key} -> "${enValue}"`);
      }
    }

    for (const key of esLeaves.keys()) {
      if (!enLeaves.has(key)) {
        errors.push(`[${file}] Extra key in ${TARGET_LOCALE} missing from ${SOURCE_LOCALE}: ${key}`);
      }
    }
  }

  if (warnings.length > 0) {
    console.warn(`i18n check warnings (${warnings.length}):`);
    for (const warning of warnings) {
      console.warn(`  - ${warning}`);
    }
  }

  if (errors.length > 0) {
    console.error(`i18n parity check FAILED (${errors.length} issue(s)):`);
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  console.log(
    `i18n parity check passed: ${sharedFiles.length} namespaces, ${totalKeys} keys matched across [${SOURCE_LOCALE}, ${TARGET_LOCALE}].`,
  );
}

main();
