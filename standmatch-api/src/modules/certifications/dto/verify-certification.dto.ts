// DTO utilisé par l'admin pour rejeter une certification avec une raison
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class RejectCertificationDto {
  @ApiPropertyOptional({
    example: 'Document illisible — veuillez soumettre une version plus nette',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  noteRejet?: string;
}
