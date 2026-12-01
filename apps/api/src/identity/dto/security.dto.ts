import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

const password = z.string().min(1).max(72);
const code = z.string().min(6).max(16);

export const changeEmailSchema = z.object({ newEmail: z.string().email().max(320), password, code: code.optional() }).strict();
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;

export const enableTwoFactorSchema = z.object({ code }).strict();
export type EnableTwoFactorInput = z.infer<typeof enableTwoFactorSchema>;

/** Password plus a live code: used to disable 2FA or rotate its recovery codes. */
export const twoFactorActionSchema = z.object({ password, code }).strict();
export type TwoFactorActionInput = z.infer<typeof twoFactorActionSchema>;

/** Password, plus the code when 2FA is on. */
export const accountActionSchema = z.object({ password, code: code.optional() }).strict();
export type AccountActionInput = z.infer<typeof accountActionSchema>;

export const deleteAccountSchema = z
  .object({ password, code: code.optional(), confirmUsername: z.string().min(3).max(20) })
  .strict();
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

/** Swagger shapes (runtime validation is the zod schemas above). */
export class ChangeEmailDto {
  @ApiProperty({ example: 'new@example.com' })
  newEmail!: string;

  @ApiProperty({ description: 'Current password.' })
  password!: string;

  @ApiProperty({ required: false, description: 'Required when two-factor is enabled.' })
  code?: string;
}

export class EnableTwoFactorDto {
  @ApiProperty({ example: '123456', description: 'Code from the authenticator app.' })
  code!: string;
}

export class TwoFactorActionDto {
  @ApiProperty()
  password!: string;

  @ApiProperty({ description: 'Authenticator code or a recovery code.' })
  code!: string;
}

export class AccountActionDto {
  @ApiProperty()
  password!: string;

  @ApiProperty({ required: false, description: 'Required when two-factor is enabled.' })
  code?: string;
}

export class DeleteAccountDto extends AccountActionDto {
  @ApiProperty({ description: 'Must equal the username, as a typing confirmation.' })
  confirmUsername!: string;
}
