import { Body, Controller, Get, Post } from '@nestjs/common';
import { CreateReportDto } from './dto/create-report.dto';
import { EpidemiologyService } from './epidemiology.service';

@Controller('v1/reports')
export class EpidemiologyController {
  constructor(private readonly epidemiology: EpidemiologyService) {}

  @Post()
  createReport(@Body() dto: CreateReportDto) {
    return this.epidemiology.record(dto);
  }

  @Get('stats')
  stats() {
    return this.epidemiology.stats();
  }
}
