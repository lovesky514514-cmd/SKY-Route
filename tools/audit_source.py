"""Report potential secrets and private paths without printing their values."""
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
TEXT = {'.js', '.cjs', '.mjs', '.py', '.html', '.css', '.json', '.md', '.txt', '.svg', '.webmanifest', '.yml', '.yaml', '.toml', '.ini', '.env', '.b64'}
PATTERNS = {
    'private_key': r'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----',
    'github_token': r'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b',
    'api_token': r'\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{24,}|AKIA[0-9A-Z]{16}|AIza[A-Za-z0-9_-]{35})\b',
    'literal_secret': r'''(?i)(?:api[_-]?key|token|password|secret|authorization)\s*[:=]\s*["'][A-Za-z0-9_\-/.+=]{16,}["']''',
    'email_candidate': r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}',
    'personal_path': r'''(?:[A-Za-z]:[\\/](?:Users|Documents and Settings)[\\/]|/(?:home|Users|mnt/data)/)[^\s"'`<>]+''',
    'phone_candidate': r'(?<!\d)1[3-9]\d{9}(?!\d)',
}


def source_files():
    # Prefer tracked files; a downloaded source archive has no Git metadata.
    try:
        output = subprocess.check_output(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT, stderr=subprocess.DEVNULL)
        paths = [ROOT / name.decode('utf-8') for name in output.split(b'\0') if name]
    except (OSError, subprocess.CalledProcessError):
        paths = list(ROOT.rglob('*'))
    for path in sorted(set(paths)):
        if not path.is_file() or path.is_symlink() or any(part in {'.git', 'node_modules', '__pycache__', '.pytest_cache'} for part in path.relative_to(ROOT).parts):
            continue
        if path.suffix.lower() in TEXT or path.name in {'LICENSE', 'Dockerfile', '.gitignore', '.env'} or path.name.startswith('.env.'):
            yield path


def main():
    checked = 0
    findings = 0
    for path in source_files():
        checked += 1
        rel = path.relative_to(ROOT)
        try:
            text = path.read_text(encoding='utf-8')
        except (UnicodeError, OSError):
            print(f'{rel}: unreadable; review manually')
            findings += 1
            continue
        if path.suffix == '.b64':
            print(f'{rel}: encoded archive; decode and inspect before release')
            findings += 1
            continue
        # Public attribution and contact information are candidates, not automatic deletions.
        for label, pattern in PATTERNS.items():
            for match in re.finditer(pattern, text):
                print(f'{rel}:{text.count(chr(10), 0, match.start()) + 1}: {label}')
                findings += 1
    print(f'Checked {checked} text files; {findings} candidates. Review findings and Git history separately.')
    return int(findings > 0)


if __name__ == '__main__':
    raise SystemExit(main())
