import type { Request, Response } from 'express';
import { resolveRequestedLanguage } from '../config/languages';
import * as cruiseService from '../services/cruise.service';
import * as destinationService from '../services/destination.service';
import * as experienceService from '../services/experience.service';
import * as homeService from '../services/home.service';
import * as journalService from '../services/journal.service';
import * as offerService from '../services/offer.service';
import * as packageService from '../services/package.service';
import * as reviewService from '../services/review.service';
import * as tourService from '../services/tour.service';
import { applyOptionalPagination } from '../utils/pagination';
import type { CreatePublicReviewInput } from '../validators/review.validator';
import type {
  CruisesQuery,
  DestinationsQuery,
  ExperiencesQuery,
  JournalQuery,
  PackagesQuery,
  ReviewsQuery,
  SlugParams,
  ToursQuery,
} from '../validators/catalog.validator';

function getValidatedQuery<T>(res: Response): T {
  return ((res.locals.validated as { query?: T } | undefined)?.query ?? {}) as T;
}

function getValidatedSlug(req: Request, res: Response): string {
  const params = (res.locals.validated as { params?: SlugParams } | undefined)?.params;
  return params?.slug ?? String(req.params.slug ?? '');
}

function getLang(req: Request) {
  return resolveRequestedLanguage(req.query.lang, req.headers['accept-language']);
}

function getReadOptions(req: Request): { slimTranslations: boolean } {
  const hasExplicitLang = typeof req.query.lang === 'string' && req.query.lang.trim().length > 0;
  return { slimTranslations: hasExplicitLang };
}

export async function getHomePage(req: Request, res: Response): Promise<void> {
  const lang = getLang(req);
  const data = await homeService.getHomePageData(lang, getReadOptions(req));
  res.status(200).json({ data });
}

export async function getDestinations(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<DestinationsQuery>(res);
  const lang = getLang(req);
  const data = await destinationService.listDestinations(lang, getReadOptions(req));
  res.status(200).json(applyOptionalPagination(data, query));
}

export async function getDestinationBySlug(req: Request, res: Response): Promise<void> {
  const slug = getValidatedSlug(req, res);
  const lang = getLang(req);
  const data = await destinationService.getDestinationBySlug(slug, lang, getReadOptions(req));
  res.status(200).json({ data });
}

export async function getTours(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<ToursQuery>(res);
  const lang = getLang(req);
  const data = await tourService.listTours({ ...query, lang }, getReadOptions(req));
  res.status(200).json(applyOptionalPagination(data, query));
}

export async function getTourBySlug(req: Request, res: Response): Promise<void> {
  const slug = getValidatedSlug(req, res);
  const lang = getLang(req);
  const data = await tourService.getTourBySlug(slug, lang, getReadOptions(req));
  res.status(200).json({ data });
}

export async function getPackages(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<PackagesQuery>(res);
  const lang = getLang(req);
  const data = await packageService.listPackages({ ...query, lang }, getReadOptions(req));
  res.status(200).json(applyOptionalPagination(data, query));
}

export async function getPackageBySlug(req: Request, res: Response): Promise<void> {
  const slug = getValidatedSlug(req, res);
  const lang = getLang(req);
  const data = await packageService.getPackageBySlug(slug, lang, getReadOptions(req));
  res.status(200).json({ data });
}

export async function getCruises(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<CruisesQuery>(res);
  const lang = getLang(req);
  const data = await cruiseService.listCruises({ ...query, lang }, getReadOptions(req));
  res.status(200).json(applyOptionalPagination(data, query));
}

export async function getCruiseBySlug(req: Request, res: Response): Promise<void> {
  const slug = getValidatedSlug(req, res);
  const lang = getLang(req);
  const data = await cruiseService.getCruiseBySlug(slug, lang, getReadOptions(req));
  res.status(200).json({ data });
}

export async function getExperiences(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<ExperiencesQuery>(res);
  const lang = getLang(req);
  const data = await experienceService.listExperiences({ ...query, lang }, getReadOptions(req));
  res.status(200).json(applyOptionalPagination(data, query));
}

export async function getExperienceBySlug(req: Request, res: Response): Promise<void> {
  const slug = getValidatedSlug(req, res);
  const lang = getLang(req);
  const data = await experienceService.getExperienceBySlug(slug, lang, getReadOptions(req));
  res.status(200).json({ data });
}

export async function getJournalArticles(req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<JournalQuery>(res);
  const lang = getLang(req);
  const data = await journalService.listJournalArticles({ ...query, lang }, getReadOptions(req));
  res.status(200).json(applyOptionalPagination(data, query));
}

export async function getJournalArticleBySlug(req: Request, res: Response): Promise<void> {
  const slug = getValidatedSlug(req, res);
  const lang = getLang(req);
  const data = await journalService.getJournalArticleBySlug(slug, lang, getReadOptions(req));
  res.status(200).json({ data });
}

export async function getSpecialOffers(req: Request, res: Response): Promise<void> {
  const lang = getLang(req);
  const data = await offerService.listActiveSpecialOffers(lang, getReadOptions(req));
  res.status(200).json({ data, total: data.length });
}

export async function getReviews(_req: Request, res: Response): Promise<void> {
  const query = getValidatedQuery<ReviewsQuery>(res);
  const { data, meta } = await reviewService.listApprovedReviewsWithMeta(query);
  res.status(200).json({ data, total: data.length, meta });
}

export async function submitReview(_req: Request, res: Response): Promise<void> {
  const body = (res.locals.validated as { body: CreatePublicReviewInput }).body;
  const { review, approved } = await reviewService.createPublicReview(body);
  res.status(201).json({
    data: review,
    approved,
    message: approved
      ? 'Thank you for sharing your review! It is now live.'
      : 'Thank you for sharing your review! It has been received for moderation.',
  });
}
