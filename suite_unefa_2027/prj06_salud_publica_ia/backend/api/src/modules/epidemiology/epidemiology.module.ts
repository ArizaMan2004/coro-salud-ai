import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CommunityReport, CommunityReportSchema } from '../../schemas';
import { EpidemiologyController } from './epidemiology.controller';
import { EpidemiologyService } from './epidemiology.service';
import { RadarGateway } from './gateways/radar.gateway';

@Module({
  imports: [MongooseModule.forFeature([{ name: CommunityReport.name, schema: CommunityReportSchema }])],
  controllers: [EpidemiologyController],
  providers: [EpidemiologyService, RadarGateway],
})
export class EpidemiologyModule {}
