import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req, Res, StreamableFile, UseGuards, Version } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../identity/jwt-auth.guard';
import { OptionalAuthGuard } from './optional-auth.guard';
import {
  communityQuerySchema,
  CreateSkinDto,
  createSkinSchema,
  UpdateSkinDto,
  updateSkinSchema,
  UseSkinDto,
  useSkinSchema,
  type CommunityQuery,
  type CreateSkinInput,
  type UpdateSkinInput,
  type UseSkinInput,
} from './dto/skins.dto';
import { SkinsService } from './skins.service';

interface Req_ {
  user?: { id: string; sessionId: string };
}

interface HeaderSink {
  setHeader(name: string, value: string): void;
}

const viewerOf = (req: Req_): string | null => req.user?.id ?? null;

@ApiTags('skins')
@Controller({ path: 'skins', version: '1' })
export class SkinsController {
  constructor(private readonly skins: SkinsService) {}

  @Post()
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiBody({ type: CreateSkinDto })
  create(@Body(new ZodValidationPipe<CreateSkinInput>(createSkinSchema)) body: CreateSkinInput, @Req() req: Req_) {
    return this.skins.create(req.user!.id, body);
  }

  @Get('mine')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  mine(@Req() req: Req_) {
    return this.skins.listMine(req.user!.id);
  }

  /** Public explorer. Works signed out; signed-in viewers also get `active` flags. */
  @Get('community')
  @Version('1')
  @UseGuards(OptionalAuthGuard)
  community(@Query(new ZodValidationPipe<CommunityQuery>(communityQuerySchema)) query: CommunityQuery, @Req() req: Req_) {
    return this.skins.community(query, viewerOf(req));
  }

  @Put('active')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiBody({ type: UseSkinDto })
  use(@Body(new ZodValidationPipe<UseSkinInput>(useSkinSchema)) body: UseSkinInput, @Req() req: Req_) {
    return this.skins.use(req.user!.id, body.skinId, body.accountId);
  }

  @Get(':id')
  @Version('1')
  @UseGuards(OptionalAuthGuard)
  get(@Param('id', ParseUUIDPipe) id: string, @Req() req: Req_) {
    return this.skins.get(id, viewerOf(req));
  }

  /** PNG bytes. Public skins are cacheable; private ones need the owner's token. */
  @Get(':id/texture')
  @Version('1')
  @UseGuards(OptionalAuthGuard)
  @Header('Content-Type', 'image/png')
  async texture(@Param('id', ParseUUIDPipe) id: string, @Req() req: Req_, @Res({ passthrough: true }) res: HeaderSink): Promise<StreamableFile> {
    const { bytes, sha256, isPublic } = await this.skins.texture(id, viewerOf(req));
    res.setHeader('ETag', `"${sha256}"`);
    res.setHeader('Cache-Control', isPublic ? 'public, max-age=300' : 'private, no-store');
    if (isPublic) res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return new StreamableFile(bytes);
  }

  @Patch(':id')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiBody({ type: UpdateSkinDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe<UpdateSkinInput>(updateSkinSchema)) body: UpdateSkinInput, @Req() req: Req_) {
    return this.skins.update(req.user!.id, id, body);
  }

  @Delete(':id')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: Req_): Promise<void> {
    await this.skins.remove(req.user!.id, id);
  }
}
