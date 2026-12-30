import { initGitHubSection } from './github/section';
import type { ContributionsResponse } from './github/types';
import { resolveProfileToSkillsConfig } from './profile/catalog';
import type { UserProfileData } from './profile/types';
import { createScrollReveal, type RevealController } from './shared/reveal';
import { mountStackSection } from './skills/section';
import type { RecapInsightsData } from './skills/types';

interface InjectedLocalPayload {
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

let isLightMode = false;

function readInjectedLocalPayload(): InjectedLocalPayload | null {
  const el = document.getElementById('devrecap-local-data');
  const raw = el?.textContent?.trim();
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<InjectedLocalPayload>;
    if (
      parsed &&
      parsed.mode === 'local-cli' &&
      parsed.profile &&
      Array.isArray(parsed.profile.skills) &&
      parsed.activityByYear &&
      typeof parsed.activityByYear === 'object'
    ) {
      return {
        mode: 'local-cli',
        generatedAt: typeof parsed.generatedAt === 'string' ? parsed.generatedAt : '',
        repoCount: typeof parsed.repoCount === 'number' ? parsed.repoCount : 0,
        firstCommitDate:
          typeof parsed.firstCommitDate === 'string' ? parsed.firstCommitDate : null,
        displayName:
          typeof parsed.displayName === 'string' && parsed.displayName.trim()
            ? parsed.displayName.trim()
            : parsed.profile.user || 'Local',
        ...(typeof parsed.overallLevel === 'number'
          ? { overallLevel: parsed.overallLevel }
          : {}),
        ...(typeof parsed.yearFilter === 'number'
          ? { yearFilter: parsed.yearFilter }
          : {}),
        ...(parsed.insights &&
        typeof parsed.insights === 'object' &&
        Array.isArray(parsed.insights.monthlySeries) &&
        Array.isArray(parsed.insights.hourlyCommits)
          ? {
              insights: {
                monthlySeries: parsed.insights.monthlySeries,
                hourlyCommits: parsed.insights.hourlyCommits,
              },
            }
          : {}),
        profile: parsed.profile,
        activityByYear: parsed.activityByYear,
      };
    }
  } catch {
    return null;
  }

  return null;
}

function resolveInitialTheme(urlTheme: string | null): boolean {
  if (urlTheme === 'light') return true;
  if (urlTheme === 'dark') return false;
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false;
}

function applyTheme(forceLight: boolean): void {
  isLightMode = forceLight;
  document.body.classList.toggle('theme-light', isLightMode);

  const sunIcon = document.getElementById('sunIcon');
  const moonIcon = document.getElementById('moonIcon');
  const toggleBtn = document.getElementById('themeToggleBtn');

  sunIcon?.classList.toggle('is-hidden', isLightMode);
  moonIcon?.classList.toggle('is-hidden', !isLightMode);
  sunIcon?.toggleAttribute('hidden', isLightMode);
  moonIcon?.toggleAttribute('hidden', !isLightMode);
  toggleBtn?.setAttribute('aria-pressed', String(isLightMode));
}

function applyLocalModeChrome(payload: InjectedLocalPayload): void {
  const scopeYear =
    payload.yearFilter !== undefined ? String(payload.yearFilter) : '24m';

  document.title = `DevRecap · ${payload.displayName} (${scopeYear})`;

  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = scopeYear;
  }
  const footerYearEl = document.getElementById('footerYear');
  if (footerYearEl) {
    footerYearEl.textContent = scopeYear;
  }
}

function renderEmptyCliNotice(container: HTMLElement): void {
  container.innerHTML = `
    <div class="hero is-revealed">
      <h1>DevRecap</h1>
      <p class="hero-sub">Ejecuta <code>npx @dixonguerrero/devrecap</code> en tu terminal para analizar tus repositorios locales.</p>
    </div>
  `;
}

function init(): void {
  const params = new URLSearchParams(window.location.search);
  const localPayload = readInjectedLocalPayload();

  const fallbackYear = String(new Date().getFullYear());
  const yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = fallbackYear;
  const footerYearEl = document.getElementById('footerYear');
  if (footerYearEl) footerYearEl.textContent = fallbackYear;

  applyTheme(resolveInitialTheme(params.get('theme')));
  document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
    applyTheme(!isLightMode);
  });

  const copyCmdBtn = document.getElementById('copyCliCmdBtn');
  if (copyCmdBtn) {
    const defaultLabel = copyCmdBtn.textContent ?? '$ npx @dixonguerrero/devrecap';
    let copyResetTimer: number | null = null;
    copyCmdBtn.addEventListener('click', () => {
      void navigator.clipboard?.writeText('npx @dixonguerrero/devrecap').then(() => {
        copyCmdBtn.textContent = '✓ comando copiado';
        copyCmdBtn.classList.add('is-copied');
        if (copyResetTimer !== null) window.clearTimeout(copyResetTimer);
        copyResetTimer = window.setTimeout(() => {
          copyCmdBtn.textContent = defaultLabel;
          copyCmdBtn.classList.remove('is-copied');
        }, 1600);
      });
    });
  }

  const stackSection = document.getElementById('stackSection');
  const githubSection = document.getElementById('githubSection');

  if (!localPayload) {
    if (stackSection) renderEmptyCliNotice(stackSection);
    githubSection?.classList.add('is-hidden');
    return;
  }

  const reveal: RevealController = createScrollReveal({ immediate: false });
  const initialYear =
    localPayload.yearFilter !== undefined
      ? String(localPayload.yearFilter)
      : params.get('year') && /^\d{4}$/.test(params.get('year')!)
        ? params.get('year')!
        : 'last';

  if (stackSection) {
    const base = resolveProfileToSkillsConfig(localPayload.profile, {
      iconBaseUrl: './icons',
    });
    const count = base.skills.length;
    const repoCount = localPayload.repoCount;
    const repoLabel =
      repoCount === 1 ? '1 repositorio analizado' : `${repoCount} repositorios analizados`;

    mountStackSection(stackSection, reveal, {
      ...base,
      handle: localPayload.displayName,
      titlePrefix: 'Stack',
      titleAccent:
        localPayload.yearFilter !== undefined
          ? String(localPayload.yearFilter)
          : '24m',
      subtitle: repoLabel,
      sectionTitle: 'Uso por tecnología',
      sectionMeta: `${count} ${count === 1 ? 'tecnología' : 'tecnologías'}`,
      ...(localPayload.insights ? { insights: localPayload.insights } : {}),
    });
  }

  if (githubSection) {
    initGitHubSection(githubSection, {
      initialYear,
      localActivity: {
        displayName: localPayload.displayName,
        repoCount: localPayload.repoCount,
        ...(typeof localPayload.yearFilter === 'number'
          ? { yearFilter: localPayload.yearFilter }
          : {}),
        activityByYear: localPayload.activityByYear,
      },
      reveal,
    });
  }

  applyLocalModeChrome(localPayload);
}

init();
