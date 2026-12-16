import { Controller, Get, Query } from '@nestjs/common';
import { ProtocolSearchQueryDto } from './dto/orientation.dto';
import { OrientationService } from './orientation.service';

@Controller('v1/protocols')
export class ProtocolSearchController {
  constructor(private readonly orientation: OrientationService) {}

  @Get('search')
  search(@Query() query: ProtocolSearchQueryDto) {
    return this.orientation.searchProtocols(query.q);
  }
}
