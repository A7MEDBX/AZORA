import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  TARGET_LANGUAGES,
  isSupportedLanguage,
  type SupportedLanguage,
} from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import {
  ensureRowTranslated,
  extractTranslatableFields,
  getActiveTranslationProvider,
  getMissingTranslatableFields,
  translateTexts,
  type TranslatableTable,
} from '../services/translation.service';
import type { TranslationsMap } from '../types/database';

const ALL_TABLES: readonly TranslatableTable[] = [
  'destinations',
  'tours',
  'packages',
  'package_itinerary_days',
  'cruises',
  'experiences',
  'special_offers',
  'journal_articles',
] as const;

function parseArgs(): {
  tables: TranslatableTable[];
  langs: SupportedLanguage[];
  dryRun: boolean;
} {
  const args = process.argv.slice(2);
  let tables: TranslatableTable[] = [...ALL_TABLES];
  let langs: SupportedLanguage[] = [...TARGET_LANGUAGES];
  let dryRun = false;

  for (const arg of args) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg.startsWith('--table=')) {
      const requested = arg
        .slice('--table='.length)
        .split(',')
        .map((s) => s.trim())
        .filter((s): s is TranslatableTable => (ALL_TABLES as readonly string[]).includes(s));
      if (requested.length > 0) tables = requested;
    } else if (arg.startsWith('--lang=')) {
      const requested = arg
        .slice('--lang='.length)
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s): s is SupportedLanguage => isSupportedLanguage(s) && s !== 'en');
      if (requested.length > 0) langs = requested;
    }
  }

  return { tables, langs, dryRun };
}

/**
 * Strips any stale untranslated English prose copies (>20 chars matching English verbatim)
 * so they get cleanly translated on re-runs without touching genuine manual translations.
 */
function stripUntranslatedFallbackCopies(
  table: TranslatableTable,
  row: Record<string, unknown>,
  langs: SupportedLanguage[]
): boolean {
  const translations = row.translations as TranslationsMap | undefined;
  if (!translations || typeof translations !== 'object') return false;

  const fields = extractTranslatableFields(table, row);
  let stripped = false;

  for (const lang of langs) {
    const langObj = translations[lang];
    if (!langObj || typeof langObj !== 'object') continue;
    for (const field of fields) {
      const existing = langObj[field.key];
      if (
        field.kind === 'string' &&
        typeof existing === 'string' &&
        typeof field.sourceValue === 'string' &&
        field.sourceValue.length > 20 &&
        existing.trim() === field.sourceValue.trim()
      ) {
        delete langObj[field.key];
        stripped = true;
      } else if (
        field.kind === 'string[]' &&
        Array.isArray(existing) &&
        Array.isArray(field.sourceValue) &&
        field.sourceValue.length > 0 &&
        existing.length === field.sourceValue.length &&
        existing.every((v, idx) => String(v).trim() === field.sourceValue[idx].trim()) &&
        field.sourceValue.join(' ').length > 20
      ) {
        delete langObj[field.key];
        stripped = true;
      }
    }
  }

  return stripped;
}

async function main(): Promise<void> {
  const { tables, langs, dryRun } = parseArgs();
  const provider = getActiveTranslationProvider();
  const supabase = getSupabaseClient();

  console.log('===============================================================');
  console.log('  Vibes of Egypt — Dynamic Multi-Language Catalog Pre-Warmer');
  console.log('===============================================================');
  console.log(`  Supported languages : ${SUPPORTED_LANGUAGES.join(', ')}`);
  console.log(`  Target languages    : ${langs.join(', ')}`);
  console.log(`  Active provider     : ${provider.name}`);
  console.log(`  Tables              : ${tables.join(', ')}`);
  console.log(`  Dry run             : ${dryRun}`);
  console.log('---------------------------------------------------------------');

  const summary: Record<string, { total: number; updated: number; skipped: number; failed: number }> =
    {};

  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('*');
    if (error) {
      console.error(`[${table}] Query failed: ${error.message}`);
      summary[table] = { total: 0, updated: 0, skipped: 0, failed: 1 };
      continue;
    }

    const rows = (data ?? []) as Array<Record<string, unknown>>;
    let updated = 0;
    let skipped = 0;
    let failed = 0;

    console.log(`\n[${table}] Inspecting ${rows.length} row(s)...`);

    // 1. Clean any stale untranslated fallback copies in memory (and DB if found)
    for (const row of rows) {
      const cleaned = stripUntranslatedFallbackCopies(table, row, langs);
      if (cleaned && !dryRun && typeof row.id === 'string') {
        await supabase
          .from(table)
          .update({ translations: row.translations })
          .eq('id', row.id);
      }
    }

    // 2 & 3. Pre-warm and immediately persist per language so progress is durable after each language
    const updatedRowIds = new Set<string>();
    const failedRowIds = new Set<string>();

    for (const lang of langs) {
      const rowsNeedingLang = rows.filter(
        (row) => getMissingTranslatableFields(table, row, lang).length > 0
      );
      if (rowsNeedingLang.length === 0) continue;

      if (dryRun) {
        for (const row of rowsNeedingLang) {
          updatedRowIds.add(String(row.id ?? ''));
        }
        continue;
      }

      const uniqueTexts = new Set<string>();
      for (const row of rowsNeedingLang) {
        const missing = getMissingTranslatableFields(table, row, lang);
        for (const f of missing) {
          if (f.kind === 'string') {
            uniqueTexts.add(f.sourceValue as string);
          } else {
            for (const item of f.sourceValue as string[]) {
              if (item.trim()) uniqueTexts.add(item);
            }
          }
        }
      }

      if (uniqueTexts.size > 0) {
        console.log(
          `  [${table}] Pre-translating ${uniqueTexts.size} unique strings (${rowsNeedingLang.length} rows) -> ${lang}...`
        );
        await translateTexts(Array.from(uniqueTexts), DEFAULT_LANGUAGE, lang);
      }

      for (const row of rowsNeedingLang) {
        const rowId = String(row.id ?? '');
        try {
          const before = JSON.stringify(row.translations ?? {});
          const afterMap = await ensureRowTranslated(table, row, [lang], {
            persist: true,
            invalidateCache: false,
          });
          row.translations = afterMap;
          if (JSON.stringify(afterMap) !== before) {
            updatedRowIds.add(rowId);
          }
        } catch (err) {
          failedRowIds.add(rowId);
          console.error(
            `  [ERROR] ${table}/${rowId} (${lang}):`,
            err instanceof Error ? err.message : String(err)
          );
        }
      }
    }

    updated = updatedRowIds.size;
    failed = failedRowIds.size;
    skipped = Math.max(0, rows.length - updated - failed);

    console.log(
      `  [${table}] Done: total=${rows.length}, updated=${updated}, skipped=${skipped}, failed=${failed}`
    );
    summary[table] = { total: rows.length, updated, skipped, failed };
  }

  console.log('\n===============================================================');
  console.log('  Translation Pre-Warm Summary');
  console.log('===============================================================');
  let grandTotal = 0;
  let grandUpdated = 0;
  let grandSkipped = 0;
  let grandFailed = 0;

  for (const [table, stats] of Object.entries(summary)) {
    grandTotal += stats.total;
    grandUpdated += stats.updated;
    grandSkipped += stats.skipped;
    grandFailed += stats.failed;
    console.log(
      `  ${table.padEnd(24)} total=${String(stats.total).padStart(3)}  updated=${String(stats.updated).padStart(3)}  skipped=${String(stats.skipped).padStart(3)}  failed=${stats.failed}`
    );
  }
  console.log('---------------------------------------------------------------');
  console.log(
    `  ${'TOTAL'.padEnd(24)} total=${String(grandTotal).padStart(3)}  updated=${String(grandUpdated).padStart(3)}  skipped=${String(grandSkipped).padStart(3)}  failed=${grandFailed}`
  );
  console.log('===============================================================');

  if (grandFailed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Fatal error running translateAllCatalog:', err);
  process.exit(1);
});
