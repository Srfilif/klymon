import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { PlayController } from './play.controller';
import { PlayService } from './play.service';

@Module({ imports: [IdentityModule], controllers: [PlayController], providers: [PlayService] })
export class PlayModule {}
