import { Body, Controller, Get, Post } from '@nestjs/common';
import { DISCLAIMER, emergencyContacts, REFERRAL_HOSPITAL } from '../../health';
import { OrientationDto } from './dto/orientation.dto';
import { OrientationService } from './orientation.service';

@Controller('v1/orientation')
export class OrientationController {
  constructor(private readonly orientation: OrientationService) {}

  @Post()
  answer(@Body() dto: OrientationDto) {
    return this.orientation.answer(dto.text);
  }

  @Get('safety')
  safety() {
    return {
      disclaimer: DISCLAIMER,
      referralHospital: REFERRAL_HOSPITAL,
      emergencyContacts: emergencyContacts(),
      rules: [
        'No se prescriben medicamentos, dosis ni tratamientos.',
        'No se emiten diagnósticos médicos definitivos.',
        'Las banderas rojas se derivan de inmediato al hospital de referencia.',
        'Toda orientación incluye un descargo ético y no sustituye la atención profesional.',
      ],
    };
  }
}
