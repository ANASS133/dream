export type BackgroundVideo = {
  id: number;
  duration: number;
  width: number;
  height: number;
  previewImage: string;
  videoUrl: string;
  pexelsUrl: string;
  photographerName: string;
  photographerUrl: string;
};

export type BackgroundsResponse = {
  data?: BackgroundVideo[];
  query?: string;
  page?: number;
  total?: number;
  error?: string;
};
