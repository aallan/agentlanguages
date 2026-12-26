import starsData from '../data/stars.json';

// Activity labels for catalogue entries.
//
// scripts/refresh_stars.py records, for every `repo:` in the catalogue,
// whether the GitHub repository is archived and the date of the newest commit
// on its default branch. An entry whose repository is archived, or has had no
// commit for DORMANT_AFTER_DAYS, gets a label on every surface: the homepage
// card, the detail page, the markdown companion, llms.txt, llms-full.txt and
// index.md.
//
// Entries are never removed for going quiet. They come out of the catalogue
// only if the author deletes the repository or the site the entry links to.
// The label clears itself at the next weekly refresh if commits resume.

export interface RepoStats {
  stars?: number;
  forks?: number;
  fetched_at?: string;
  archived?: boolean;
  last_commit?: string; // YYYY-MM-DD
}

export const repoStats = starsData as Record<string, RepoStats>;

export const DORMANT_AFTER_DAYS = 183;

export interface Activity {
  kind: 'archived' | 'dormant';
  /** One-word status for badges: "Archived" or "Inactive". */
  badge: string;
  /** Sentence-case label for list surfaces (llms.txt, index.md). */
  label: string;
  /** Lower-case label in the card's metadata style. */
  short: string;
  /** Full sentences for the notice on the detail page and the markdown companions. */
  notice: string;
}

const longMonths = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const shortMonths = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const monthYear = (iso: string, names: string[]) => {
  const [year, month] = iso.split('-');
  return `${names[parseInt(month, 10) - 1]} ${year}`;
};

export function activityFor(repo: string | null | undefined, now: Date = new Date()): Activity | null {
  if (!repo) return null;
  const stats = repoStats[repo];
  if (!stats) return null;

  const last = stats.last_commit;
  if (stats.archived) {
    return {
      kind: 'archived',
      badge: 'Archived',
      label: last ? `Repository archived; last commit ${monthYear(last, longMonths)}` : 'Repository archived',
      short: last ? `repository archived, last commit ${monthYear(last, shortMonths)}` : 'repository archived',
      notice: last
        ? `The repository has been archived on GitHub. Its last commit was in ${monthYear(last, longMonths)}.`
        : 'The repository has been archived on GitHub.',
    };
  }

  if (!last) return null;
  const days = (now.getTime() - new Date(`${last}T00:00:00Z`).getTime()) / 86_400_000;
  if (days < DORMANT_AFTER_DAYS) return null;
  return {
    kind: 'dormant',
    badge: 'Inactive',
    label: `No commits since ${monthYear(last, longMonths)}`,
    short: `no commits since ${monthYear(last, shortMonths)}`,
    notice: `Nobody has committed to the repository since ${monthYear(last, longMonths)}.`,
  };
}
