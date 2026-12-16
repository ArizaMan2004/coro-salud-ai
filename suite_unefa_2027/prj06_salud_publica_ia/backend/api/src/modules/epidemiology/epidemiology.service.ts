import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { CommunityReport } from '../../schemas';
import { createEmbedding, cosineSimilarity, DISCLAIMER, emergencyResponse, RED_FLAGS } from '../../health';
import { CreateReportDto } from './dto/create-report.dto';
import { RadarGateway } from './gateways/radar.gateway';

const WINDOW_MS = 24 * 60 * 60 * 1000;
const SIMILARITY_THRESHOLD = 0.82;
const RADIUS_METERS = 500;
const MIN_REPORTS = 5;

interface NearbyReport {
  embedding: number[];
  parish: string;
  symptomCategory: string;
}

@Injectable()
export class EpidemiologyService {
  constructor(
    @InjectModel(CommunityReport.name) private readonly reports: Model<CommunityReport>,
    private readonly gateway: RadarGateway,
  ) {}

  async record(dto: CreateReportDto) {
    const text = dto.text.trim();
    const [longitude, latitude] = dto.coordinates;
    if (!text || text.length > 600 || !Number.isFinite(longitude) || !Number.isFinite(latitude)
      || Math.abs(longitude) > 180 || Math.abs(latitude) > 90) {
      throw new BadRequestException('Ubicación o reporte no válido.');
    }

    // Emergency red flags are never stored as community signals.
    if (RED_FLAGS.some(pattern => pattern.test(text))) {
      return { accepted: false, emergency: true, response: emergencyResponse(), disclaimer: DISCLAIMER, alert: null };
    }

    const embedding = await createEmbedding(text);
    const now = new Date();
    await this.reports.create({
      symptomCategory: dto.symptomCategory,
      embedding,
      location: { type: 'Point', coordinates: [longitude, latitude] },
      parish: dto.parish,
      reportedAt: now,
    });

    const nearby = await this.reports.find({
      reportedAt: { $gte: new Date(now.getTime() - WINDOW_MS), $lte: now },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [longitude, latitude] },
          $maxDistance: RADIUS_METERS,
        },
      },
    }).select('embedding parish symptomCategory').lean<NearbyReport[]>();

    const cluster = nearby.filter(report => cosineSimilarity(embedding, report.embedding) >= SIMILARITY_THRESHOLD);

    if (cluster.length < MIN_REPORTS) {
      return {
        accepted: true,
        alert: null,
        clusterCount: cluster.length,
        minimumReports: MIN_REPORTS,
        disclaimer: DISCLAIMER,
      };
    }

    const predominant = <T extends string>(values: T[], fallback: T): T => {
      const counts = new Map<T, number>();
      for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
      return [...counts.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] ?? fallback;
    };
    const alert = {
      id: randomUUID(),
      parish: predominant(cluster.map(report => report.parish), dto.parish),
      symptomCategory: predominant(cluster.map(report => report.symptomCategory), dto.symptomCategory),
      count: cluster.length,
      radiusMeters: RADIUS_METERS,
      windowHours: 24,
      similarityThreshold: SIMILARITY_THRESHOLD,
      issuedAt: now.toISOString(),
      recommendation: 'Refuerza las medidas preventivas generales y consulta al centro de salud local. Señal comunitaria agregada, no es diagnóstico.',
      disclaimer: DISCLAIMER,
    };
    this.gateway.publish(alert);
    return { accepted: true, alert, clusterCount: cluster.length, minimumReports: MIN_REPORTS, disclaimer: DISCLAIMER };
  }

  async stats() {
    const since = new Date(Date.now() - WINDOW_MS);
    const [totalReports, byParish, byCategory] = await Promise.all([
      this.reports.countDocuments({ reportedAt: { $gte: since } }),
      this.reports.aggregate<{ _id: string; count: number }>([
        { $match: { reportedAt: { $gte: since } } },
        { $group: { _id: '$parish', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      this.reports.aggregate<{ _id: string; count: number }>([
        { $match: { reportedAt: { $gte: since } } },
        { $group: { _id: '$symptomCategory', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);
    return {
      windowHours: 24,
      totalReports,
      byParish: byParish.map(item => ({ parish: item._id, count: item.count })),
      byCategory: byCategory.map(item => ({ category: item._id, count: item.count })),
      radarRule: {
        minimumReports: MIN_REPORTS,
        similarityThreshold: SIMILARITY_THRESHOLD,
        radiusMeters: RADIUS_METERS,
        windowHours: 24,
      },
      privacy: 'No se almacena el texto original. Solo se conservan el vector y la ubicación precisa hasta 7 días.',
      disclaimer: DISCLAIMER,
    };
  }
}
