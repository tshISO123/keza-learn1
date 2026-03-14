
import { Controller, Post, UseInterceptors, UploadedFile, UseGuards, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AtGuard } from '../common/guards/at.guard';
import { UploadService } from './upload.service';
import { Buffer } from 'buffer';

interface MulterFile {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
    size: number;
}

@Controller('upload')
@UseGuards(AtGuard)
export class UploadController {
  constructor(private uploadService: UploadService) {}
  
  @Post()
  @UseInterceptors(FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  }))
  async uploadFile(@UploadedFile() file: MulterFile) {
    if (!file) {
        throw new BadRequestException('File is missing');
    }

    // SECURITY: Validate File Type via Magic Numbers
    const signature = file.buffer.toString('hex', 0, 4).toUpperCase();
    let isValid = false;
    if (signature.startsWith('FFD8FF')) isValid = true;      // JPEG
    else if (signature === '89504E47') isValid = true;      // PNG
    else if (signature === '25504446') isValid = true;      // PDF
    else if (signature === '47494638') isValid = true;      // GIF
    
    if (!isValid) {
        throw new BadRequestException('Invalid file format.');
    }

    // Process upload to S3
    const url = await this.uploadService.uploadFile(file.buffer, file.originalname, file.mimetype);
    
    return {
        url,
        filename: file.originalname,
        size: file.size
    };
  }
}
