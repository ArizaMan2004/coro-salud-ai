import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Facility, FacilitySchema, Protocol, ProtocolSchema, Supply, SupplySchema } from '../../schemas';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Facility.name, schema: FacilitySchema },
    { name: Supply.name, schema: SupplySchema },
    { name: Protocol.name, schema: ProtocolSchema },
  ])],
  controllers: [CatalogController],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
