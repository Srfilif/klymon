import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

/** Banner presets are rendered by the clients; the API only stores the id. */
export const BANNER_PRESETS = ['aurora', 'cubes', 'nebula', 'forest', 'ember', 'ocean', 'mono'] as const;
export const MAX_ALIASES = 2;
/** Pose of the Klymon skin shown on the profile. `static` is the plain front view. */
export const SKIN_POSES = ['static', 'idle', 'walk', 'run', 'fly'] as const;

export const updateProfileSchema = z
  .object({
    bio: z.string().max(280).nullable(),
    banner: z.enum(BANNER_PRESETS).nullable(),
    skinPose: z.enum(SKIN_POSES),
    /** Id of one of the user's linked Minecraft accounts, or null to show none. */
    displaySkinId: z.string().uuid().nullable(),
    profilePublic: z.boolean(),
    showInventory: z.boolean(),
    showStats: z.boolean(),
  })
  .partial()
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const aliasSchema = z
  .object({
    alias: z.string().regex(/^(?!me$)[A-Za-z0-9_]{3,20}$/, 'Alias must be 3-20 letters, digits or underscores.'),
  })
  .strict();

export type AliasInput = z.infer<typeof aliasSchema>;

/** Swagger shapes (runtime validation is the zod schemas above). */
export class UpdateProfileDto {
  @ApiProperty({ example: 'Speedrunner & builder.', maxLength: 280, nullable: true, required: false })
  bio?: string | null;

  @ApiProperty({ enum: BANNER_PRESETS, nullable: true, required: false })
  banner?: string | null;

  @ApiProperty({ enum: SKIN_POSES, required: false })
  skinPose?: string;

  @ApiProperty({ nullable: true, required: false, description: 'Linked Minecraft account id shown on the profile.' })
  displaySkinId?: string | null;

  @ApiProperty({ required: false })
  profilePublic?: boolean;

  @ApiProperty({ required: false })
  showInventory?: boolean;

  @ApiProperty({ required: false })
  showStats?: boolean;
}

export class AliasDto {
  @ApiProperty({ example: 'steve_alt', minLength: 3, maxLength: 20 })
  alias!: string;
}
