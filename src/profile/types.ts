import type { SeniorityTier } from '../skills/types';

export interface RawProfileSkill {
  name: string;
  level: number;
  /** Detalle mostrado en el recap (ej. '37 commits · 3 repos') */
  detail?: string;
}

export interface UserProfileData {
  /** Nombre para mostrar del autor */
  user: string;
  /** Subtítulo / resumen corto del recap */
  subtitle: string;
  /** Nivel general calculado ('Junior' | 'Mid' | 'Semi Senior' | 'Senior') */
  overallTier?: SeniorityTier;
  /** Lista de tecnologías con su porcentaje de uso 0-100 */
  skills: RawProfileSkill[];
}
