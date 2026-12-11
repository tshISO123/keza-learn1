import { BadRequestException, Controller, Get, Param, Query, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AtGuard } from '../common/guards/at.guard';

const YT = 'https://www.googleapis.com/youtube/v3';
const VIDEO_ID = /^[A-Za-z0-9_-]{6,20}$/;

/** YouTube Data API lookups, kept server-side so the key is never shipped to browsers. */
@Controller('media/youtube')
@UseGuards(AtGuard)
export class MediaController {
  private key(): string {
    const key = process.env.YOUTUBE_API_KEY;
    if (!key) throw new ServiceUnavailableException('Video search is not configured on this server.');
    return key;
  }

  @Get('search')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async search(@Query('q') q: string) {
    const query = (q ?? '').trim();
    if (!query || query.length > 200) throw new BadRequestException('q must be 1-200 characters');
    const url = `${YT}/search?part=snippet&maxResults=5&type=video&safeSearch=strict&q=${encodeURIComponent(query)}&key=${this.key()}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data: any = await res.json();
    return (data.items ?? []).map((item: any) => ({
      id: item.id?.videoId,
      title: item.snippet?.title,
      thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url,
      channel: item.snippet?.channelTitle,
      description: item.snippet?.description,
    }));
  }

  @Get('videos/:id')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  async video(@Param('id') id: string) {
    if (!VIDEO_ID.test(id)) throw new BadRequestException('Invalid video id');
    const res = await fetch(`${YT}/videos?part=snippet,status&id=${id}&key=${this.key()}`);
    if (!res.ok) return null;
    const data: any = await res.json();
    const item = data.items?.[0];
    if (!item) return null;
    return {
      isEmbeddable: !!item.status?.embeddable,
      title: item.snippet?.title,
      thumbnail: item.snippet?.thumbnails?.maxres?.url || item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url,
    };
  }
}
