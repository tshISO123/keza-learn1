import { api } from './api';

export interface YouTubeVideo {
    id: string;
    title: string;
    thumbnail: string;
    channel: string;
    description: string;
}

export interface VideoDetails {
    isEmbeddable: boolean;
    title: string;
    thumbnail: string;
}

// Lookups go through the backend (/api/media/youtube/*) so the YouTube key stays server-side.
export const searchYouTube = async (query: string): Promise<YouTubeVideo[]> => {
  if (!query) return [];
  try {
    const items = await api.media.searchYouTube(query);
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

export const getVideoDetails = async (videoId: string): Promise<VideoDetails | null> => {
  try {
    return (await api.media.getYouTubeVideo(videoId)) || null;
  } catch {
    return null;
  }
};
