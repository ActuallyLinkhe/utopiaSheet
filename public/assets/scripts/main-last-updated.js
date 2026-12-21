const COMMITS_URL = 'https://api.github.com/repos/ActuallyLinkhe/utopiaSheet/commits?per_page=1';

export function formatLastUpdated(timestamp) {
    if (typeof timestamp !== 'string' || !timestamp) throw new Error('Missing commit date');
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) throw new Error('Invalid commit date');

    // BRT is UTC-03:00. Shift the full date so midnight rollover is handled.
    const brt = new Date(date.getTime() - 3 * 60 * 60 * 1000);
    const day = brt.getUTCDate();
    const suffix = day % 100 >= 11 && day % 100 <= 13
        ? 'th'
        : ({ 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] ?? 'th');
    const month = brt.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
    const hour = String(brt.getUTCHours()).padStart(2, '0');
    const minute = String(brt.getUTCMinutes()).padStart(2, '0');
    return `${month} ${day}${suffix}, ${brt.getUTCFullYear()} - ${hour}:${minute} BRT`;
}

export async function fetchLastUpdated(fetcher = fetch) {
    const response = await fetcher(COMMITS_URL, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store'
    });
    if (!response.ok) throw new Error('Unable to retrieve latest commit');
    const commits = await response.json();
    return formatLastUpdated(commits?.[0]?.commit?.committer?.date);
}

async function updateFooter(element) {
    element.textContent = 'loading...';
    try {
        element.textContent = await fetchLastUpdated();
    } catch {
        element.textContent = 'unavailable';
    }
}

if (typeof document !== 'undefined') {
    const element = document.getElementById('display-date');
    if (element) void updateFooter(element);
}
