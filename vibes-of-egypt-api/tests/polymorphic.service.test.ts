import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockMaybeSingle = vi.fn();
const mockEq = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();

vi.mock('../src/config/supabase', () => ({
  getSupabaseClient: () => ({
    from: (...args: unknown[]) => mockFrom(...args),
  }),
}));

import { validatePolymorphicTarget } from '../src/services/polymorphic.service';

describe('validatePolymorphicTarget', () => {
  const validUuid = '11111111-1111-4111-8111-111111111111';

  beforeEach(() => {
    vi.clearAllMocks();
    const chain = {
      select: (...args: unknown[]) => {
        mockSelect(...args);
        return chain;
      },
      eq: (...args: unknown[]) => {
        mockEq(...args);
        return chain;
      },
      maybeSingle: () => mockMaybeSingle(),
    };
    mockFrom.mockReturnValue(chain);
  });

  it('rejects unsupported targetType with 400 INVALID_TARGET_TYPE', async () => {
    await expect(validatePolymorphicTarget('invalid-type', validUuid)).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_TARGET_TYPE',
    });
  });

  it('rejects malformed UUID targetId with 400 INVALID_TARGET_ID', async () => {
    await expect(validatePolymorphicTarget('tour', 'not-a-uuid')).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_TARGET_ID',
    });
  });

  it('returns validated target for a published destination (uses name column)', async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: { id: validUuid, slug: 'luxor', name: 'Luxor' },
      error: null,
    });

    const result = await validatePolymorphicTarget('destination', validUuid);
    expect(mockFrom).toHaveBeenCalledWith('destinations');
    expect(mockSelect).toHaveBeenCalledWith('id, slug, name');
    expect(mockEq).toHaveBeenCalledWith('is_published', true);
    expect(result).toEqual({
      targetType: 'destination',
      targetId: validUuid,
      slug: 'luxor',
      title: 'Luxor',
    });
  });

  it('allows unpublished target when allowUnpublished is true', async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: { id: validUuid, slug: 'draft-tour', title: 'Draft Tour' },
      error: null,
    });

    const result = await validatePolymorphicTarget('tour', validUuid, { allowUnpublished: true });
    expect(mockFrom).toHaveBeenCalledWith('tours');
    expect(mockEq).not.toHaveBeenCalledWith('is_published', true);
    expect(result.title).toBe('Draft Tour');
  });

  it('throws 400 INVALID_TARGET_REFERENCE when record does not exist', async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    await expect(validatePolymorphicTarget('package', validUuid)).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_TARGET_REFERENCE',
    });
  });
});
