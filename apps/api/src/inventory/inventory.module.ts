import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { CosmeticsService, WelcomeGrantsService } from './cosmetics.service';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

@Module({
  imports: [IdentityModule],
  controllers: [InventoryController],
  providers: [CosmeticsService, WelcomeGrantsService, InventoryService],
  exports: [CosmeticsService, WelcomeGrantsService, InventoryService],
})
export class InventoryModule {}
