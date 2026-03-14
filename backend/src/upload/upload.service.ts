import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import { Buffer } from 'buffer';

@Injectable()
export class UploadService {
  private s3Client: S3Client;
  private bucket: string;

  constructor(private configService: ConfigService) {
    const region = this.configService.get<string>('AWS_REGION') || 'us-east-1';
    this.bucket = this.configService.get<string>('AWS_S3_BUCKET') || 'keza-uploads';

    this.s3Client = new S3Client({
      region,
      credentials: {
        accessKeyId: this.configService.get<string>('AWS_ACCESS_KEY_ID') || '',
        secretAccessKey: this.configService.get<string>('AWS_SECRET_ACCESS_KEY') || '',
      },
    });
  }

  async uploadFile(buffer: Buffer, originalname: string, mimeType: string): Promise<string> {
    const key = `${uuidv4()}-${originalname.replace(/\s+/g, '_')}`;

    try {
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        // ACL: 'public-read', // Uncomment if bucket is not strictly private
      });

      await this.s3Client.send(command);

      // Construct public URL (assuming CloudFront or standard S3 HTTP access)
      return `https://${this.bucket}.s3.amazonaws.com/${key}`;
    } catch (error: any) {
      console.error('S3 Upload Error:', error);
      throw new InternalServerErrorException('File storage failed');
    }
  }
}