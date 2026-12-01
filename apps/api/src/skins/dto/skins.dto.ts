import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const SKIN_MODELS = ['classic', 'slim'] as const;
export const SKIN_VISIBILITIES = ['private', 'public'] as const;
export const MAX_SKINS_PER_USER = 20;

const name = z.string().trim().min(1).max(40);

export const createSkinSchema = z
  .object({
    name,
    model: z.enum(SKIN_MODELS).default('classic'),
    visibility: z.enum(SKIN_VISIBILITIES).default('private'),
    /** Base64 of the PNG file (no data: prefix). */
    texture: z.string().min(1).max(48 * 1024),
  })
  .strict();
export type CreateSkinInput = z.infer<typeof createSkinSchema>;

export const updateSkinSchema = z
  .object({ name: name.optional(), model: z.enum(SKIN_MODELS).optional(), visibility: z.enum(SKIN_VISIBILITIES).optional() })
  .strict();
export type UpdateSkinInput = z.infer<typeof updateSkinSchema>;

export const useSkinSchema = z.object({ skinId: z.string().uuid().nullable(), accountId: z.string().uuid().optional() }).strict();
export type UseSkinInput = z.infer<typeof useSkinSchema>;

export const communityQuerySchema = z.object({
  search: z.string().trim().max(40).optional(),
  model: z.enum(SKIN_MODELS).optional(),
  sort: z.enum(['recent', 'popular']).default('recent'),
  limit: z.coerce.number().int().min(1).max(48).default(24),
  offset: z.coerce.number().int().min(0).default(0),
});
export type CommunityQuery = z.infer<typeof communityQuerySchema>;

/** Swagger shapes (runtime validation is the zod schemas above). */
export class CreateSkinDto {
  @ApiProperty({ example: 'Mi skin azul', maxLength: 40 })
  name!: string;

  @ApiProperty({ enum: SKIN_MODELS, required: false })
  model?: string;

  @ApiProperty({ enum: SKIN_VISIBILITIES, required: false, description: 'private (default) or public.' })
  visibility?: string;

  @ApiProperty({ description: 'Base64-encoded 64x64 (or 64x32) PNG, max 32 KB.' })
  texture!: string;
}

export class UpdateSkinDto {
  @ApiProperty({ required: false })
  name?: string;

  @ApiProperty({ enum: SKIN_MODELS, required: false })
  model?: string;

  @ApiProperty({ enum: SKIN_VISIBILITIES, required: false })
  visibility?: string;
}

export class UseSkinDto {
  @ApiProperty({ nullable: true, description: 'Skin id to wear, or null to take it off.' })
  skinId!: string | null;
}
