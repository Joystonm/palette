# Credential and personal-data audit

- **Date:** 2026-12-28
- **Scope:** 456 skill entries — 143 local Claude imports, 127 downloaded `skill-issue.in` skill documents, and 186 catalog-only records.
- **Files checked:** 3,040 text files plus filename and symlink checks across the library.

## Result

**No live credentials, secrets, API keys, private keys, or personal information belonging to the device owner were found.**

The scan also confirmed:

- No `joyston` personal-name matches in the imported library.
- No `.env`, private-key, credential, or wallet files were copied from the Claude directories.
- No symlinks remain in the library; the one Claude symlink (`agent-review`) was dereferenced into a regular folder.
- The only filename that matched a credential keyword was `offensive-osint/references/breach-and-credentials.md`, which is a public reference guide about breach data, not a credential file.

## Review of automated flags

The scanner raised 161 matches. Each was reviewed and classified as a synthetic example, test fixture, pattern definition, or public contact:

| Category | Count | Why it is safe |
| --- | ---: | --- |
| Email addresses | 66 | Synthetic targets such as `attacker@evil.com`, `admin@target.com`, `example.test`, plus public abuse contacts and test fixtures. |
| Private-key header strings | 10 | Regex patterns and documentation examples showing what a key would look like — no key material. |
| Unix-style example paths | 65 | Test fixtures and documentation placeholders such as `/home/user`, `/Users/me`, and `/home/runner`. |
| Windows-style example paths | 7 | Test fixtures and docs using example profile paths — none match this device's profile. |
| Generic secret assignments | 9 | Unit-test placeholder values inside `media-use` tests such as `save-me`, `expired`, and `other`. |
| AWS access key | 2 | The canonical AWS documentation example key used to demonstrate a secret scanner. |
| Bearer tokens | 2 | A synthetic JWT with `{"role":"admin","sub":"1"}` and the placeholder `USER_TO_SERVER_TOKEN`. |

No flag was changed in the skill text because doing so would alter instructional examples, scanner patterns, or test fixtures. The raw scanner output is kept with values masked in `imports/privacy-scan-2026-12-28.md`.

## Notes

- Raw flag values are masked by `tools/privacy_scan.py`; no secret value was written to this report or the raw scan.
- The scanner checks files up to 2 MB of text and excludes binary assets. Binary media files are not expected to hold credentials.
- Rerun after any new import:

```bash
cd F:\palate\skills
python tools/privacy_scan.py
```

Catalog-only `skill-issue.in` entries contain only public metadata (`UPSTREAM.md` and `source.json`) and no downloaded instructions.
