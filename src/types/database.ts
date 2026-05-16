export type UUID = string;

export interface UserRow {
  id: UUID;
  username: string;
  email: string;
  avatar_url: string | null;
  bio: string;
  created_at: string;
  username_last_changed: string;
  ban_until: string | null;
}

export interface PostRow {
  id: UUID;
  user_id: UUID;
  content: string;
  image_url: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
}

export interface CommentRow {
  id: UUID;
  post_id: UUID;
  user_id: UUID;
  parent_id: UUID | null;
  content: string;
  created_at: string;
}

export interface LikeRow {
  id: UUID;
  post_id: UUID;
  user_id: UUID;
  created_at: string;
}

export interface FollowRow {
  id: UUID;
  follower_id: UUID;
  following_id: UUID;
  created_at: string;
}

export interface NotificationRow {
  id: UUID;
  user_id: UUID;
  type: "like" | "comment" | "follow" | "reply" | "mention";
  sender_id: UUID | null;
  post_id: UUID | null;
  comment_id: UUID | null;
  read: boolean;
  created_at: string;
}

export interface PostWithAuthor extends PostRow {
  author: Pick<UserRow, "id" | "username" | "avatar_url" | "bio">;
  liked_by_me?: boolean;
  bookmarked_by_me?: boolean;
}

export interface CommentWithAuthor extends CommentRow {
  author: Pick<UserRow, "id" | "username" | "avatar_url">;
  replies?: CommentWithAuthor[];
}

export interface NotificationWithSender extends NotificationRow {
  sender: Pick<UserRow, "id" | "username" | "avatar_url"> | null;
  post?: Pick<PostRow, "id" | "content"> | null;
}
