import { Controller, Get, NotFoundException, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CatalogService } from './catalog.service';
import { FacilityQueryDto, QrVerifyDto, SupplyQueryDto } from './dto/catalog.dto';

@Controller('v1')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('facilities')
  listFacilities(@Query() query: FacilityQueryDto) {
    return this.catalog.listFacilities(query);
  }

  @Get('facilities/:id')
  getFacility(@Param('id') id: string) {
    return this.catalog.getFacility(id);
  }

  @Get('supplies')
  listSupplies(@Query() query: SupplyQueryDto) {
    return this.catalog.listSupplies(query);
  }

  @Get('supplies/verify')
  async verifySupply(@Query() query: QrVerifyDto) {
    const supply = await this.catalog.verifySupply(query.code);
    if (!supply) throw new NotFoundException('Código de trazabilidad no encontrado.');
    return supply;
  }

  @Get('supplies/qr')
  async qr(@Query() query: QrVerifyDto, @Res() response: Response) {
    const png = await this.catalog.qrPng(query.code);
    response.setHeader('Content-Type', 'image/png');
    response.setHeader('Cache-Control', 'public, max-age=3600');
    response.send(png);
  }

  @Get('catalog/summary')
  summary() {
    return this.catalog.summary();
  }
}
