import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsMongoId, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { CENTER_TYPES, PARISHES, SUPPLY_CATEGORIES, SUPPLY_STATUSES } from '../../../schemas';

export class GeoPointDto {
  @IsIn(['Point']) type!: 'Point';
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(2) @IsNumber({}, { each: true }) coordinates!: [number, number];
}

export class CreateFacilityDto {
  @IsString() @MaxLength(160) name!: string;
  @IsIn(PARISHES) parish!: string;
  @IsIn(CENTER_TYPES) type!: string;
  @ValidateNested() @Type(() => GeoPointDto) location!: GeoPointDto;
  @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) activeOnCallSpecialties!: string[];
  @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) openingHours!: string[];
  @IsOptional() @IsString() @MaxLength(80) contact?: string;
}

export class CreateSupplyDto {
  @IsString() @MaxLength(160) name!: string;
  @IsIn(SUPPLY_CATEGORIES) category!: string;
  @IsMongoId() facilityId!: string;
  @Type(() => Number) @IsNumber() @Min(0) @Max(1000000) quantity!: number;
  @IsIn(SUPPLY_STATUSES) status!: string;
  @IsString() @Matches(/^[A-Z0-9-]{6,80}$/) traceCode!: string;
}

export class FacilityQueryDto {
  @IsOptional() @IsIn(PARISHES) parish?: string;
  @IsOptional() @IsIn(CENTER_TYPES) type?: string;
  @IsOptional() @Transform(({ value }) => value === true || value === 'true') @IsBoolean() onCall?: boolean;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-180) @Max(180) longitude?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-90) @Max(90) latitude?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(1) @Max(50000) radiusMeters?: number;
  @IsOptional() @IsString() @MaxLength(120) q?: string;
}

export class SupplyQueryDto {
  @IsOptional() @IsIn(SUPPLY_CATEGORIES) category?: string;
  @IsOptional() @IsIn(SUPPLY_STATUSES) status?: string;
  @IsOptional() @IsMongoId() facilityId?: string;
  @IsOptional() @IsString() @MaxLength(120) q?: string;
}

export class QrVerifyDto {
  @IsString() @MaxLength(80) @Matches(/^[A-Za-z0-9-]{6,80}$/) code!: string;
}
