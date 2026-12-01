import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { ProfileService } from './profile.service';
import { UsersController } from './users.controller';

@Module({
  imports: [IdentityModule],
  controllers: [UsersController],
  providers: [ProfileService],
})
export class UsersModule {}
