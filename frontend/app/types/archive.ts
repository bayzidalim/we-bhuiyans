export interface Story {
  id: string;
  title: string;
  content: string;
  excerpt?: string | null;
  language?: string | null;
  published: boolean;
  created_at: string;
  updated_at?: string | null;
  image_count?: number;
  cover_image?: StoryImage | null;
  images?: StoryImage[];
}

export interface StoryImage {
  id: string;
  public_id?: string;
  secure_url: string;
  width: number;
  height: number;
  caption?: string | null;
  created_at?: string;
}

export interface Album {
  id: string;
  title: string;
  description?: string | null;
  cover_url?: string | null;
  cover_width?: number | null;
  cover_height?: number | null;
  photo_count: number;
  created_at: string;
}

export interface Photo {
  id: string;
  public_id: string;
  secure_url: string;
  width: number;
  height: number;
  format: string;
  caption?: string | null;
  tags?: string[] | null;
  created_at: string;
  album_id?: string | null;
  album_title?: string | null;
}

export interface ActivityItem {
  id: string;
  type: 'tree_person' | 'platform_member' | 'post' | 'media';
  created_at: string;
  data: ActivityData;
}

export type ActivityData =
  | {
      type: 'tree_person';
      full_name: string;
      birth_year?: string | null;
    }
  | {
      type: 'platform_member';
      member_id: string;
      full_name: string;
    }
  | {
      type: 'post';
      member_id: string;
      member_name: string;
      post_type?: 'update' | 'memory' | 'announcement';
      content?: string | null;
      media_count: number;
    }
  | {
      type: 'media';
      secure_url: string;
      caption?: string | null;
    };
