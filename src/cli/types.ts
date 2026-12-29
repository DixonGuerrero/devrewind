import type { ContributionsResponse, LocalActivityData } from '../github/types';
import type { UserProfileData } from '../profile/types';
import type { MonthlyTechPoint, RecapInsightsData } from '../skills/types';

export type { LocalActivityData, MonthlyTechPoint, RecapInsightsData };

export interface LocalDevRecapPayload {
  mode: 'local-cli';
  generatedAt: string;
  repoCount: number;
  firstCommitDate: string | null;
  displayName: string;
  overallLevel?: number;
  yearFilter?: number;
  insights?: RecapInsightsData;
  profile: UserProfileData;
  activityByYear: Record<string, ContributionsResponse>;
}
