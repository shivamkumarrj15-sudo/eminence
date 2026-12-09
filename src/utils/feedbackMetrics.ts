import type { ClientFeedback } from '../config/eminenceData';

export interface FeedbackMetrics {
  totalReviews: number;
  averageRating: string;
  numericAverage: number;
  recommendCount: number;
  recommendPercentage: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function computeFeedbackMetrics(feedbacks: ClientFeedback[]): FeedbackMetrics {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (feedbacks.length === 0) {
    return {
      totalReviews: 0,
      averageRating: '5.0',
      numericAverage: 5,
      recommendCount: 0,
      recommendPercentage: 100,
      distribution,
    };
  }

  let totalScore = 0;
  let recommendCount = 0;

  for (const fb of feedbacks) {
    const clamped = Math.min(5, Math.max(1, Math.round(fb.rating))) as 1 | 2 | 3 | 4 | 5;
    totalScore += clamped;
    distribution[clamped] += 1;
    if (fb.recommend) recommendCount += 1;
  }

  const numericAverage = totalScore / feedbacks.length;
  const averageRating = numericAverage.toFixed(1);
  const recommendPercentage = Math.round((recommendCount / feedbacks.length) * 100);

  return {
    totalReviews: feedbacks.length,
    averageRating,
    numericAverage,
    recommendCount,
    recommendPercentage,
    distribution,
  };
}
