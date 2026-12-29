export type SeniorityTier = 'Junior' | 'Mid' | 'Semi Senior' | 'Senior';

export interface MonthlyTechPoint {
  /** Mes en formato YYYY-MM */
  month: string;
  /** Commits únicos del autor en ese mes */
  commits: number;
  /** Tecnología dominante del mes (null si no hubo commits o tecnología detectada) */
  topTech: string | null;
}

export interface RecapInsightsData {
  /** Serie cronológica de 12 meses (Ene -> Dic o últimos 12m) */
  monthlySeries: MonthlyTechPoint[];
  /** Conteo de commits por hora local del autor (24 posiciones: 0..23) */
  hourlyCommits: number[];
}

export interface SkillItem {
  id: string;
  name: string;
  /** Porcentaje de dominio / cuota entre 0 y 100 */
  level: number;
  /** Color vibrante oficial de la tecnología en Dark Mode (#RRGGBB) */
  color: string;
  /** Color opcional adaptado para contraste en Light Mode (#RRGGBB) */
  lightColor?: string;
  /** URL o Data URI del icono SVG oficial (Dark Mode / por defecto) */
  iconUrl: string;
  /** Icono opcional para Light Mode cuando el SVG en Dark fue aclarado (ej. AWS) */
  lightIconUrl?: string;
  /** Invierte logos monocromáticos negros (ej. Next.js, Rust, Express) en Dark Mode */
  invertOnDark?: boolean;
  /** Monograma SVG de respaldo si falla la carga de un icono externo */
  fallbackIconUrl?: string;
  /** Etiqueta de detalle opcional que reemplaza el tier (ej. '37 commits · 3 repos') */
  detail?: string;
}

export interface SkillsConfig {
  handle: string;
  titlePrefix: string;
  titleAccent: string;
  subtitle: string;
  /** Título opcional de la lista de tecnologías */
  sectionTitle?: string;
  /** Meta opcional a la derecha del título de la lista */
  sectionMeta?: string;
  /** Datos de evolución mensual y horario de código extraídos de Git local */
  insights?: RecapInsightsData;
  /** Opcional: conservado por compatibilidad con payloads previos */
  manualOverall?: {
    tier?: SeniorityTier;
    level?: number;
  };
  skills: SkillItem[];
}
