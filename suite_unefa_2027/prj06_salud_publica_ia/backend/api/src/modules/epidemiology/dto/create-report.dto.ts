import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsNumber, IsString, MaxLength } from 'class-validator';
import { PARISHES, SYMPTOM_CATEGORIES } from '../../../schemas';

export class CreateReportDto {
  @IsIn(SYMPTOM_CATEGORIES) symptomCategory!: string;
  @IsString() @MaxLength(600) text!: string;
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(2) @IsNumber({}, { each: true }) coordinates!: [number, number];
  @IsIn(PARISHES) parish!: string;
}
