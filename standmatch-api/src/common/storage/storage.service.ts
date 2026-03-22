// [STANDMATCH] Règle : Stockage de fichiers centralisé
// Raison : Un seul service pour gérer Supabase Storage (ou S3) — pluggable selon STORAGE_PROVIDER

import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';

export interface UploadResult {
  url: string;
  path: string;
  bucket: string;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private supabase: SupabaseClient | null = null;
  private readonly provider: string;
  private readonly bucket: string;

  constructor(private readonly configService: ConfigService) {
    this.provider = configService.get<string>('STORAGE_PROVIDER', 'supabase');
    this.bucket = configService.get<string>('SUPABASE_BUCKET', 'certifications');

    if (this.provider === 'supabase') {
      const url = configService.get<string>('SUPABASE_URL');
      const key = configService.get<string>('SUPABASE_SERVICE_KEY');

      if (url && key && !url.includes('REPLACE')) {
        this.supabase = createClient(url, key);
      } else {
        this.logger.warn('Supabase non configuré — uploads désactivés (mode dev)');
      }
    }
  }

  /**
   * Upload un fichier vers Supabase Storage
   * Retourne l'URL publique du fichier
   */
  async upload(
    file: Express.Multer.File,
    folder: string,
  ): Promise<UploadResult> {
    // Mode développement sans Supabase configuré — URL simulée
    if (!this.supabase) {
      this.logger.warn(`[DEV] Upload simulé : ${file.originalname}`);
      const fakePath = `${folder}/${uuidv4()}${path.extname(file.originalname)}`;
      return {
        url: `https://placeholder.storage/${this.bucket}/${fakePath}`,
        path: fakePath,
        bucket: this.bucket,
      };
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `${folder}/${uuidv4()}${ext}`;

    const { data, error } = await this.supabase.storage
      .from(this.bucket)
      .upload(filename, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      this.logger.error(`Erreur upload Supabase : ${error.message}`);
      throw new InternalServerErrorException('Erreur lors de l\'upload du fichier');
    }

    // Récupère l'URL publique
    const { data: publicData } = this.supabase.storage
      .from(this.bucket)
      .getPublicUrl(data.path);

    return {
      url: publicData.publicUrl,
      path: data.path,
      bucket: this.bucket,
    };
  }

  /**
   * Supprime un fichier du storage
   */
  async delete(filePath: string): Promise<void> {
    if (!this.supabase) {
      this.logger.warn(`[DEV] Suppression simulée : ${filePath}`);
      return;
    }

    const { error } = await this.supabase.storage
      .from(this.bucket)
      .remove([filePath]);

    if (error) {
      this.logger.error(`Erreur suppression Supabase : ${error.message}`);
    }
  }
}
