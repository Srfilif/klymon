import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { OptionalAuthGuard } from './optional-auth.guard';
import { SkinsController } from './skins.controller';
import { SkinsService } from './skins.service';

@Module({
  imports: [IdentityModule],
  controllers: [SkinsController],
  providers: [SkinsService, OptionalAuthGuard],
})
export class SkinsModule {}
