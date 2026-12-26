import type { ContributionsResponse, LocalActivityData } from '../github/types';
import type { UserProfileData } from '../profile/types';

export type { LocalActivityData };

export interface LocalDevRecapPayload {
  mode: 'local-cli';
  generatedAt: string;
  repoCount: number;
  firstCommitDate: string | null;
  displayName: string;
  overallLevel?: number;
  yearFilter?: number;
  profile: UserProfileData;
  activityByYear: Record<string, ContributionsResponse>;
}
