import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { AchievementsService } from './achievements.service';
import { FriendsService } from './friends.service';
import { NotificationsService } from './notifications.service';
import { SocialController } from './social.controller';

@Module({
  imports: [IdentityModule],
  controllers: [SocialController],
  providers: [NotificationsService, FriendsService, AchievementsService],
  exports: [NotificationsService],
})
export class SocialModule {}
