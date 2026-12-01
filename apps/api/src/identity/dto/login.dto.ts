import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const loginSchema = z
  .object({
    identifier: z.string().min(1).max(320),
    password: z.string().min(1).max(72),
    // Authenticator or recovery code; required only for accounts with two-factor enabled.
    totpCode: z.string().min(6).max(16).optional(),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;

/** Swagger shape (runtime validation is the zod schema above). */
export class LoginDto {
  @ApiProperty({ example: 'steve', description: 'Username or email address.' })
  identifier!: string;

  @ApiProperty({ example: 'correct-horse-battery-staple' })
  password!: string;

  @ApiProperty({ required: false, description: 'Authenticator or recovery code (accounts with 2FA).' })
  totpCode?: string;
}
