import type { Request, Response } from 'express';
import { createInquiry } from '../services/inquiry.service';
import { AppError } from '../types/api';
import type { CreateInquiryInput } from '../validators/inquiry.validator';

export async function handleCreateInquiry(_req: Request, res: Response): Promise<void> {
  const body = (res.locals.validated as { body: CreateInquiryInput }).body;
  if (body.website && body.website.trim().length > 0) {
    throw new AppError('Invalid submission detected.', 400, 'SPAM_DETECTED');
  }
  const confirmation = await createInquiry(body);
  res.status(201).json({ data: confirmation });
}
