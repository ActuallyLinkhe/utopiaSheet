import json
import os
import re
import subprocess
from pathlib import Path

TAG = re.compile(r'v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)r')
CATEGORIES = {'feat': 'New features', 'fix': 'Bug fixes', 'perf': 'Performance improvements', 'refactor': 'Code improvements', 'docs': 'Documentation', 'ci': 'GitHub Actions'}
SUFFIX = re.compile(r'\s*\[(feat|fix|perf|refactor|docs|ci|skip)\]\s*$', re.I)


def run(*args):
    return subprocess.check_output(args, encoding='utf-8').strip()


def message_lines(commits):
    for commit, message in commits:
        for line in message.splitlines():
            yield commit, line


def next_tag(previous, subjects, major):
    x, y, z = map(int, TAG.fullmatch(previous).groups())
    if major:
        x, y, z = x + 1, 0, 0
    elif any((match := SUFFIX.search(subject)) and match[1].lower() == 'feat' for subject in subjects):
        y, z = y + 1, 0
    else:
        z += 1
    return f'v{x}.{y}.{z}r'


def changelog(commits, previous, tag, base):
    entries = {key: [] for key in CATEGORIES}
    for commit, subject in message_lines(commits):
        match = SUFFIX.search(subject)
        if not match or match[1].lower() == 'skip':
            continue
        subject = re.sub(r'([\\`*_{}\[\]<>])', r'\\\1', subject[:match.start()].strip() or '(No subject)')
        entries[match[1].lower()].append(f'- {subject} ([{commit[:7]}]({base}/commit/{commit}))')
    notes = ["## What's changed", '']
    for key, heading in CATEGORIES.items():
        if entries[key]:
            notes.extend([f'### {heading}', *entries[key], ''])
    if not any(entries.values()):
        notes.extend(['No changelog entries.', ''])
    notes.append(f'**Full changelog:** [{previous}...{tag}]({base}/compare/{previous}...{tag})')
    return '\n'.join(notes) + '\n'


def main():
    repo = os.environ['GITHUB_REPOSITORY']
    sha = os.environ['GITHUB_SHA']
    pages = json.loads(run('gh', 'api', '--paginate', '--slurp', f'repos/{repo}/releases'))
    releases = [release for page in pages for release in page]
    official = [r['tag_name'] for r in releases if not r['draft'] and not r['prerelease'] and TAG.fullmatch(r['tag_name'])]
    if not official:
        raise SystemExit('No official release found. Publish v2.0.0r manually first.')
    previous = max(official, key=lambda tag: tuple(map(int, TAG.fullmatch(tag).groups())))
    commit = run('git', 'rev-parse', f'refs/tags/{previous}^{{commit}}')
    if subprocess.run(['git', 'merge-base', '--is-ancestor', commit, sha]).returncode:
        raise SystemExit(f'{previous} is not an ancestor of the selected commit.')
    revision = f'{commit}..{sha}'
    if not run('git', 'log', '--full-history', '--format=%H', revision, '--', 'public/'):
        print('No commits affecting public/ since the previous release. Release skipped.')
        return
    # NUL separators preserve multiline descriptions and tabs within messages.
    raw = run('git', 'log', '-z', '--format=%H%x00%B', revision)
    fields = raw.removesuffix('\0').split('\0')
    commits = list(zip(fields[::2], fields[1::2], strict=True))
    tag = next_tag(previous, [line for _, line in message_lines(commits)], os.environ['MAJOR_BUMP'].lower() == 'true')
    if any(r['tag_name'] == tag for r in releases) or run('git', 'ls-remote', '--tags', 'origin', f'refs/tags/{tag}'):
        raise SystemExit(f'{tag} already exists.')
    Path('release-notes.md').write_text(changelog(commits, previous, tag, f'https://github.com/{repo}'), encoding='utf-8')
    with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as output:
        output.write(f'tag={tag}\nversion={tag[1:-1]}\n')


if __name__ == '__main__':
    main()
