import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Protocol, ProtocolSchema } from '../../schemas';
import { OrientationController } from './orientation.controller';
import { ProtocolSearchController } from './protocol-search.controller';
import { OrientationService } from './orientation.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Protocol.name, schema: ProtocolSchema }])],
  controllers: [OrientationController, ProtocolSearchController],
  providers: [OrientationService],
  exports: [OrientationService],
})
export class OrientationModule {}
