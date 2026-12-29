import { resolveSkillItem } from '../profile/catalog';
import {
  SKILL_GRID_ROWS,
  SKILL_SLANT_SPAN,
  animateNumber,
  clampPercentage,
  computeRampMix,
  ensureVibrantOnBlack,
  escapeHtml,
  renderRampGrid,
} from '../shared/blockGrid';
import type { RevealController } from '../shared/reveal';
import {
  PULSE_BRICK_ROWS,
  computeRecapShowcase,
  type DayPeriodId,
  type DayPeriodSlot,
  type MonthlyPulseItem,
  type MonthlyPulseSummary,
  type PodiumEntry,
  type RecapShowcaseSummary,
  type ScheduleSummary,
} from './recapInsights';
import { resolveSeniorityTier } from './seniority';
import type { SkillItem, SkillsConfig } from './types';

function renderSkillIcon(skill: SkillItem, safeName: string, size = 20): string {
  const fallbackAttr = skill.fallbackIconUrl
    ? ` data-fallback="${escapeHtml(skill.fallbackIconUrl)}"`
    : '';
  const invertClass = skill.invertOnDark ? ' logo-invert-dark' : '';

  if (skill.lightIconUrl) {
    return `
      <img class="logo logo-dark" src="${escapeHtml(skill.iconUrl)}"${fallbackAttr} alt="${safeName}" width="${size}" height="${size}" loading="lazy" />
      <img class="logo logo-light" src="${escapeHtml(skill.lightIconUrl)}"${fallbackAttr} alt="${safeName}" width="${size}" height="${size}" loading="lazy" />
    `;
  }
  return `<img class="logo${invertClass}" src="${escapeHtml(skill.iconUrl)}"${fallbackAttr} alt="${safeName}" width="${size}" height="${size}" loading="lazy" />`;
}

function renderPeriodPixelIcon(periodId: DayPeriodId): string {
  switch (periodId) {
    case 'madrugada':
      return `<svg class="px-icon sched-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M11 2h2v4h-2zM11 14h2v4h-2zM5 8h4v2H5zM15 8h4v2h-4zM9 6h6v2H9zM9 10h6v2H9zM8 8h8v2H8zM18 16h2v2h-2zM16 18h6v2h-6zM18 20h2v2h-2zM4 17h2v3H4z"/></svg>`;
    case 'manana':
      return `<svg class="px-icon sched-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M11 4h2v3h-2zM5 7h2v2H5zM17 7h2v2h-2zM9 9h6v2H9zM7 11h10v4H7zM2 17h20v2H2zM6 20h12v2H6z"/></svg>`;
    case 'tarde':
      return `<svg class="px-icon sched-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M11 2h2v3h-2zM11 19h2v3h-2zM2 11h3v2H2zM19 11h3v2h-3zM4 4h2v2H4zM18 4h2v2h-2zM4 18h2v2H4zM18 18h2v2h-2zM9 7h6v2H9zM7 9h10v6H7zM9 15h6v2H9z"/></svg>`;
    case 'noche':
      return `<svg class="px-icon sched-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M10 3h5v2h-5zM7 5h4v2H7zM5 7h4v3H5zM4 10h4v5H4zM5 15h4v2H5zM7 17h5v2H7zM9 19h8v2H9zM16 17h4v2h-4zM18 14h2v3h-2z"/></svg>`;
  }
}

function renderSkillRow(skill: SkillItem): string {
  const pct = clampPercentage(skill.level);
  const metaLabel = skill.detail ?? resolveSeniorityTier(pct);
  const darkColor = ensureVibrantOnBlack(skill.color);
  const lightColor = skill.lightColor ?? skill.color;
  const safeName = escapeHtml(skill.name);

  return `
    <div class="row" data-reveal style="--ramp-color-dark:${darkColor};--ramp-color-light:${lightColor}">
      <span class="name">
        ${renderSkillIcon(skill, safeName)}
        <span class="tech-title">${safeName}</span>
        <small class="tech-tier">${escapeHtml(metaLabel)}</small>
      </span>
      <span class="v">${pct}%</span>
      <div
        class="spectrum-scroll row-grid-wrap"
        role="progressbar"
        aria-label="${safeName}: ${pct}% (${escapeHtml(metaLabel)})"
        aria-valuenow="${pct}"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div class="spectrum-grid skill-grid" style="--grid-rows:${SKILL_GRID_ROWS}" aria-hidden="true">
          ${renderRampGrid({
            pct,
            rows: SKILL_GRID_ROWS,
            slantSpan: SKILL_SLANT_SPAN,
            baseDelayMs: 40,
            colStepMs: 14,
          })}
        </div>
      </div>
    </div>
  `;
}

function renderPodiumCard(entry: PodiumEntry): string {
  const { rank, skill, pct, detail } = entry;
  const safeName = escapeHtml(skill.name);
  const darkColor = ensureVibrantOnBlack(skill.color);
  const lightColor = skill.lightColor ?? skill.color;
  const isLead = rank === 1;
  const leadClass = isLead ? ' pod-card-lead' : '';
  const scoreIdAttr = isLead ? ' id="podiumLeadPct"' : '';
  const iconSize = isLead ? 26 : 22;

  return `
    <article
      class="pod-card${leadClass}"
      style="--pod-dark:${darkColor};--pod-light:${lightColor}"
      aria-label="Puesto ${rank}: ${safeName} (${pct}%)"
    >
      <div class="pod-accent" aria-hidden="true"></div>
      <div class="pod-top">
        <span class="pod-rank px">#${rank}</span>
        <span${scoreIdAttr} class="pod-pct px">${pct}%</span>
      </div>
      <div class="pod-mid">
        ${renderSkillIcon(skill, safeName, iconSize)}
        <div class="pod-meta">
          <strong class="pod-name">${safeName}</strong>
          <small class="pod-detail">${escapeHtml(detail)}</small>
        </div>
      </div>
      <div class="pod-meter" aria-hidden="true">
        <span class="pod-meter-fill" style="width:${pct}%"></span>
      </div>
    </article>
  `;
}

function renderPulseColumn(item: MonthlyPulseItem, colIdx: number): string {
  const isActive = item.commits > 0;
  const darkColor = item.tech ? ensureVibrantOnBlack(item.tech.color) : '#39d353';
  const lightColor = item.tech ? (item.tech.lightColor ?? item.tech.color) : '#1a7f37';
  const classes = [
    'pulse-col',
    isActive ? 'is-active' : '',
    item.isPeak ? 'is-peak' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const bricks: string[] = [];
  for (let level = PULSE_BRICK_ROWS - 1; level >= 0; level--) {
    if (level < item.filledBricks) {
      const t =
        item.filledBricks <= 1
          ? 0.92
          : 0.45 + (level / (item.filledBricks - 1)) * 0.55;
      const { mixPct, edgeBoostPct } = computeRampMix(t);
      const delayMs = 40 + colIdx * 24 + level * 16;
      bricks.push(
        `<span class="pulse-brick is-filled" style="--mix:${mixPct}%;--boost:${edgeBoostPct}%;--delay:${delayMs}ms"></span>`
      );
    } else {
      bricks.push('<span class="pulse-brick"></span>');
    }
  }

  const techBadge =
    isActive && item.tech
      ? renderSkillIcon(item.tech, escapeHtml(item.tech.name), 15)
      : '<span class="pulse-empty-dot" aria-hidden="true"></span>';

  return `
    <div
      class="${classes}"
      tabindex="0"
      role="listitem"
      aria-label="${escapeHtml(item.tooltip)}"
      data-tip="${escapeHtml(item.tooltip)}"
      style="--m-dark:${darkColor};--m-light:${lightColor}"
    >
      <span class="pulse-count px">${isActive ? item.commits : ''}</span>
      <div class="pulse-stack" aria-hidden="true">
        ${bricks.join('')}
      </div>
      <span class="pulse-tech" aria-hidden="true">${techBadge}</span>
      <span class="pulse-month px">${escapeHtml(item.shortLabel)}</span>
    </div>
  `;
}

function renderMonthlyPulseSection(pulse: MonthlyPulseSummary, hasPodium: boolean): string {
  if (pulse.items.length === 0) return '';

  const headline = pulse.peakMonthLabel
    ? `${pulse.peakMonthLabel} fue el mes pico`
    : 'Sin actividad mensual';
  const rightMeta = pulse.hasActivity
    ? `${pulse.activeMonths} de ${pulse.totalMonths} meses activos`
    : '0 meses activos';

  return `
    <div class="pulse-sec${hasPodium ? ' has-divider' : ''}">
      <div class="sec-head">
        <span>${escapeHtml(headline)}</span>
        <em>${escapeHtml(rightMeta)}</em>
      </div>

      <div class="pulse-scroll custom-scrollbar">
        <div class="pulse-grid" role="list" aria-label="Commits y tecnología dominante por mes">
          ${pulse.items.map(renderPulseColumn).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderPeriodCard(slot: DayPeriodSlot): string {
  const leadClass = slot.isLead ? ' is-lead' : '';
  const activeClass = slot.commits > 0 ? ' is-active' : '';
  const commitsLabel =
    slot.commits === 1 ? '1 commit' : `${slot.commits.toLocaleString('es-ES')} commits`;

  const miniBars = slot.hours
    .map((h) => {
      const barClasses = [
        'sched-hour-col',
        h.commits > 0 ? 'has-commits' : '',
        h.isPeakHour ? 'is-peak-hour' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `
        <span
          class="${barClasses}"
          data-tip="${escapeHtml(h.tooltip)}"
          aria-label="${escapeHtml(h.tooltip)}"
        >
          <i class="sched-hour-fill" style="height:${h.heightPct}%"></i>
        </span>
      `;
    })
    .join('');

  return `
    <article
      class="sched-card${activeClass}${leadClass}"
      data-period="${slot.id}"
      aria-label="${escapeHtml(`${slot.name} (${slot.rangeLabel}): ${slot.pct}%, ${commitsLabel}`)}"
    >
      <div class="sched-card-top">
        <span class="sched-label">
          ${renderPeriodPixelIcon(slot.id)}
          <strong>${escapeHtml(slot.name)}</strong>
        </span>
        <small class="sched-range px">${escapeHtml(slot.rangeLabel)}</small>
      </div>

      <div class="sched-card-mid">
        <b class="sched-pct px">${slot.pct}%</b>
        <small class="sched-commits">${escapeHtml(commitsLabel)}</small>
      </div>

      <div class="sched-hours" aria-hidden="true">
        ${miniBars}
      </div>
    </article>
  `;
}

function renderScheduleSection(
  schedule: ScheduleSummary,
  hasAboveBlock: boolean
): string {
  const peakWord =
    schedule.peakHourCommits === 1
      ? '1 commit'
      : `${schedule.peakHourCommits} commits`;
  const peakMeta = schedule.peakHourLabel
    ? `Pico ${schedule.peakHourLabel} (${peakWord})`
    : 'Sin hora registrada';

  return `
    <div class="sched-sec${hasAboveBlock ? ' has-divider' : ''}">
      <div class="sec-head">
        <span>${escapeHtml(schedule.profileLabel)}</span>
        <em>${escapeHtml(peakMeta)}</em>
      </div>

      <div class="sched-grid">
        ${schedule.slots.map(renderPeriodCard).join('')}
      </div>
    </div>
  `;
}

function buildShowcaseMarkup(summary: RecapShowcaseSummary): string {
  const hasPodium = summary.podium.length > 0;
  const podiumSection = hasPodium
    ? `
      <div class="pod-sec">
        <div class="pod-grid" data-count="${summary.podium.length}">
          ${summary.podium.map(renderPodiumCard).join('')}
        </div>
      </div>
    `
    : '';

  const pulseSection = renderMonthlyPulseSection(summary.pulse, hasPodium);
  const scheduleSection = renderScheduleSection(
    summary.schedule,
    hasPodium || Boolean(pulseSection)
  );

  return `
    <div class="overall recap-showcase" id="stackOverallBlock" data-reveal aria-label="Resumen del período">
      ${podiumSection}
      ${pulseSection}
      ${scheduleSection}
    </div>
  `;
}

function buildStackMarkup(
  config: SkillsConfig,
  summary: RecapShowcaseSummary
): string {
  const sortedSkills = [...config.skills].sort((a, b) => b.level - a.level);

  return `
    <div class="hero" data-reveal>
      <h1>${escapeHtml(config.titlePrefix)} <span class="hero-accent">${escapeHtml(config.titleAccent)}</span></h1>
      <p class="hero-sub">${escapeHtml(config.handle)} &middot; ${escapeHtml(config.subtitle)}</p>
    </div>

    ${buildShowcaseMarkup(summary)}

    <div class="sec" aria-label="Uso por tecnología">
      <h2 class="sec-head" data-reveal>
        <span>${escapeHtml(config.sectionTitle ?? 'Tecnologías')}</span>
        <em>${escapeHtml(config.sectionMeta ?? `${sortedSkills.length} tecnologías`)}</em>
      </h2>
      <div class="rows">
        ${sortedSkills.map(renderSkillRow).join('')}
      </div>
    </div>
  `;
}

function bindShowcaseTooltips(block: HTMLElement): void {
  const tooltip = document.getElementById('floatingTooltip');
  const tooltipText = document.getElementById('tooltipText');
  const tooltipArrow = document.getElementById('tooltipArrow');
  if (!tooltip || !tooltipText) return;

  const show = (anchor: HTMLElement) => {
    const text = anchor.dataset.tip;
    if (!text) return;

    tooltipText.textContent = text;
    tooltip.hidden = false;
    tooltip.classList.remove('is-hidden', 'is-below');

    const rect = anchor.getBoundingClientRect();
    const tipRect = tooltip.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const margin = 8;

    let left = centerX - tipRect.width / 2;
    let top = rect.top - tipRect.height - 8;

    if (left < margin) left = margin;
    if (left + tipRect.width > window.innerWidth - margin) {
      left = window.innerWidth - tipRect.width - margin;
    }
    if (top < margin) {
      top = rect.bottom + 8;
      tooltip.classList.add('is-below');
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;

    if (tooltipArrow) {
      const arrowX = Math.min(tipRect.width - 10, Math.max(10, centerX - left));
      tooltipArrow.style.left = `${arrowX}px`;
    }
  };

  const hide = () => {
    tooltip.classList.add('is-hidden');
    tooltip.classList.remove('is-below');
    tooltip.hidden = true;
  };

  block.addEventListener('mouseover', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-tip]');
    if (!el || !block.contains(el)) return;
    show(el);
  });

  block.addEventListener('mouseout', (e) => {
    const fromEl = (e.target as Element | null)?.closest('[data-tip]');
    if (!fromEl) return;
    const toEl = (e.relatedTarget as Element | null)?.closest?.('[data-tip]') ?? null;
    if (!toEl || !block.contains(toEl)) {
      hide();
    }
  });

  block.addEventListener('focusin', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-tip]');
    if (!el || !block.contains(el)) return;
    show(el);
  });

  block.addEventListener('focusout', (e) => {
    const toEl = (e.relatedTarget as Element | null)?.closest?.('[data-tip]') ?? null;
    if (!toEl || !block.contains(toEl)) {
      hide();
    }
  });
}

export function mountStackSection(
  container: HTMLElement,
  reveal: RevealController,
  config: SkillsConfig
): void {
  const byName = new Map<string, SkillItem>();
  for (const s of config.skills) {
    byName.set(s.name.toLowerCase(), s);
  }

  const summary = computeRecapShowcase(config.skills, config.insights, (techName) => {
    const existing = byName.get(techName.toLowerCase());
    if (existing) return existing;
    return resolveSkillItem({ name: techName, level: 50 }, { iconBaseUrl: './icons' });
  });

  container.innerHTML = buildStackMarkup(config, summary);

  container.querySelectorAll<HTMLImageElement>('img.logo[data-fallback]').forEach((img) => {
    img.addEventListener('error', () => {
      const fb = img.dataset.fallback;
      if (!fb || img.src === fb) return;
      img.classList.remove('logo-invert-dark');
      img.src = fb;
    });
  });

  const overallBlock = container.querySelector<HTMLElement>('#stackOverallBlock');
  const leadPctEl = container.querySelector<HTMLElement>('#podiumLeadPct');

  if (overallBlock) {
    bindShowcaseTooltips(overallBlock);
  }

  const leadPct = summary.podium[0]?.pct ?? 0;
  container.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    if (el === overallBlock) {
      reveal.observe(el, () => {
        if (leadPctEl) animateNumber(leadPctEl, leadPct, '%', 720);
      });
    } else {
      reveal.observe(el);
    }
  });
}
