import { Platform } from '@prisma/client';

export interface PublishPayload {
  postId: string;
  platform: Platform;
  caption: string;
  mediaUrl?: string | null;
}

export interface PublishResult {
  externalPostId: string;
  publishedAt: Date;
}

export interface PublishingProvider {
  publish(payload: PublishPayload): Promise<PublishResult>;
}

/**
 * MockPublishingProvider simulates calling the Facebook/Instagram Graph API.
 * It introduces a realistic async delay and a ~15% random failure rate
 * to exercise BullMQ's exponential backoff retry logic.
 */
export class MockPublishingProvider implements PublishingProvider {
  private readonly failureRate: number;
  private readonly delayMs: number;

  constructor(failureRate = 0.15, delayMs = 250) {
    this.failureRate = failureRate;
    this.delayMs = delayMs;
  }

  async publish(payload: PublishPayload): Promise<PublishResult> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));

    if (Math.random() < this.failureRate) {
      throw new Error(
        `Mock ${payload.platform} Graph API transient error (503 Service Unavailable)`,
      );
    }

    const prefix = payload.platform === Platform.FACEBOOK ? 'fb' : 'ig';
    return {
      externalPostId: `${prefix}_mock_${payload.postId}_${Date.now()}`,
      publishedAt: new Date(),
    };
  }
}

export const defaultPublishingProvider: PublishingProvider =
  new MockPublishingProvider();
