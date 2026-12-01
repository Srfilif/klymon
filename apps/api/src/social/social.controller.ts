import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../identity/jwt-auth.guard';
import { AchievementsService } from './achievements.service';
import { FriendsService } from './friends.service';
import { NotificationsService } from './notifications.service';

interface AuthedRequest {
  user: { id: string };
}

const listSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(30) }).strict();
const requestSchema = z.object({ username: z.string().min(3).max(20) }).strict();

@ApiTags('social')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ version: '1' })
export class SocialController {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly friends: FriendsService,
    private readonly achievements: AchievementsService,
  ) {}

  @Get('notifications')
  listNotifications(@Req() req: AuthedRequest, @Query(new ZodValidationPipe(listSchema)) q: z.infer<typeof listSchema>) {
    return this.notifications.list(req.user.id, q.limit);
  }

  @Post('notifications/read-all')
  @HttpCode(200)
  readAll(@Req() req: AuthedRequest) {
    return this.notifications.markAllRead(req.user.id);
  }

  @Post('notifications/:id/read')
  @HttpCode(204)
  async read(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    await this.notifications.markRead(req.user.id, id);
  }

  @Delete('notifications/:id')
  @HttpCode(204)
  async removeNotification(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    await this.notifications.remove(req.user.id, id);
  }

  @Get('friends')
  overview(@Req() req: AuthedRequest) {
    return this.friends.overview(req.user.id);
  }

  @Post('friends/requests')
  request(@Req() req: AuthedRequest, @Body(new ZodValidationPipe(requestSchema)) body: z.infer<typeof requestSchema>) {
    return this.friends.request(req.user.id, body.username);
  }

  @Post('friends/requests/:id/accept')
  @HttpCode(200)
  accept(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.friends.accept(req.user.id, id);
  }

  @Delete('friends/:id')
  @HttpCode(204)
  async removeFriend(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    await this.friends.remove(req.user.id, id);
  }

  @Get('achievements')
  listAchievements(@Req() req: AuthedRequest) {
    return this.achievements.list(req.user.id);
  }
}
