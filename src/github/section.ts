import {
  REGULARITY_GRID_ROWS,
  REGULARITY_SLANT_SPAN,
  WEEKDAY_GRID_COLS,
  WEEKDAY_GRID_ROWS,
  WEEKDAY_SLANT_SPAN,
  animateNumber,
  escapeHtml,
  renderRampGrid,
} from '../shared/blockGrid';
import {
  PIXEL_CHEVRON_DOWN,
  renderRegularityTierIcon,
} from '../shared/pixelIcons';
import type { RevealController } from '../shared/reveal';
import {
  formatShortDate,
  hideTooltip,
  initCalendarEvents,
  renderCalendar,
  type CalendarDom,
} from './calendar';
import { REGULARITY_TIERS, computeGitHubStats } from './stats';
import type { GitHubState, GitHubStats, LocalActivityData } from './types';

export interface GitHubSectionOptions {
  initialYear: string;
  localActivity: LocalActivityData;
  reveal: RevealController;
}

function getInitials(name: string): string {
  const clean = String(name || '').trim();
  if (!clean) return 'DR';

  const parts = clean
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[\s_-]+/)
    .filter(Boolean);

  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function buildInitialsAvatarDataUri(name: string): string {
  const initials = getInitials(name).replace(/[^A-Z0-9]/g, '') || 'DR';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#141414"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" fill="#39d353" font-family="ui-monospace, monospace" font-size="30" font-weight="600">${initials}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildSectionMarkup(localActivity: LocalActivityData): string {
  const safeName = escapeHtml(localActivity.displayName);
  const avatarSrc = buildInitialsAvatarDataUri(localActivity.displayName);
  const repoLabel =
    localActivity.repoCount === 1 ? '1 repo' : `${localActivity.repoCount} repos`;
  const yearSuffix =
    localActivity.yearFilter !== undefined ? ` · ${localActivity.yearFilter}` : '';
  const sourceBadgeText = `Git local · ${repoLabel}${yearSuffix}`;
  const hideYearSelect = localActivity.yearFilter !== undefined;
  const hiddenYearAttrs = hideYearSelect ? ' hidden' : '';
  const hiddenYearClass = hideYearSelect ? ' is-hidden' : '';

  const tiersMarkup = REGULARITY_TIERS.map(
    (t) =>
      `<span class="tier-item tier-item-icon" data-grade="${t.grade}">${renderRegularityTierIcon(t.grade, 18)}<span>${escapeHtml(t.label)}</span></span>`
  ).join('');

  return `
    <header class="gh-head" data-reveal>
      <div class="gh-hero">
        <h2>Actividad <span class="gh-accent">Git local.</span></h2>
        <div class="gh-toolbar">
          <div class="gh-profile-inline">
            <a href="#githubSection" class="gh-avatar-link">
              <img src="${avatarSrc}" alt="Avatar local" class="gh-avatar" width="26" height="26" />
            </a>
            <a href="#githubSection" class="gh-profile-name">
              <span id="displayName">${safeName}</span>
            </a>
            <span id="dataSourceBadge" class="gh-source-badge px">${escapeHtml(sourceBadgeText)}</span>
          </div>

          <div class="gh-controls${hiddenYearClass}"${hiddenYearAttrs}>
            <div class="gh-select-wrapper${hiddenYearClass}"${hiddenYearAttrs}>
              <select id="yearSelect" aria-label="Seleccionar período" class="gh-year-select">
                <option value="last" selected>Último año</option>
              </select>
              <span class="gh-select-chevron" aria-hidden="true">${PIXEL_CHEVRON_DOWN}</span>
            </div>
          </div>
        </div>
      </div>
    </header>

    <div id="ghRegularityBlock" class="overall gh-regularity" data-reveal aria-label="Calificación por regularidad de contribuciones">
      <div class="overall-head">
        <div>
          <span class="overall-eyebrow">Regularidad de contribuciones</span>
          <div class="gh-reg-title-row">
            <span id="ghRegularityIcon" class="gh-tier-badge" aria-hidden="true">${renderRegularityTierIcon('D', 28)}</span>
            <strong id="ghRegularityLabel" class="overall-tier">Calculando…</strong>
          </div>
        </div>
        <span id="ghRegularityScore" class="overall-score gh-score">--%</span>
      </div>

      <div
        id="ghRegularityProgress"
        class="spectrum-scroll"
        role="progressbar"
        aria-label="Regularidad de contribuciones"
        aria-valuenow="0"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div id="ghRegularityGrid" class="spectrum-grid gh-grid" style="--grid-rows:${REGULARITY_GRID_ROWS};--ramp-color:var(--gh-bar)" aria-hidden="true">
          ${renderRampGrid({ pct: 0, rows: REGULARITY_GRID_ROWS, slantSpan: REGULARITY_SLANT_SPAN, baseDelayMs: 40 })}
        </div>
      </div>

      <div id="ghRegularityTiers" class="tiers tiers-5" aria-hidden="true">
        ${tiersMarkup}
      </div>
    </div>

    <div id="ghKpis" class="kpis" data-reveal aria-label="Estadísticas de Git local">
      <div class="kpi"><span>Contribuciones</span><b id="kpiTotal">—</b><small id="kpiTotalSub">&nbsp;</small></div>
      <div class="kpi"><span>Días activos</span><b id="kpiActiveDays">—</b><small id="kpiActiveDaysSub">&nbsp;</small></div>
      <div class="kpi"><span>Semanas activas</span><b id="kpiActiveWeeks">—</b><small id="kpiActiveWeeksSub">&nbsp;</small></div>
      <div class="kpi"><span>Racha actual</span><b id="kpiCurrentStreak">—</b><small id="kpiCurrentStreakSub">&nbsp;</small></div>
      <div class="kpi"><span>Racha máxima</span><b id="kpiMaxStreak">—</b><small id="kpiMaxStreakSub">&nbsp;</small></div>
      <div class="kpi"><span>Día pico</span><b id="kpiBusiest">—</b><small id="kpiBusiestSub">&nbsp;</small></div>
    </div>

    <div class="gh-calendar-sec" data-reveal>
      <div class="sec-head">
        <span>Actividad diaria</span>
        <em id="totalContributionsText"></em>
      </div>

      <div id="graphScrollWrapper" class="dg-scroll-wrapper custom-scrollbar">
        <div class="dg-graph-inner">
          <div class="dg-months-container">
            <div id="monthsRow" class="dg-months-row"></div>
          </div>

          <div class="dg-grid-row">
            <div class="dg-weekdays" aria-hidden="true">
              <span class="dg-weekday-hidden">Dom</span>
              <span>Lun</span>
              <span class="dg-weekday-hidden">Mar</span>
              <span>Mié</span>
              <span class="dg-weekday-hidden">Jue</span>
              <span>Vie</span>
              <span class="dg-weekday-hidden">Sáb</span>
            </div>

            <div id="contributionsGrid" class="contrib-grid" role="grid" aria-label="Calendario de actividad Git local"></div>
          </div>
        </div>
      </div>

      <div class="gh-legend-row">
        <span id="ghCalendarHint" class="gh-legend-hint">Usa las flechas del teclado o pasa el cursor sobre cada día</span>
        <div class="dg-legend">
          <span class="dg-legend-label">Menos</span>
          <span class="dg-legend-swatch level-0" title="0 contribuciones"></span>
          <span class="dg-legend-swatch level-1" title="Actividad baja"></span>
          <span class="dg-legend-swatch level-2" title="Actividad media"></span>
          <span class="dg-legend-swatch level-3" title="Actividad alta"></span>
          <span class="dg-legend-swatch level-4" title="Actividad muy alta"></span>
          <span class="dg-legend-label">Más</span>
        </div>
      </div>
    </div>

    <div id="ghWeekdaysBlock" class="sec gh-weekdays-sec" data-reveal>
      <h3 class="sec-head">
        <span>Día de la semana</span>
        <em id="ghWeekendShare">—</em>
      </h3>
      <div id="ghWeekdaysRows" class="rows weekday-rows"></div>
    </div>
  `;
}

export function initGitHubSection(
  container: HTMLElement,
  options: GitHubSectionOptions
): void {
  const { localActivity } = options;
  const state: GitHubState = {
    username: localActivity.displayName,
    year: options.initialYear,
    source: 'primary',
    contributions: [],
    total: 0,
  };

  container.innerHTML = buildSectionMarkup(localActivity);

  const $ = <T extends HTMLElement>(id: string): T =>
    container.querySelector(`#${id}`) as T;

  const yearSelect = $<HTMLSelectElement>('yearSelect');

  const regularityBlock = $<HTMLElement>('ghRegularityBlock');
  const regularityIcon = $<HTMLElement>('ghRegularityIcon');
  const regularityLabel = $<HTMLElement>('ghRegularityLabel');
  const regularityScore = $<HTMLElement>('ghRegularityScore');
  const regularityProgress = $<HTMLElement>('ghRegularityProgress');
  const regularityGrid = $<HTMLElement>('ghRegularityGrid');
  const regularityTiers = $<HTMLElement>('ghRegularityTiers');

  const kpiTotal = $<HTMLElement>('kpiTotal');
  const kpiTotalSub = $<HTMLElement>('kpiTotalSub');
  const kpiActiveDays = $<HTMLElement>('kpiActiveDays');
  const kpiActiveDaysSub = $<HTMLElement>('kpiActiveDaysSub');
  const kpiActiveWeeks = $<HTMLElement>('kpiActiveWeeks');
  const kpiActiveWeeksSub = $<HTMLElement>('kpiActiveWeeksSub');
  const kpiCurrentStreak = $<HTMLElement>('kpiCurrentStreak');
  const kpiCurrentStreakSub = $<HTMLElement>('kpiCurrentStreakSub');
  const kpiMaxStreak = $<HTMLElement>('kpiMaxStreak');
  const kpiMaxStreakSub = $<HTMLElement>('kpiMaxStreakSub');
  const kpiBusiest = $<HTMLElement>('kpiBusiest');
  const kpiBusiestSub = $<HTMLElement>('kpiBusiestSub');

  const weekdaysBlock = $<HTMLElement>('ghWeekdaysBlock');
  const weekendShareEl = $<HTMLElement>('ghWeekendShare');
  const weekdaysRows = $<HTMLElement>('ghWeekdaysRows');

  const calendarDom: CalendarDom = {
    monthsRow: $<HTMLElement>('monthsRow'),
    contributionsGrid: $<HTMLElement>('contributionsGrid'),
    graphScrollWrapper: $<HTMLElement>('graphScrollWrapper'),
    totalContributionsText: $<HTMLElement>('totalContributionsText'),
    tooltip: document.getElementById('floatingTooltip') as HTMLElement,
    tooltipText: document.getElementById('tooltipText') as HTMLElement,
    tooltipArrow: document.getElementById('tooltipArrow'),
  };

  let pendingScoreToAnimate: number | null = null;
  let scoreAnimatedForReveal = false;

  container.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    if (el === regularityBlock) {
      options.reveal.observe(el, () => {
        if (pendingScoreToAnimate !== null && !scoreAnimatedForReveal) {
          scoreAnimatedForReveal = true;
          animateNumber(regularityScore, pendingScoreToAnimate, '%', 780);
        }
      });
    } else {
      options.reveal.observe(el);
    }
  });

  function renderStats(stats: GitHubStats): void {
    const { regularity, streaks, busiestDay, weekdays, weekendSharePct } = stats;

    regularityIcon.innerHTML = renderRegularityTierIcon(regularity.grade, 28);
    regularityIcon.dataset.grade = regularity.grade;
    regularityLabel.textContent = regularity.label;
    regularityProgress.setAttribute(
      'aria-label',
      `Regularidad: ${regularity.label} (${regularity.score}%)`
    );
    regularityProgress.setAttribute('aria-valuenow', String(regularity.score));

    regularityGrid.innerHTML = renderRampGrid({
      pct: regularity.score,
      rows: REGULARITY_GRID_ROWS,
      slantSpan: REGULARITY_SLANT_SPAN,
      baseDelayMs: 60,
    });

    regularityTiers.querySelectorAll<HTMLElement>('.tier-item').forEach((item) => {
      item.classList.toggle('is-active', item.dataset.grade === regularity.grade);
    });

    pendingScoreToAnimate = regularity.score;
    if (regularityBlock.classList.contains('is-revealed')) {
      scoreAnimatedForReveal = true;
      animateNumber(regularityScore, regularity.score, '%', 780);
    } else {
      regularityScore.textContent = `${regularity.score}%`;
    }

    kpiTotal.textContent = stats.total.toLocaleString('es-ES');
    kpiTotalSub.textContent =
      regularity.activeDays > 0
        ? `${stats.avgPerActiveDay.toFixed(1)} por día activo`
        : 'sin actividad registrada';

    kpiActiveDays.textContent = String(regularity.activeDays);
    kpiActiveDaysSub.textContent = `de ${regularity.totalElapsedDays} días (${regularity.activeDaysPct}%)`;

    kpiActiveWeeks.textContent = `${regularity.activeWeeks}/${regularity.totalWeeks}`;
    kpiActiveWeeksSub.textContent = `${regularity.weeklyConsistencyPct}% de consistencia`;

    if (streaks.showCurrentStreak) {
      kpiCurrentStreak.textContent = `${streaks.currentStreak}d`;
      kpiCurrentStreakSub.textContent =
        streaks.currentStreak > 0 ? 'en curso hoy' : 'sin racha activa';
    } else {
      kpiCurrentStreak.textContent = '—';
      kpiCurrentStreakSub.textContent = `período cerrado (${state.year})`;
    }

    kpiMaxStreak.textContent = `${streaks.maxStreak}d`;
    kpiMaxStreakSub.textContent =
      streaks.maxStreak === 1 ? '1 día consecutivo' : `${streaks.maxStreak} días consecutivos`;

    if (busiestDay) {
      kpiBusiest.textContent = formatShortDate(busiestDay.date);
      kpiBusiestSub.textContent = `${busiestDay.count} ${busiestDay.count === 1 ? 'contribución' : 'contribuciones'}`;
    } else {
      kpiBusiest.textContent = '—';
      kpiBusiestSub.textContent = 'sin pico registrado';
    }

    weekendShareEl.textContent = `${weekendSharePct}% en fines de semana`;
    weekdaysRows.innerHTML = weekdays
      .map((day, idx) => {
        const pct = Math.round(day.share * 100);
        const gridHtml = renderRampGrid({
          pct,
          rows: WEEKDAY_GRID_ROWS,
          cols: WEEKDAY_GRID_COLS,
          slantSpan: WEEKDAY_SLANT_SPAN,
          baseDelayMs: 40 + idx * 35,
          colStepMs: 14,
        });
        const isLead = day.share >= 0.999 && day.count > 0;
        return `
          <div class="weekday-row${isLead ? ' is-lead' : ''}">
            <span class="weekday-name">${escapeHtml(day.name)}</span>
            <div
              class="weekday-bar-wrap"
              role="progressbar"
              aria-label="${escapeHtml(day.name)}: ${day.count} contribuciones"
              aria-valuenow="${pct}"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                class="spectrum-grid weekday-grid"
                style="--grid-rows:${WEEKDAY_GRID_ROWS};--ramp-color:var(--gh-bar)"
                aria-hidden="true"
              >
                ${gridHtml}
              </div>
            </div>
            <span class="v weekday-val">${day.count.toLocaleString('es-ES')}</span>
          </div>
        `;
      })
      .join('');

    if (weekdaysBlock.classList.contains('is-revealed')) {
      weekdaysBlock.classList.add('is-revealed');
    }
  }

  function populateLocalYearSelect(activity: LocalActivityData): void {
    const keys = Object.keys(activity.activityByYear);
    const years = keys
      .filter((k) => /^\d{4}$/.test(k))
      .sort((a, b) => b.localeCompare(a));

    const fragment = document.createDocumentFragment();
    if ('last' in activity.activityByYear || years.length === 0) {
      const lastOpt = document.createElement('option');
      lastOpt.value = 'last';
      lastOpt.textContent = 'Último año';
      fragment.appendChild(lastOpt);
    }

    for (const y of years) {
      const opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      fragment.appendChild(opt);
    }

    yearSelect.innerHTML = '';
    yearSelect.appendChild(fragment);

    if (activity.yearFilter !== undefined) {
      state.year = String(activity.yearFilter);
      yearSelect.value = state.year;
    } else if (state.year in activity.activityByYear) {
      yearSelect.value = state.year;
    } else if ('last' in activity.activityByYear) {
      state.year = 'last';
      yearSelect.value = 'last';
    } else if (years.length > 0) {
      state.year = years[0];
      yearSelect.value = years[0];
    }
  }

  function renderLocalActivity(activity: LocalActivityData): void {
    const selected =
      activity.activityByYear[state.year] ??
      activity.activityByYear.last ?? { contributions: [], total: 0 };

    state.source = 'primary';
    state.contributions = selected.contributions;
    state.total = selected.total;

    renderCalendar(calendarDom, state, selected.contributions, selected.total);
    renderStats(
      computeGitHubStats(selected.contributions, selected.total, {
        year: state.year,
        source: 'primary',
      })
    );
  }

  initCalendarEvents(calendarDom);

  yearSelect.addEventListener('change', (e) => {
    state.year = (e.target as HTMLSelectElement).value;
    renderLocalActivity(localActivity);
  });

  calendarDom.graphScrollWrapper.addEventListener('scroll', () => hideTooltip(calendarDom), {
    passive: true,
  });

  document.addEventListener(
    'touchstart',
    (e) => {
      const target = e.target as Element | null;
      if (!target?.classList?.contains('contrib-cell')) {
        hideTooltip(calendarDom);
      }
    },
    { passive: true }
  );

  populateLocalYearSelect(localActivity);
  renderLocalActivity(localActivity);
}
