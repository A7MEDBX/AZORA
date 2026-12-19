import { Router, type Request, type Response } from 'express';
import { getSitePageBySlug } from '../services/sitePage.service';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get(
  '/:slug',
  asyncHandler(async (req: Request, res: Response) => {
    const slug = String(req.params.slug ?? '').trim();
    const lang = typeof req.query.lang === 'string' ? req.query.lang : undefined;
    const page = await getSitePageBySlug(slug, lang);
    res.json({ data: page });
  })
);

export default router;
