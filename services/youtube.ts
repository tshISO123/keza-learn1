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

export const searchYouTube = async (query: string): Promise<YouTubeVideo[]> => {
  if (!query) return [];
  try {
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=5&q=${encodeURIComponent(
        query
      )}&type=video&key=${process.env.API_KEY}`
    );
    
    if (!response.ok) return [];

    const data = await response.json();
    if (data.items) {
        return data.items.map((item: any) => ({
            id: item.id.videoId,
            title: item.snippet.title,
            thumbnail: item.snippet.thumbnails.high.url || item.snippet.thumbnails.default.url,
            channel: item.snippet.channelTitle,
            description: item.snippet.description
        }));
    }
    return [];
  } catch (error) {
    return [];
  }
};

export const getVideoDetails = async (videoId: string): Promise<VideoDetails | null> => {
    try {
        const response = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=snippet,status&id=${videoId}&key=${process.env.API_KEY}`
        );

        if (!response.ok) return null;

        const data = await response.json();
        if (data.items && data.items.length > 0) {
            const item = data.items[0];
            return {
                isEmbeddable: item.status.embeddable,
                title: item.snippet.title,
                thumbnail: item.snippet.thumbnails?.maxres?.url || item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url
            };
        }
        return null;
    } catch (error) {
        return null;
    }
};