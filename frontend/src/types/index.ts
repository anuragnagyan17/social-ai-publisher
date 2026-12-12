export type Platform = 'FACEBOOK' | 'INSTAGRAM';

export type PostStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'QUEUED'
  | 'SCHEDULED'
  | 'PROCESSING'
  | 'PUBLISHED'
  | 'FAILED';

export interface User {
  id: string;
  email: string;
  name?: string | null;
}

export interface GeneratedContent {
  caption: string;
  hashtags: string[];
  cta: string;
}

export interface GenerateContentPayload {
  businessName: string;
  industry: string;
  topic: string;
  targetAudience: string;
  tone: string;
  platform: Platform;
}

export interface GenerateContentResponse {
  draftId: string;
  status: PostStatus;
  content: GeneratedContent;
  flagged: boolean;
  flaggedReasons: string[];
}

export interface ContentDraft {
  id: string;
  businessProfileId: string;
  platform: Platform;
  prompt?: string | null;
  caption: string;
  mediaUrl?: string | null;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalHistoryItem {
  id: string;
  contentDraftId: string;
  reviewerId?: string | null;
  action: string;
  status: PostStatus;
  previousContent?: string | null;
  newContent?: string | null;
  comment?: string | null;
  createdAt: string;
}

export interface PublishJob {
  id: string;
  postId: string;
  bullJobId?: string | null;
  idempotencyKey?: string | null;
  status: PostStatus;
  attempts: number;
  lastError?: string | null;
  scheduledAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export interface Post {
  id: string;
  contentDraftId?: string | null;
  platform: Platform;
  caption: string;
  status: PostStatus;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  externalPostId?: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  totalPosts: number;
  scheduled: number;
  published: number;
  failedJobs: number;
  pipeline: Record<'QUEUED' | 'SCHEDULED' | 'PROCESSING' | 'PUBLISHED' | 'FAILED', number>;
  recentPosts: Post[];
}
