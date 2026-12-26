import { initGitHubSection } from './github/section';
import type { ContributionsResponse } from './github/types';
import { resolveProfileToSkillsConfig } from './profile/catalog';
import type { UserProfileData } from './profile/types';
import { createScrollReveal, type RevealController } from './shared/reveal';
import { mountStackSection } from './skills/section';

interface InjectedLocalPayload {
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
  const repoLabel =
    payload.repoCount === 1 ? '1 repo' : `${payload.repoCount} repos`;
  const badgeText = `local · ${repoLabel}`;
  const scopeYear = String(payload.yearFilter ?? new Date().getFullYear());

  document.title = `DevRecap · ${payload.displayName} (${scopeYear})`;

  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = scopeYear;
  }
  const footerYearEl = document.getElementById('footerYear');
  if (footerYearEl) {
    footerYearEl.textContent = scopeYear;
  }

  const localBadge = document.getElementById('localModeBadge');
  if (localBadge) {
    localBadge.textContent = badgeText;
    localBadge.hidden = false;
    localBadge.classList.remove('is-hidden');
  }

  const footerHandle = document.getElementById('footerHandle') as HTMLAnchorElement | null;
  if (footerHandle) {
    footerHandle.textContent = badgeText;
  }
}

function renderEmptyCliNotice(container: HTMLElement): void {
  container.innerHTML = `
    <div class="hero is-revealed">
      <h1>Dev <span class="hero-accent">Recap.</span></h1>
      <p class="hero-sub">Ejecuta el CLI en tu terminal para generar tu recap anual 100% offline: <code>npx @dixonguerrero/devrecap</code></p>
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
    const scope = localPayload.yearFilter ?? 'últimos 24m';
    mountStackSection(stackSection, reveal, {
      ...base,
      titlePrefix: 'Recap',
      titleAccent: 'Stack.',
      sectionTitle: 'Uso por tecnología',
      sectionMeta: `${count} ${count === 1 ? 'tecnología' : 'tecnologías'} · ${scope}`,
      ...(typeof localPayload.overallLevel === 'number' ||
      localPayload.profile.overallTier
        ? {
            manualOverall: {
              ...(localPayload.profile.overallTier
                ? { tier: localPayload.profile.overallTier }
                : {}),
              ...(typeof localPayload.overallLevel === 'number'
                ? { level: localPayload.overallLevel }
                : {}),
            },
          }
        : {}),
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
