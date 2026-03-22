// Tous les champs sont optionnels pour la mise à jour partielle (PATCH)
import { PartialType } from '@nestjs/swagger';
import { CreateMonteurDto } from './create-monteur.dto';

export class UpdateMonteurDto extends PartialType(CreateMonteurDto) {}
