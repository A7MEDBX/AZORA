import type { Request, Response } from 'express';
import { resolveRequestedLanguage } from '../config/languages';
import { searchCatalog } from '../services/search.service';
import type { SearchQuery } from '../validators/search.validator';

export async function handleSearch(req: Request, res: Response): Promise<void> {
  const query = (res.locals.validated as { query: SearchQuery }).query;
  const lang = resolveRequestedLanguage(query.lang ?? req.query.lang, req.headers['accept-language']);
  const hasExplicitLang =
    (typeof query.lang === 'string' && query.lang.trim().length > 0) ||
    (typeof req.query.lang === 'string' && req.query.lang.trim().length > 0);
  const payload = await searchCatalog({ ...query, lang }, { slimTranslations: hasExplicitLang });
  res.status(200).json(payload);
}
