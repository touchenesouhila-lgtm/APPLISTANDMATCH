// [STANDMATCH] Règle : Validation des fichiers uploadés
// Raison : Seuls PDF, JPG, PNG acceptés pour les documents de certification (max 5 Mo)

import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mo

@Injectable()
export class FileValidationPipe implements PipeTransform {
  transform(file: Express.Multer.File, _metadata: ArgumentMetadata) {
    if (!file) {
      throw new BadRequestException('Fichier requis');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        'Format de fichier invalide — PDF, JPG ou PNG uniquement',
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      throw new BadRequestException('Fichier trop volumineux — maximum 5 Mo');
    }

    return file;
  }
}
