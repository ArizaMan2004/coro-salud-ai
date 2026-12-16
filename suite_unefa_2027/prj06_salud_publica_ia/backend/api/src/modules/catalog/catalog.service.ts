import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, isValidObjectId, Model } from 'mongoose';
import * as QRCode from 'qrcode';
import { Facility, Protocol, Supply } from '../../schemas';
import { FacilityQueryDto, SupplyQueryDto } from './dto/catalog.dto';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class CatalogService {
  constructor(
    @InjectModel(Facility.name) private readonly facilities: Model<Facility>,
    @InjectModel(Supply.name) private readonly supplies: Model<Supply>,
    @InjectModel(Protocol.name) private readonly protocols: Model<Protocol>,
  ) {}

  listFacilities(query: FacilityQueryDto) {
    const hasLongitude = query.longitude !== undefined;
    const hasLatitude = query.latitude !== undefined;
    if (hasLongitude !== hasLatitude) {
      throw new BadRequestException('longitude y latitude deben enviarse juntas.');
    }

    const filter: Record<string, unknown> = {};
    if (query.parish) filter.parish = query.parish;
    if (query.type) filter.type = query.type;
    if (query.onCall !== undefined) filter['onCall.active'] = query.onCall;
    if (query.q) filter.name = new RegExp(escapeRegExp(query.q.trim()), 'i');
    if (hasLongitude && hasLatitude) {
      filter.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [query.longitude, query.latitude] },
          $maxDistance: query.radiusMeters ?? 10000,
        },
      };
    }

    const cursor = this.facilities.find(filter as FilterQuery<Facility>).limit(100).lean();
    return hasLongitude ? cursor : cursor.sort({ parish: 1, name: 1 });
  }

  async getFacility(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Identificador de centro no válido.');
    const facility = await this.facilities.findById(id).lean();
    if (!facility) throw new NotFoundException('Centro no encontrado.');
    const supplies = await this.supplies.find({ facilityId: id }).sort({ category: 1, name: 1 }).lean();
    return { facility, supplies };
  }

  listSupplies(query: SupplyQueryDto) {
    const filter: Record<string, unknown> = {};
    if (query.category) filter.category = query.category;
    if (query.status) filter.status = query.status;
    if (query.facilityId) filter.facilityId = query.facilityId;
    if (query.q) {
      const pattern = new RegExp(escapeRegExp(query.q.trim()), 'i');
      filter.$or = [{ name: pattern }, { lot: pattern }, { traceCode: pattern }, { facilityName: pattern }];
    }
    return this.supplies.find(filter as FilterQuery<Supply>).sort({ facilityName: 1, category: 1, name: 1 }).limit(300).lean();
  }

  async verifySupply(code: string) {
    const supply = await this.supplies.findOne({ traceCode: code.trim() }).lean();
    if (!supply) return null;
    return {
      traceCode: supply.traceCode,
      name: supply.name,
      category: supply.category,
      status: supply.status,
      quantity: supply.quantity,
      unit: supply.unit,
      lot: supply.lot,
      expiresAt: supply.expiresAt,
      facilityId: supply.facilityId,
      facilityName: supply.facilityName,
      lastCountedAt: supply.lastCountedAt,
      updatedAt: (supply as unknown as { updatedAt?: Date }).updatedAt,
      qrPayload: JSON.stringify({ code: supply.traceCode, name: supply.name, facility: supply.facilityName }),
    };
  }

  async qrPng(code: string): Promise<Buffer> {
    const supply = await this.verifySupply(code);
    if (!supply) throw new NotFoundException('Código de trazabilidad no encontrado.');
    return QRCode.toBuffer(supply.qrPayload, {
      type: 'png',
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#065F46', light: '#F8FAFC' },
    });
  }

  async summary() {
    const [facilities, onCall, supplies, available, protocols, byParish, byType] = await Promise.all([
      this.facilities.countDocuments({}),
      this.facilities.countDocuments({ 'onCall.active': true }),
      this.supplies.countDocuments({}),
      this.supplies.countDocuments({ status: 'available' }),
      this.protocols.countDocuments({ approved: true }),
      this.facilities.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$parish', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      this.facilities.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);
    return {
      facilities,
      activeOnCall: onCall,
      supplies,
      availableSupplies: available,
      protocols,
      byParish: byParish.map(item => ({ parish: item._id, count: item.count })),
      byType: byType.map(item => ({ type: item._id, count: item.count })),
      dataQualityNote: 'Las coordenadas de los centros son referencias aproximadas. Confirma horarios y guardias con cada establecimiento.',
    };
  }
}
