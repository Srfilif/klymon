import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  Version,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../identity/jwt-auth.guard';
import { UsersService } from '../identity/users.service';
import { AliasDto, aliasSchema, UpdateProfileDto, updateProfileSchema, type AliasInput, type UpdateProfileInput } from './dto/profile.dto';
import { ProfileService } from './profile.service';

interface AuthedRequest {
  user: { id: string; sessionId: string };
}

@ApiTags('users')
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly profiles: ProfileService,
  ) {}

  @Get('me')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async me(@Req() req: AuthedRequest) {
    const profile = await this.users.findPublicById(req.user.id);
    if (!profile) throw new NotFoundException('User not found.');
    return profile;
  }

  @Patch('me')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiBody({ type: UpdateProfileDto })
  patchMe(@Body(new ZodValidationPipe<UpdateProfileInput>(updateProfileSchema)) body: UpdateProfileInput, @Req() req: AuthedRequest) {
    return this.profiles.update(req.user.id, body);
  }

  @Get('me/aliases')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  aliases(@Req() req: AuthedRequest) {
    return this.profiles.listAliases(req.user.id);
  }

  @Post('me/aliases')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiBody({ type: AliasDto })
  addAlias(@Body(new ZodValidationPipe<AliasInput>(aliasSchema)) body: AliasInput, @Req() req: AuthedRequest) {
    return this.profiles.addAlias(req.user.id, body.alias);
  }

  @Delete('me/aliases/:id')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async removeAlias(@Param('id') id: string, @Req() req: AuthedRequest): Promise<void> {
    await this.profiles.removeAlias(req.user.id, id);
  }

  @Get(':identifier')
  @Version('1')
  async publicProfile(@Param('identifier') identifier: string) {
    const profile = await this.profiles.publicProfile(identifier);
    if (!profile) throw new NotFoundException('User not found.');
    return profile;
  }
}
