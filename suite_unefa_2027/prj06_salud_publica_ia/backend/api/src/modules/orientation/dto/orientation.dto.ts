import { IsString, MaxLength, MinLength } from 'class-validator';

export class OrientationDto {
  @IsString() @MinLength(1) @MaxLength(1200) text!: string;
}

export class ProtocolSearchQueryDto {
  @IsString() @MinLength(1) @MaxLength(1200) q!: string;
}
