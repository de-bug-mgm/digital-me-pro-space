export interface CareerMilestone {
  date: string;
  text: string;
}

export interface ResumeExperienceInput {
  company: string;
  location?: string;
  role: string;
  period: string;
  startDate?: string;
  endDate?: string;
  project?: string;
  highlights: string[];
  journeyHighlights?: string[];
  milestones?: CareerMilestone[];
  skillsLearned?: string[];
}

export interface CareerBeat {
  id: string;
  beatIndex: number;
  segmentIndex: number;
  kind: 'station' | 'milestone' | 'achievement' | 'present';
  company: string;
  role: string;
  period: string;
  badgeLabel: string;
  text: string;
  dateLabel?: string;
  localStartFraction: number;
  localEndFraction: number;
  segmentBeatNumber: number;
  segmentBeatTotal: number;
}

export interface CareerStation {
  index: number;
  isPresent: boolean;
  company: string;
  role: string;
  location?: string;
  project?: string;
  period: string;
  startMonthIndex: number;
  endMonthIndex: number;
  startDateLabel: string;
}

export interface CareerSegment {
  index: number;
  company: string;
  role: string;
  location?: string;
  project?: string;
  period: string;
  startMonthIndex: number;
  endMonthIndex: number;
  beats: CareerBeat[];
  skillsLearned: string[];
  walkDurationMs: number;
  targetWidthPx: number;
}

export interface CareerJourneyModel {
  stations: CareerStation[];
  segments: CareerSegment[];
  orderedBeats: CareerBeat[];
  allUniqueSkills: string[];
  firstYear: number;
  lastYear: number;
  totalYearsSpan: number;
  currentRoleSummary: {
    company: string;
    role: string;
    totalRoles: number;
    totalSkills: number;
    spanLabel: string;
  };
}

export interface RoadPoint {
  x: number;
  y: number;
  stationIndex: number;
}

export interface CareerLayoutGeometry {
  viewportWidth: number;
  routeHeight: number;
  worldWidth: number;
  horizontalPadding: number;
  centerY: number;
  amplitude: number;
  points: RoadPoint[];
  pathD: string;
}

export interface MiniRoadGeometry {
  viewportWidth: number;
  routeHeight: number;
  startX: number;
  endX: number;
  centerY: number;
  controlY: number;
  pathD: string;
}

export interface YearTickPlacement {
  year: number;
  monthIndex: number;
  progress: number;
  x: number;
  visibleLabel: boolean;
  isBoundary: boolean;
}

export interface ProgressDateInfo {
  segmentIndex: number;
  localFraction: number;
  monthIndex: number;
  dateLabel: string;
  activeYear: number;
  isPresent: boolean;
}

export interface UnlockedSkillsInfo {
  unlockedSkills: string[];
  latestSegmentSkills: string[];
}

export interface WalkSnapshot {
  progress: number;
  segmentIndex: number;
  localFraction: number;
  monthIndex: number;
  dateLabel: string;
  activeYear: number;
  isPresent: boolean;
  activeBeat: CareerBeat;
  unlockedSkills: string[];
  latestSegmentSkills: string[];
}

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

const MONTH_LOOKUP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const SEGMENT_BEAT_WINDOW_START = 0.06;
const SEGMENT_BEAT_WINDOW_END = 0.94;
const SKILL_UNLOCK_THRESHOLDS = [0.25, 0.55, 0.85] as const;

const BASE_SEGMENT_WIDTH_PX = 440;
const PER_BEAT_WIDTH_PX = 165;
const MIN_SEGMENT_WIDTH_PX = 780;
const MAX_SEGMENT_WIDTH_PX = 1100;
const MS_PER_BEAT = 4200;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getCurrentMonthIndex(now: Date = new Date()): number {
  return now.getFullYear() * 12 + now.getMonth();
}

export function toMonthIndex(year: number, month1Based: number): number {
  return year * 12 + (clamp(month1Based, 1, 12) - 1);
}

export function formatMonthIndex(monthIndex: number): string {
  const safeIndex = Math.round(monthIndex);
  const year = Math.floor(safeIndex / 12);
  const month = ((safeIndex % 12) + 12) % 12;
  return `${SHORT_MONTHS[month]} ${year}`;
}

export function parseYearMonth(value: string | undefined, now: Date = new Date()): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^(present|current|now)$/i.test(trimmed)) {
    return getCurrentMonthIndex(now);
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    if (Number.isFinite(year) && month >= 1 && month <= 12) {
      return toMonthIndex(year, month);
    }
  }

  const yearOnlyMatch = trimmed.match(/^(\d{4})$/);
  if (yearOnlyMatch) {
    return toMonthIndex(Number(yearOnlyMatch[1]), 1);
  }

  const monthNameMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (monthNameMatch) {
    const month = MONTH_LOOKUP[monthNameMatch[1].toLowerCase()];
    const year = Number(monthNameMatch[2]);
    if (month && Number.isFinite(year)) {
      return toMonthIndex(year, month);
    }
  }

  return null;
}

export function parsePeriodFallback(
  period: string,
  now: Date = new Date()
): { startMonthIndex: number; endMonthIndex: number } {
  const fallbackNow = getCurrentMonthIndex(now);
  const parts = period.split(/\s*(?:–|—|-|\bto\b)\s*/i).map((p) => p.trim()).filter(Boolean);

  if (parts.length >= 2) {
    const startParsed = parseYearMonth(parts[0], now);
    const endRaw = parts[1];
    let endParsed = parseYearMonth(endRaw, now);
    if (endParsed === null && /^\d{4}$/.test(endRaw)) {
      endParsed = toMonthIndex(Number(endRaw), 12);
    }
    const start = startParsed ?? fallbackNow;
    const end = endParsed ?? start;
    return {
      startMonthIndex: start,
      endMonthIndex: Math.max(start, end),
    };
  }

  const single = parseYearMonth(parts[0], now) ?? fallbackNow;
  return { startMonthIndex: single, endMonthIndex: single };
}

function resolveDateRange(
  job: ResumeExperienceInput,
  now: Date
): { startMonthIndex: number; endMonthIndex: number } {
  const fallback = parsePeriodFallback(job.period, now);
  const startMonthIndex = parseYearMonth(job.startDate, now) ?? fallback.startMonthIndex;
  const endMonthIndex = Math.max(
    startMonthIndex,
    parseYearMonth(job.endDate, now) ?? fallback.endMonthIndex
  );
  return { startMonthIndex, endMonthIndex };
}

export function buildCareerJourneyModel(
  experience: ResumeExperienceInput[],
  now: Date = new Date()
): CareerJourneyModel {
  const chronological = [...experience].reverse();
  const presentMonthIndex = getCurrentMonthIndex(now);
  const currentYear = now.getFullYear();

  const segments: CareerSegment[] = [];
  const stations: CareerStation[] = [];
  const orderedBeats: CareerBeat[] = [];
  const uniqueSkillsSet = new Set<string>();

  let globalBeatIndex = 0;

  chronological.forEach((job, segmentIndex) => {
    const { startMonthIndex, endMonthIndex } = resolveDateRange(job, now);
    const milestones = job.milestones ?? [];
    const highlights =
      job.journeyHighlights && job.journeyHighlights.length > 0
        ? job.journeyHighlights
        : job.highlights;
    const skillsLearned = job.skillsLearned ?? [];
    skillsLearned.forEach((skill) => uniqueSkillsSet.add(skill));

    stations.push({
      index: segmentIndex,
      isPresent: false,
      company: job.company,
      role: job.role,
      location: job.location,
      project: job.project,
      period: job.period,
      startMonthIndex,
      endMonthIndex,
      startDateLabel: formatMonthIndex(startMonthIndex),
    });

    // Station intro beat at local fraction [0, 0.06)
    const stationIntroBeat: CareerBeat = {
      id: `station-${segmentIndex}`,
      beatIndex: globalBeatIndex++,
      segmentIndex,
      kind: 'station',
      company: job.company,
      role: job.role,
      period: job.period,
      badgeLabel: job.period,
      text: job.location ? `${job.role} · ${job.location}` : job.role,
      localStartFraction: 0,
      localEndFraction: SEGMENT_BEAT_WINDOW_START,
      segmentBeatNumber: 0,
      segmentBeatTotal: milestones.length + highlights.length,
    };
    orderedBeats.push(stationIntroBeat);

    const rawSegmentItems: Array<{
      kind: 'milestone' | 'achievement';
      text: string;
      badgeLabel: string;
      dateLabel?: string;
    }> = [];

    milestones.forEach((ms) => {
      const parsedMs = parseYearMonth(ms.date, now);
      const formattedDate = parsedMs !== null ? formatMonthIndex(parsedMs) : ms.date;
      rawSegmentItems.push({
        kind: 'milestone',
        text: ms.text,
        badgeLabel: formattedDate ? `Milestone · ${formattedDate}` : 'Milestone',
        dateLabel: formattedDate || undefined,
      });
    });

    highlights.forEach((highlight, hIdx) => {
      rawSegmentItems.push({
        kind: 'achievement',
        text: highlight,
        badgeLabel: `Highlight ${hIdx + 1} of ${highlights.length}`,
      });
    });

    const totalBeats = Math.max(1, rawSegmentItems.length);
    const windowSpan = SEGMENT_BEAT_WINDOW_END - SEGMENT_BEAT_WINDOW_START;

    const segmentBeats: CareerBeat[] = rawSegmentItems.map((item, idx) => {
      const localStartFraction = SEGMENT_BEAT_WINDOW_START + (idx / totalBeats) * windowSpan;
      const localEndFraction = SEGMENT_BEAT_WINDOW_START + ((idx + 1) / totalBeats) * windowSpan;

      const beat: CareerBeat = {
        id: `seg-${segmentIndex}-beat-${idx}`,
        beatIndex: globalBeatIndex++,
        segmentIndex,
        kind: item.kind,
        company: job.company,
        role: job.role,
        period: job.period,
        badgeLabel: item.badgeLabel,
        text: item.text,
        dateLabel: item.dateLabel,
        localStartFraction,
        localEndFraction,
        segmentBeatNumber: idx + 1,
        segmentBeatTotal: rawSegmentItems.length,
      };
      orderedBeats.push(beat);
      return beat;
    });

    const targetWidthPx = clamp(
      BASE_SEGMENT_WIDTH_PX + segmentBeats.length * PER_BEAT_WIDTH_PX,
      MIN_SEGMENT_WIDTH_PX,
      MAX_SEGMENT_WIDTH_PX
    );

    segments.push({
      index: segmentIndex,
      company: job.company,
      role: job.role,
      location: job.location,
      project: job.project,
      period: job.period,
      startMonthIndex,
      endMonthIndex,
      beats: segmentBeats,
      skillsLearned,
      walkDurationMs: Math.max(1, segmentBeats.length) * MS_PER_BEAT,
      targetWidthPx,
    });
  });

  const firstMonthIndex = stations[0]?.startMonthIndex ?? presentMonthIndex;
  const lastRole = chronological[chronological.length - 1];
  const firstYear = Math.floor(firstMonthIndex / 12);
  const lastYear = Math.max(firstYear, currentYear);
  const totalYearsSpan = Math.max(1, Math.round((presentMonthIndex - firstMonthIndex) / 12));
  const allUniqueSkills = Array.from(uniqueSkillsSet);

  // Terminal "Present" station
  const presentStationIndex = stations.length;
  stations.push({
    index: presentStationIndex,
    isPresent: true,
    company: 'Present',
    role: lastRole ? `${lastRole.role} at ${lastRole.company}` : 'Current Chapter',
    location: lastRole?.location,
    project: lastRole
      ? `${totalYearsSpan}+ years across ${segments.length} roles, culminating in ${lastRole.role} at ${lastRole.company}.`
      : undefined,
    period: formatMonthIndex(presentMonthIndex),
    startMonthIndex: presentMonthIndex,
    endMonthIndex: presentMonthIndex,
    startDateLabel: 'Present',
  });

  const presentBeat: CareerBeat = {
    id: 'station-present',
    beatIndex: globalBeatIndex++,
    segmentIndex: presentStationIndex,
    kind: 'present',
    company: 'Present',
    role: lastRole ? `${lastRole.role} at ${lastRole.company}` : 'Present',
    period: `${firstYear} – Present`,
    badgeLabel: 'Present',
    text: lastRole
      ? `${totalYearsSpan}+ years across ${segments.length} roles, currently ${lastRole.role} at ${lastRole.company}.`
      : `Journey complete across ${segments.length} roles.`,
    localStartFraction: 1,
    localEndFraction: 1,
    segmentBeatNumber: 1,
    segmentBeatTotal: 1,
  };
  orderedBeats.push(presentBeat);

  return {
    stations,
    segments,
    orderedBeats,
    allUniqueSkills,
    firstYear,
    lastYear,
    totalYearsSpan,
    currentRoleSummary: {
      company: lastRole?.company ?? 'Present',
      role: lastRole?.role ?? 'Current Role',
      totalRoles: segments.length,
      totalSkills: allUniqueSkills.length,
      spanLabel: `${firstYear} – Present`,
    },
  };
}

export function computeRoadGeometry(
  model: CareerJourneyModel,
  measuredWidth: number,
  measuredHeight: number
): CareerLayoutGeometry {
  const safeWidth = Math.max(320, measuredWidth || 1000);
  const routeHeight = clamp(measuredHeight || 640, 620, 760);
  const horizontalPadding = clamp(safeWidth * 0.16, 150, 240);
  const widthScale = clamp(safeWidth / 1280, 0.82, 1);

  // Lowered baseline and gentler vertical wave for clear 3-band separation
  const centerY = routeHeight * 0.58;
  const amplitude = clamp(routeHeight * 0.035, 20, 30);

  const stationCount = model.stations.length;
  const points: RoadPoint[] = [];

  let cursorX = horizontalPadding;
  for (let i = 0; i < stationCount; i++) {
    const progress = stationCount <= 1 ? 0 : i / (stationCount - 1);
    const y = centerY + amplitude * Math.sin(progress * Math.PI * 1.65 - 0.35);
    points.push({ x: Math.round(cursorX), y: Math.round(y * 10) / 10, stationIndex: i });

    if (i < model.segments.length) {
      cursorX += Math.round(model.segments[i].targetWidthPx * widthScale);
    }
  }

  let pathD = '';
  if (points.length > 0) {
    pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const handleX = (curr.x - prev.x) * 0.42;
      const bend = Math.sin(i * 1.7 + 0.35) * amplitude * 0.22;
      pathD += ` C ${(prev.x + handleX).toFixed(1)} ${(prev.y + bend).toFixed(1)}, ${(curr.x - handleX).toFixed(1)} ${(curr.y - bend).toFixed(1)}, ${curr.x} ${curr.y}`;
    }
  }

  const lastX = points[points.length - 1]?.x ?? safeWidth;
  const worldWidth = Math.max(safeWidth, lastX + horizontalPadding);

  return {
    viewportWidth: safeWidth,
    routeHeight,
    worldWidth,
    horizontalPadding,
    centerY,
    amplitude,
    points,
    pathD,
  };
}

export function computeCanonicalStationProgress(model: CareerJourneyModel): number[] {
  const stationCount = model.stations.length;
  if (stationCount <= 1) return [0];

  const totalWidth = model.segments.reduce((sum, seg) => sum + seg.targetWidthPx, 0);
  if (totalWidth <= 0) {
    return model.stations.map((_, idx) => idx / (stationCount - 1));
  }

  const progress: number[] = [0];
  let acc = 0;
  for (let i = 0; i < model.segments.length; i++) {
    acc += model.segments[i].targetWidthPx;
    progress.push(i === model.segments.length - 1 ? 1 : clamp(acc / totalWidth, 0, 1));
  }
  return progress;
}

export function computeMiniRoadGeometry(
  measuredWidth: number,
  measuredHeight: number
): MiniRoadGeometry {
  const safeWidth = Math.max(260, measuredWidth || 340);
  const routeHeight = clamp(measuredHeight || 224, 196, 260);
  const padX = clamp(safeWidth * 0.1, 28, 42);
  const startX = Math.round(padX);
  const endX = Math.round(safeWidth - padX);
  // Keep road in the lower band so the overhead callout has generous breathing room above the walker
  const centerY = Math.round(routeHeight * 0.8);
  const controlY = Math.round(centerY - clamp(routeHeight * 0.08, 12, 18));
  const midX = Math.round((startX + endX) / 2);

  return {
    viewportWidth: safeWidth,
    routeHeight,
    startX,
    endX,
    centerY,
    controlY,
    pathD: `M ${startX} ${centerY} Q ${midX} ${controlY}, ${endX} ${centerY}`,
  };
}

export function locateSegmentForProgress(
  progress: number,
  model: CareerJourneyModel,
  stationProgress: number[]
): { segmentIndex: number; localFraction: number } {
  const segmentCount = model.segments.length;
  if (segmentCount === 0) {
    return { segmentIndex: 0, localFraction: 0 };
  }

  const p = clamp(progress, 0, 1);
  if (p >= 0.999) {
    return { segmentIndex: segmentCount - 1, localFraction: 1 };
  }

  for (let i = 0; i < segmentCount; i++) {
    const pStart = stationProgress[i] ?? i / segmentCount;
    const pEnd = stationProgress[i + 1] ?? (i + 1) / segmentCount;
    if (p <= pEnd || i === segmentCount - 1) {
      const span = Math.max(1e-6, pEnd - pStart);
      return {
        segmentIndex: i,
        localFraction: clamp((p - pStart) / span, 0, 1),
      };
    }
  }

  return { segmentIndex: segmentCount - 1, localFraction: 1 };
}

export function progressToDate(
  progress: number,
  model: CareerJourneyModel,
  stationProgress: number[]
): ProgressDateInfo {
  const p = clamp(progress, 0, 1);
  const presentStation = model.stations[model.stations.length - 1];

  if (model.segments.length === 0 || p >= 0.999) {
    const presentMonth = presentStation?.endMonthIndex ?? getCurrentMonthIndex();
    return {
      segmentIndex: model.segments.length,
      localFraction: 1,
      monthIndex: presentMonth,
      dateLabel: 'Present',
      activeYear: Math.floor(presentMonth / 12),
      isPresent: true,
    };
  }

  const { segmentIndex, localFraction } = locateSegmentForProgress(p, model, stationProgress);
  const seg = model.segments[segmentIndex];
  const interpolatedMonth = seg.startMonthIndex + localFraction * (seg.endMonthIndex - seg.startMonthIndex);
  const roundedMonth = Math.round(interpolatedMonth);

  return {
    segmentIndex,
    localFraction,
    monthIndex: roundedMonth,
    dateLabel: formatMonthIndex(roundedMonth),
    activeYear: Math.floor(roundedMonth / 12),
    isPresent: false,
  };
}

export function dateToProgress(
  monthIndex: number,
  model: CareerJourneyModel,
  stationProgress: number[]
): number {
  const segmentCount = model.segments.length;
  if (segmentCount === 0) return 0;

  const firstStart = model.segments[0].startMonthIndex;
  const lastEnd = model.segments[segmentCount - 1].endMonthIndex;

  if (monthIndex <= firstStart) return stationProgress[0] ?? 0;
  if (monthIndex >= lastEnd) return stationProgress[segmentCount] ?? 1;

  for (let i = 0; i < segmentCount; i++) {
    const seg = model.segments[i];
    const pStart = stationProgress[i] ?? i / segmentCount;
    const pEnd = stationProgress[i + 1] ?? (i + 1) / segmentCount;

    if (monthIndex >= seg.startMonthIndex && monthIndex <= seg.endMonthIndex) {
      const span = Math.max(1, seg.endMonthIndex - seg.startMonthIndex);
      const u = clamp((monthIndex - seg.startMonthIndex) / span, 0, 1);
      return pStart + u * (pEnd - pStart);
    }

    // Handle transition gap between consecutive roles cleanly at the shared station boundary
    if (i < segmentCount - 1) {
      const nextSeg = model.segments[i + 1];
      if (monthIndex > seg.endMonthIndex && monthIndex < nextSeg.startMonthIndex) {
        return pEnd;
      }
    }
  }

  return 1;
}

export function computeYearTickPlacements(
  model: CareerJourneyModel,
  stationProgress: number[],
  progressToX: (progress: number) => number,
  minLabelSpacingPx = 38
): YearTickPlacement[] {
  const firstMonth = model.segments[0]?.startMonthIndex ?? toMonthIndex(model.firstYear, 1);
  const lastMonth =
    model.stations[model.stations.length - 1]?.endMonthIndex ?? getCurrentMonthIndex();

  const years: number[] = [];
  for (let year = model.firstYear; year <= model.lastYear; year++) {
    years.push(year);
  }

  const placements: YearTickPlacement[] = years.map((year, idx) => {
    const janMonth = toMonthIndex(year, 1);
    const clampedMonth = clamp(janMonth, firstMonth, lastMonth);
    const progress = dateToProgress(clampedMonth, model, stationProgress);
    const x = progressToX(progress);
    const isBoundary = idx === 0 || idx === years.length - 1;
    return {
      year,
      monthIndex: clampedMonth,
      progress,
      x,
      visibleLabel: isBoundary,
      isBoundary,
    };
  });

  if (placements.length <= 2) {
    return placements;
  }

  const lastTickX = placements[placements.length - 1].x;
  let lastVisibleX = placements[0].x;

  for (let i = 1; i < placements.length - 1; i++) {
    const tick = placements[i];
    if (
      tick.x - lastVisibleX >= minLabelSpacingPx &&
      lastTickX - tick.x >= minLabelSpacingPx
    ) {
      tick.visibleLabel = true;
      lastVisibleX = tick.x;
    } else {
      tick.visibleLabel = false;
    }
  }

  return placements;
}

export function computeUnlockedSkills(
  progress: number,
  model: CareerJourneyModel,
  stationProgress: number[]
): UnlockedSkillsInfo {
  const unlockedSkills: string[] = [];
  const seen = new Set<string>();
  const latestSegmentSkills: string[] = [];

  if (model.segments.length === 0) {
    return { unlockedSkills, latestSegmentSkills };
  }

  const p = clamp(progress, 0, 1);
  const { segmentIndex: activeSegIdx, localFraction } = locateSegmentForProgress(
    p,
    model,
    stationProgress
  );

  for (let i = 0; i < model.segments.length; i++) {
    const seg = model.segments[i];
    const pEnd = stationProgress[i + 1] ?? (i + 1) / model.segments.length;

    if (p >= pEnd - 0.0005 || i < activeSegIdx) {
      seg.skillsLearned.forEach((skill) => {
        if (!seen.has(skill)) {
          seen.add(skill);
          unlockedSkills.push(skill);
        }
      });
    } else if (i === activeSegIdx) {
      const count = seg.skillsLearned.length;
      seg.skillsLearned.forEach((skill, skillIdx) => {
        const bucket = count <= 1 ? 0 : Math.min(2, Math.floor((skillIdx * 3) / count));
        const threshold = SKILL_UNLOCK_THRESHOLDS[bucket];
        if (localFraction >= threshold) {
          if (!seen.has(skill)) {
            seen.add(skill);
            unlockedSkills.push(skill);
            latestSegmentSkills.push(skill);
          }
        }
      });
    }
  }

  return { unlockedSkills, latestSegmentSkills };
}

export function getBeatTargetProgress(
  beat: CareerBeat,
  model: CareerJourneyModel,
  stationProgress: number[]
): number {
  if (beat.kind === 'present') {
    return 1;
  }

  const segmentCount = model.segments.length;
  if (segmentCount === 0) return 0;

  const pStart = stationProgress[beat.segmentIndex] ?? beat.segmentIndex / segmentCount;
  const pEnd = stationProgress[beat.segmentIndex + 1] ?? (beat.segmentIndex + 1) / segmentCount;

  if (beat.kind === 'station') {
    return pStart;
  }

  // Offset slightly inside the beat window to avoid boundary rounding flicker
  const safeLocal = Math.min(beat.localEndFraction - 0.005, beat.localStartFraction + 0.01);
  return pStart + clamp(safeLocal, 0, 1) * (pEnd - pStart);
}

export function findActiveBeatForProgress(
  progress: number,
  model: CareerJourneyModel,
  stationProgress: number[]
): CareerBeat {
  const ordered = model.orderedBeats;
  if (ordered.length === 0) {
    throw new Error('CareerJourneyModel has no beats');
  }

  const p = clamp(progress, 0, 1);
  if (p >= 0.999) {
    return ordered[ordered.length - 1];
  }

  const { segmentIndex, localFraction } = locateSegmentForProgress(p, model, stationProgress);
  const seg = model.segments[segmentIndex];
  if (!seg) return ordered[0];

  if (localFraction < SEGMENT_BEAT_WINDOW_START || seg.beats.length === 0) {
    const stationBeat = ordered.find(
      (b) => b.kind === 'station' && b.segmentIndex === segmentIndex
    );
    return stationBeat ?? ordered[0];
  }

  for (let i = 0; i < seg.beats.length; i++) {
    const beat = seg.beats[i];
    if (localFraction < beat.localEndFraction || i === seg.beats.length - 1) {
      return beat;
    }
  }

  return seg.beats[seg.beats.length - 1];
}

export function evaluateWalkSnapshot(
  progress: number,
  model: CareerJourneyModel,
  stationProgress: number[]
): WalkSnapshot {
  const p = clamp(progress, 0, 1);
  const dateInfo = progressToDate(p, model, stationProgress);
  const activeBeat = findActiveBeatForProgress(p, model, stationProgress);
  const skillsInfo = computeUnlockedSkills(p, model, stationProgress);

  return {
    progress: p,
    segmentIndex: dateInfo.segmentIndex,
    localFraction: dateInfo.localFraction,
    monthIndex: dateInfo.monthIndex,
    dateLabel: dateInfo.dateLabel,
    activeYear: dateInfo.activeYear,
    isPresent: dateInfo.isPresent,
    activeBeat,
    unlockedSkills: skillsInfo.unlockedSkills,
    latestSegmentSkills: skillsInfo.latestSegmentSkills,
  };
}
