import type { Request, Response } from 'express';
import { createTripPlan } from '../services/tripPlan.service';
import { AppError } from '../types/api';
import type { CreateTripPlanInput } from '../validators/tripPlan.validator';

export async function handleCreateTripPlan(_req: Request, res: Response): Promise<void> {
  const body = (res.locals.validated as { body: CreateTripPlanInput }).body;
  if (body.website && body.website.trim().length > 0) {
    throw new AppError('Invalid submission detected.', 400, 'SPAM_DETECTED');
  }
  const confirmation = await createTripPlan(body);
  res.status(201).json({ data: confirmation });
}
