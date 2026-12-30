# Privacy and credential scan

- Generated: 2026-12-28T10:25:24+00:00
- Text files scanned: 3040
- Findings: 161

Raw values are masked. Review every flag before publishing or sharing a skill.

## Findings by rule

- `aws_access_key`: 2
- `bearer_token`: 2
- `email_address`: 66
- `generic_secret_assignment`: 9
- `private_key_block`: 10
- `unix_user_path`: 65
- `windows_user_path`: 7

## Findings by skill

- `hyperframes`: 38
- `ffmpeg-skill`: 30
- `offensive-osint`: 13
- `media-use`: 10
- `hunt-host-header`: 7
- `vmware-vcenter-attack`: 7
- `hunt-oauth`: 5
- `hunt-saml`: 5
- `okta-attack`: 5
- `bb-local-toolkit`: 3
- `bug-bounty`: 3
- `hunt-ssrf`: 3
- `bugcrowd-reporting`: 2
- `hunt-ato`: 2
- `hunt-auth-bypass`: 2
- `hunt-forgot-password`: 2
- `hunt-jwt-crypto`: 2
- `hunt-open-redirect`: 2
- `hunt-tls-network`: 2
- `impeccable`: 2
- `osint-methodology`: 2
- `cloud-iam-deep`: 1
- `hunt-brute-force`: 1
- `hunt-cache-poison`: 1
- `hunt-csrf`: 1
- `hunt-grpc`: 1
- `hunt-idor`: 1
- `hunt-lfi`: 1
- `hunt-misc`: 1
- `hunt-ntlm-info`: 1
- `hunt-race-condition`: 1
- `hunt-sqli`: 1
- `kane-cli`: 1
- `redteam-report-template`: 1
- `writing`: 1

## Details

| Kind | Rule | Location | Line | Masked value |
| --- | --- | --- | ---: | --- |
| personal | email_address | `library/claude/bb-local-toolkit/SKILL.md` | 551 | 12…@attacker.com — \| URL encoding \| 'http://127.…om (27 chars)' \| Parser confusion \| |
| personal | email_address | `library/claude/bb-local-toolkit/SKILL.md` | 579 | ta…@evil.com — \| @-trick \| 'https://targ…om (19 chars)' \| target.com becomes username \| |
| personal | email_address | `library/claude/bb-local-toolkit/SKILL.md` | 1217 | at…@evil.com — {"new_email": "atta…om (17 chars)"} |
| personal | email_address | `library/claude/bug-bounty/SKILL.md` | 551 | 12…@attacker.com — \| URL encoding \| 'http://127.…om (27 chars)' \| Parser confusion \| |
| personal | email_address | `library/claude/bug-bounty/SKILL.md` | 579 | ta…@evil.com — \| @-trick \| 'https://targ…om (19 chars)' \| target.com becomes username \| |
| personal | email_address | `library/claude/bug-bounty/SKILL.md` | 1217 | at…@evil.com — {"new_email": "atta…om (17 chars)"} |
| personal | email_address | `library/claude/bugcrowd-reporting/SKILL.md` | 244 | us…@bugcrowdninja.com — 1. Sign up for the target using your Bugcrowd alias (looks like 'user…om (26 chars)') |
| personal | email_address | `library/claude/bugcrowd-reporting/SKILL.md` | 246 | al…@bugcrowdninja.com — 3. If the program offers a contact path for multi-account testing, use that to coordinate additional aliased accounts ('alia…om (29 chars)', etc.) |
| secret | private_key_block | `library/claude/cloud-iam-deep/SKILL.md` | 47 | ----…-- (27 chars) — "private_key": "----…-- (27 chars)..." |
| personal | windows_user_path | `library/claude/ffmpeg-skill/CHANGELOG.md` | 5966 | …..… — - Multi-segment 'cut.py' writes its concat list with forward slashes, so a Windows temp path ('C:\U….. (12 chars)') is not read as escape sequences by the co… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/prompts.json` | 5 | …me… — "prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV", |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-04.json` | 8 | …me… — "prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV", |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-11.json` | 9 | …me… — "prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV", |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-12-it7.json` | 9 | …me… — "prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV", |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-12-it8.json` | 6 | …me… — {"id": "t01","lang": "en","prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger": true,"chosen": "ffmpeg-skil… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-12-it9.json` | 6 | …me… — {"id": "t01","lang": "en","prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger": true,"chosen": "ffmpeg-skil… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-12.json` | 9 | …me… — "prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV", |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-13-it10.json` | 6 | …me… — {"id": "t01","lang": "en","prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger": true,"chosen": "ffmpeg-skil… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-13-it11.json` | 7 | …me… — {"id": "t01","lang": "en","prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger": true,"chosen": "ffmpeg-skil… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-13-it12.json` | 7 | …me… — {"id": "t01","lang": "en","prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger": true,"chosen": "ffmpeg-skil… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-13-it13.json` | 7 | …me… — {"id": "t01","lang": "en","prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger": true,"chosen": "ffmpeg-skil… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-13-it14.json` | 2 | …me… — {"id":"t01","lang":"en","prompt":"Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger":true,"chosen":"ffmpeg-skill","m… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-13-it15.json` | 7 | …me… — {"id":"t01","lang":"en","prompt":"Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger":true,"chosen":"ffmpeg-skill","m… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-13-it16.json` | 7 | …me… — {"id":"t01","lang":"en","prompt":"Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger":true,"chosen":"ffmpeg-skill","m… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-14-it17.json` | 7 | …me… — {"id":"t01","lang":"en","prompt":"Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger":true,"chosen":"ffmpeg-skill","m… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-14-it18.json` | 7 | …me… — {"id":"t01","lang":"en","prompt":"Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger":true,"chosen":"ffmpeg-skill","m… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-14-it19.json` | 7 | …me… — {"id":"t01","lang":"en","prompt":"Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV","should_trigger":true,"chosen":"ffmpeg-skill","m… |
| personal | unix_user_path | `library/claude/ffmpeg-skill/evals/trigger/results-2026-09-14-it20.json` | 10 | …me… — "prompt": "Can you make this clip 60 seconds? /Use…me (9 chars)/Desktop/IMG_4412.MOV", |
| personal | unix_user_path | `library/claude/ffmpeg-skill/tests/release_check.sh` | 56 | ….c… — for f in "$TMP"/hom…de (13 chars)/skills/ffmpeg-skill/scripts/*.py; do |
| personal | email_address | `library/claude/ffmpeg-skill/tests/test_contract.py` | 1305 | fi…@example.test — git("-c", "user.name=Fixture", "-c", "user.email=fixt…st (20 chars)", |
| personal | email_address | `library/claude/ffmpeg-skill/tests/test_contract.py` | 1326 | fi…@example.test — git("-c", "user.name=Fixture", "-c", "user.email=fixt…st (20 chars)", |
| personal | windows_user_path | `library/claude/ffmpeg-skill/tests/test_contract.py` | 10851 | …me… — sys.argv = ["x", r"C:\U…me (11 chars)\clip.mp4", "fine.mp4"] |
| personal | windows_user_path | `library/claude/ffmpeg-skill/tests/test_contract.py` | 10852 | …me… — self.assertEqual(self.emit.neutralize(r"input not found: C:\U…me (11 chars)\clip.mp4"), |
| personal | windows_user_path | `library/claude/ffmpeg-skill/tests/test_contract.py` | 10853 | …me… — r"input not found: C:\U…me (11 chars)\clip.mp4") |
| personal | unix_user_path | `library/claude/ffmpeg-skill/tests/test_contract.py` | 5490 | …t… — self.assertEqual(_common.concat_list_line("C:\\Users\\t\\part000.mp4"), "file 'C:********/part000.mp4'") |
| personal | unix_user_path | `library/claude/ffmpeg-skill/tests/test_picture.py` | 3135 | …me… — for drive_path, want in (("C:/Use…me (9 chars)/c.srt", "C\\\\:/Use…me (9 chars)/c.srt"), |
| personal | unix_user_path | `library/claude/ffmpeg-skill/tests/test_picture.py` | 3135 | …me… — for drive_path, want in (("C:/Use…me (9 chars)/c.srt", "C\\\\:/Use…me (9 chars)/c.srt"), |
| personal | unix_user_path | `library/claude/ffmpeg-skill/tests/test_picture.py` | 3136 | …me… — ("C:\\Users\\me\\c.srt", "C\\\\:/Use…me (9 chars)/c.srt"), |
| personal | unix_user_path | `library/claude/ffmpeg-skill/tests/test_picture.py` | 4530 | …TA… — short = "C:/Use…~1 (13 chars)/FONT~1/MYFONT~1.TTF" |
| personal | email_address | `library/claude/hunt-ato/SKILL.md` | 58 | at…@evil.com — {"new_email":"atta…om (17 chars)"}     # no current_password, no OTP, no email-confirm |
| personal | email_address | `library/claude/hunt-ato/SKILL.md` | 133 | at…@evil.com — - **'hunt-idor'** — The most reliable ATO primitive that needs no email control and no race. Chain primitive: 'PATCH /api/users/{victimB_uid}' with attacker-… |
| personal | email_address | `library/claude/hunt-auth-bypass/SKILL.md` | 201 | at…@evil.com — <NameID>atta…om (17 chars)</NameID> |
| personal | email_address | `library/claude/hunt-auth-bypass/SKILL.md` | 204 | at…@evil.com — <NameID>atta…om (17 chars)<!---->.victim@company.com</NameID> |
| personal | email_address | `library/claude/hunt-brute-force/SKILL.md` | 248 | ad…@target.com — hydra -l admi…om (16 chars) -P ~/wordlists/top-1000.txt "$TARGET" \ |
| personal | email_address | `library/claude/hunt-cache-poison/SKILL.md` | 38 | vi…@target.com — email=vict…om (17 chars) |
| personal | email_address | `library/claude/hunt-csrf/SKILL.md` | 180 | at…@evil.com — -d "email=atta…om (17 chars)" \ |
| personal | email_address | `library/claude/hunt-forgot-password/SKILL.md` | 13 | no…@fakedomain12345.com — 1. POST to the forgot-password endpoint with a clearly invalid email (e.g. 'none…om (31 chars)') — record the response body, status code, and length |
| personal | email_address | `library/claude/hunt-forgot-password/SKILL.md` | 14 | ad…@target.com — 2. POST with an email you know exists (or try common patterns like 'admi…om (16 chars)', 'test@target.com', 'user@target.com') |
| secret | bearer_token | `library/claude/hunt-grpc/SKILL.md` | 104 | auth…0. (78 chars) — -H "auth…0. (78 chars)" \ |
| personal | email_address | `library/claude/hunt-host-header/SKILL.md` | 85 | yo…@target.com — -d '{"email":"your…om (28 chars)"}' |
| personal | email_address | `library/claude/hunt-host-header/SKILL.md` | 91 | yo…@target.com — -d "email=your…om (28 chars)" |
| personal | email_address | `library/claude/hunt-host-header/SKILL.md` | 96 | yo…@target.com — -d "email=your…om (28 chars)" |
| personal | email_address | `library/claude/hunt-host-header/SKILL.md` | 99 | yo…@target.com — printf 'POST /forgot-password HTTP/1.1\r\nHost: %s\r\nHost: evil.com\r\nContent-Type: application/x-www-form-urlencoded\r\nContent-Length: 33\r\nConnection: … |
| personal | email_address | `library/claude/hunt-host-header/SKILL.md` | 105 | yo…@target.com — -H "Host: $TARGET.evil.com" -d "email=your…om (28 chars)" |
| personal | email_address | `library/claude/hunt-host-header/SKILL.md` | 109 | 1…@evil.com — -H "Host: $TARGET:1@ev…om (10 chars)" -d "email=your-test-account@target.com" |
| personal | email_address | `library/claude/hunt-host-header/SKILL.md` | 109 | yo…@target.com — -H "Host: $TARGET:1@evil.com" -d "email=your…om (28 chars)" |
| personal | email_address | `library/claude/hunt-idor/SKILL.md` | 386 | at…@evil.com — - **'hunt-ato'** — Profile-edit IDOR is the most direct path from "read someone's data" to "own their account." Chain primitive: 'PATCH /api/users/{victim_ui… |
| personal | email_address | `library/claude/hunt-jwt-crypto/SKILL.md` | 48 | ad…@target.example — payload:   {"data":{"id":1,"email":"admi…le (20 chars)","role":"admin"}} |
| personal | email_address | `library/claude/hunt-jwt-crypto/SKILL.md` | 103 | vi…@org.com — Example: {"sub":"vict…om (14 chars)","org_id":1234} → change org_id to an admin's org (e.g. 9999). |
| personal | unix_user_path | `library/claude/hunt-lfi/SKILL.md` | 206 | …*… — *******/.ssh/id_rsa  /root/.ssh/id_rsa  /root/.bash_history |
| secret | bearer_token | `library/claude/hunt-misc/SKILL.md` | 136 | Auth…EN (42 chars) — curl -H "Auth…EN (42 chars)" \ |
| personal | email_address | `library/claude/hunt-ntlm-info/SKILL.md` | 250 | fi…@customer.parent-corp.example — 3. **UPN format known** — combined with 'hunt-auth-bypass''s discovery of an anonymous brute-force endpoint on '/_vti_bin/Authentication.asmx', the attacker … |
| personal | email_address | `library/claude/hunt-oauth/SKILL.md` | 136 | le…@evil.com — https://legi…om (18 chars) |
| personal | email_address | `library/claude/hunt-oauth/SKILL.md` | 148 | le…@evil.com — https://legi…om (21 chars) |
| personal | email_address | `library/claude/hunt-oauth/SKILL.md` | 196 | un…@evil.com — -d "username=unve…om (19 chars)" \ |
| personal | email_address | `library/claude/hunt-oauth/SKILL.md` | 395 | ac…@evil.com — \| prefix = 'https://acme.example' (no slash) \| 'https://acme…om (21 chars)/cb' \| passes \| evil.com (per WHATWG URL parsing — '@' is the userinfo delimiter, B… |
| personal | email_address | `library/claude/hunt-oauth/SKILL.md` | 413 | le…@evil.com — - **'security-arsenal'** — Pull the OAuth 'redirect_uri' Bypass Table (host-confusion 'legi…om (18 chars)', 'legit.com.evil.com', path-traversal, parameter p… |
| personal | email_address | `library/claude/hunt-open-redirect/SKILL.md` | 57 | ta…@evil.com — \| At-sign confusion \| 'https://targ…om (19 chars)' \| |
| personal | email_address | `library/claude/hunt-open-redirect/SKILL.md` | 99 | TA…@evil.com — "https://$TARG…om (15 chars)" |
| personal | email_address | `library/claude/hunt-race-condition/SKILL.md` | 22 | an…@exploit.net — Request A:  POST /register   body: csrf=<csrf>&username=hacker&email=anyt…et (20 chars)&password=pw |
| personal | email_address | `library/claude/hunt-saml/SKILL.md` | 3 | ad…@target.com — description: "Hunt SAML / SSO attacks. Patterns: XML Signature Wrapping (XSW) — modify Assertion while keeping Signature valid by relocating signed element, … |
| personal | email_address | `library/claude/hunt-saml/SKILL.md` | 3 | ad…@target.com — description: "Hunt SAML / SSO attacks. Patterns: XML Signature Wrapping (XSW) — modify Assertion while keeping Signature valid by relocating signed element, … |
| personal | email_address | `library/claude/hunt-saml/SKILL.md` | 43 | ad…@company.com.evil.com — <!-- Attacker registers/controls account: admi…om (26 chars) --> |
| personal | email_address | `library/claude/hunt-saml/SKILL.md` | 46 | ad…@company.com.evil.com — digest): "admi…om (26 chars)" — the value the signature covers. --> |
| personal | email_address | `library/claude/hunt-saml/SKILL.md` | 107 | ad…@target.com — - **'hunt-ato'** — SAML XSW with absent audience-restriction validation is the canonical SP-impersonation-of-admin chain. Chain primitive: XSW1 attack reloca… |
| personal | email_address | `library/claude/hunt-sqli/SKILL.md` | 420 | ad…@target.com — - **'hunt-auth-bypass'** — Classic '' OR 1=1 --' in login forms or session tables is auth-bypass-via-SQLi. Chain primitive: SQLi on the 'password_reset_token… |
| personal | email_address | `library/claude/hunt-ssrf/SKILL.md` | 373 | 12…@evil.com — http://127.…om (21 chars)  (URL encoding) |
| personal | email_address | `library/claude/hunt-ssrf/SKILL.md` | 388 | 12…@evil.com — http://127.…om (21 chars)/ |
| personal | email_address | `library/claude/hunt-ssrf/SKILL.md` | 416 | 80…@evil.com — http://169.254.169.254:80@e…om (11 chars)/ |
| personal | email_address | `library/claude/hunt-tls-network/SKILL.md` | 19 | ce…@target.com — - **Spoofable DMARC, proven by delivered-to-inbox email** — not "p=none exists" but an actual mail from 'ceo@…om (14 chars)' landing in a real inbox with a p… |
| personal | email_address | `library/claude/hunt-tls-network/SKILL.md` | 158 | yo…@gmail.com — swaks --to your…om (21 chars) \ |
| personal | windows_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 239 | …pe… — npmCwd: String.raw'C:\U…on (15 chars)', |
| personal | windows_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 242 | …pe… — assert.equal(result.cwd, String.raw'C:\U…on (15 chars)'); |
| personal | windows_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 257 | …pe… — npmCwd: String.raw'C:\U…on (15 chars)', |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 76 | …pe… — npmCwd: "/hom…on (12 chars)", |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 80 | …pe… — assert.equal(result.cwd, "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 93 | …pe… — npmCwd: "/hom…on (12 chars)", |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 110 | …pe… — npmCwd: "/hom…on (12 chars)", |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 151 | …pe… — const options = { version: null, platform: "linux", npmCwd: "/hom…on (12 chars)", env: {} }; |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 170 | …pe… — const options = { version: null, platform: "linux", npmCwd: "/hom…on (12 chars)", env: {} }; |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 183 | …pe… — npmCwd: "/hom…on (12 chars)", |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 186 | …pe… — assert.equal(result.cwd, "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 220 | …pe… — npmCwd: "/hom…on (12 chars)", |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 372 | …pe… — const options = { version: null, platform: "linux", npmCwd: "/hom…on (12 chars)", env: {} }; |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 455 | …pe… — path === "/hom…on (12 chars)" ? { isDirectory: () => true, uid: 501, mode: 0o40755 } : cache; |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 457 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", cache(501, 0o40755), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 457 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", cache(501, 0o40755), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 459 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", cache(501, 0o40775), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 459 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", cache(501, 0o40775), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 460 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", folders(undefined), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 460 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", folders(undefined), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 461 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", cache(0, 0o40755), null), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 461 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", cache(0, 0o40755), null), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 463 | …pe… — () => npmFolder("/hom…on (12 chars)", cache(0, 0o40755), 501), |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 467 | …pe… — () => npmFolder("/hom…on (12 chars)", cache(501, 0o40777), 501), |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 476 | …pe… — path === "/hom…on (12 chars)" ? own : path.replaceAll("\\", "/").endsWith(name) ? stat : own; |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 479 | …pe… — () => npmFolder("/hom…on (12 chars)", at(inner, { ...own, uid: 0 }), 501), |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 485 | …pe… — () => npmFolder("/hom…on (12 chars)", at(inner, { ...own, mode: 0o40777 }), 501), |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 490 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", at(inner, undefined), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 490 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", at(inner, undefined), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 492 | …pe… — npmFolder("/hom…on (12 chars)", at(inner, { ...own, mode: 0o40775 }), 501), |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 493 | …pe… — "/hom…on (12 chars)", |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 497 | …pe… — assert.throws(() => npmFolder("/hom…on (12 chars)", at("/.npm", file), 501), /\.npm is not a folder/); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 502 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", folder(501, 0o40755), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 502 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", folder(501, 0o40755), 501), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 503 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", folder(501, 0o40777), null), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 503 | …pe… — assert.equal(npmFolder("/hom…on (12 chars)", folder(501, 0o40777), null), "/hom…on (12 chars)"); |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 506 | …go… — () => npmFolder("/hom…ne (10 chars)", () => undefined, 501), |
| personal | unix_user_path | `library/claude/hyperframes/scripts/plugin-cli.test.mjs` | 509 | …ot… — assert.throws(() => npmFolder("/hom…er (11 chars)", folder(502, 0o40755), 501), /another account/); |
| personal | unix_user_path | `library/claude/impeccable/scripts/impeccable` | 196 | …oa… — if [ -e "/.dockerenv" ] \|\| [ -e "/run/.containerenv" ] \|\| [ -e "/mnt/data" ] \|\| [ -e "/hom…ai (9 chars)" ]; then |
| personal | unix_user_path | `library/claude/impeccable/scripts/impeccable` | 393 | …oa… — if [ -e "/mnt/data" ] \|\| [ -e "/hom…ai (9 chars)" ]; then |
| personal | email_address | `library/claude/kane-cli/references/objectives-cookbook.md` | 60 | al…@x.com — ❌ Click the email field, type alic…om (11 chars), click the password field, type hunter2, click Sign in |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/gemini-pipeline.test.mjs` | 27 | expi…re (15 chars) — oauth: { access_token: "expi…re (15 chars)", expires_at: "2000-01-01T00:00:00Z" }, |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/lib/heygen.test.mjs` | 146 | save…et (12 chars) — api_key: "save…et (12 chars)", |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/lib/heygen.test.mjs` | 163 | save…et (12 chars) — writeFileSync(join(dir, "credentials"), JSON.stringify({ api_key: "save…et (12 chars)" })); |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/lib/heygen.test.mjs` | 205 | save…et (12 chars) — writeFileSync(join(dir, "credentials"), JSON.stringify({ api_key: "save…et (12 chars)" })); |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/lib/heygen.test.mjs` | 223 | save…et (12 chars) — writeFileSync(join(dir, "credentials"), JSON.stringify({ api_key: "save…et (12 chars)" })); |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/lib/heygen.test.mjs` | 240 | save…et (12 chars) — writeFileSync(join(root, "cred", "credentials"), JSON.stringify({ api_key: "save…et (12 chars)" })); |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/lib/heygen.test.mjs` | 336 | save…et (12 chars) — writeFileSync(join(dir, "credentials"), JSON.stringify({ api_key: "save…et (12 chars)" })); |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/lib/heygen.test.mjs` | 433 | othe…et (12 chars) — api_key: "othe…et (12 chars)", |
| secret | generic_secret_assignment | `library/claude/media-use/audio/scripts/lib/heygen.test.mjs` | 1291 | at_s…de (12 chars) — access_token: "at_s…de (12 chars)", |
| personal | unix_user_path | `library/claude/media-use/audio/scripts/lib/python.test.mjs` | 66 | …u… — const VENV = "*******/.venvs/hf/bin/python"; |
| personal | email_address | `library/claude/offensive-osint/references/breach-and-credentials.md` | 22 | al…@target.com — curl -sk -m 30 "https://cavalier.hudsonrock.com/api/json/v2/osint-tools/search-by-email?email=alic…om (16 chars)" \| jq . |
| secret | private_key_block | `library/claude/offensive-osint/references/helpers-and-automation.md` | 132 | ----…-- (31 chars) — ("RSA_PRIVKEY",          SEV_CRITICAL, "private_key", r"----…-- (31 chars)"), |
| secret | private_key_block | `library/claude/offensive-osint/references/helpers-and-automation.md` | 133 | ----…-- (30 chars) — ("EC_PRIVKEY",           SEV_CRITICAL, "private_key", r"----…-- (30 chars)"), |
| secret | private_key_block | `library/claude/offensive-osint/references/helpers-and-automation.md` | 134 | ----…-- (35 chars) — ("OPENSSH_PRIVKEY",      SEV_CRITICAL, "private_key", r"----…-- (35 chars)"), |
| secret | aws_access_key | `library/claude/offensive-osint/references/helpers-and-automation.md` | 92 | AKIA…LE (20 chars) — echo "AKIA…LE (20 chars)" \| python3 secret_scan.py |
| personal | email_address | `library/claude/offensive-osint/references/probes-and-wordlists.md` | 1036 | ad…@target.example — "https://api.domaintools.com/v1/reverse-whois/?terms=admi…le (20 chars)" |
| secret | private_key_block | `library/claude/offensive-osint/references/secret-patterns.md` | 35 | ----…-- (31 chars) — \| 25 \| RSA Private Key \| '----…-- (31 chars)' \| **CRITICAL** \| private_key \| |
| secret | private_key_block | `library/claude/offensive-osint/references/secret-patterns.md` | 36 | ----…-- (30 chars) — \| 26 \| EC Private Key \| '----…-- (30 chars)' \| **CRITICAL** \| private_key \| |
| secret | private_key_block | `library/claude/offensive-osint/references/secret-patterns.md` | 37 | ----…-- (35 chars) — \| 27 \| OpenSSH Private Key \| '----…-- (35 chars)' \| **CRITICAL** \| private_key \| |
| secret | private_key_block | `library/claude/offensive-osint/scripts/secret_scan.py` | 74 | ----…-- (31 chars) — ("RSA_PRIVKEY",          SEV_CRITICAL, "private_key", r"----…-- (31 chars)"), |
| secret | private_key_block | `library/claude/offensive-osint/scripts/secret_scan.py` | 75 | ----…-- (30 chars) — ("EC_PRIVKEY",           SEV_CRITICAL, "private_key", r"----…-- (30 chars)"), |
| secret | private_key_block | `library/claude/offensive-osint/scripts/secret_scan.py` | 76 | ----…-- (35 chars) — ("OPENSSH_PRIVKEY",      SEV_CRITICAL, "private_key", r"----…-- (35 chars)"), |
| secret | aws_access_key | `library/claude/offensive-osint/scripts/secret_scan.py` | 6 | AKIA…LE (20 chars) — echo "AKIA…LE (20 chars)" \| python3 secret_scan.py |
| personal | email_address | `library/claude/okta-attack/SKILL.md` | 94 | fi…@target.com — firs…om (29 chars) |
| personal | email_address | `library/claude/okta-attack/SKILL.md` | 95 | fi…@target.com — firs…om (29 chars) |
| personal | email_address | `library/claude/okta-attack/SKILL.md` | 96 | fl…@target.com — flas…om (20 chars) |
| personal | email_address | `library/claude/okta-attack/SKILL.md` | 97 | em…@target.com — empl…om (21 chars) |
| personal | email_address | `library/claude/okta-attack/SKILL.md` | 206 | ta…@attacker.com — "https://targ…om (23 chars)/" \ |
| personal | email_address | `library/claude/osint-methodology/SKILL.md` | 1495 | aw…@amazon.com — - AWS abuse: 'aws-…om (23 chars)'. For exposed AWS keys: also notify the account owner if discoverable via WHOIS/contact. |
| personal | email_address | `library/claude/osint-methodology/SKILL.md` | 1496 | go…@google.com — - GCP: 'goog…om (29 chars)'. |
| personal | email_address | `library/claude/redteam-report-template/SKILL.md` | 103 | vi…@target.com — Good: "An attacker reads any user's profile data. Demonstrated on test user 'vict…om (17 chars)' at 14:22 IST." |
| personal | email_address | `library/claude/vmware-vcenter-attack/SKILL.md` | 114 | ad…@vsphere.local — \| vCenter 6.x \| 'admi…al (27 chars)' \| '<set-during-install>' \| |
| personal | email_address | `library/claude/vmware-vcenter-attack/SKILL.md` | 121 | ad…@vsphere.local — ⚠ **Do not spray vCenter — 'admi…al (27 chars)' has VERY low lockout threshold** (often 3 attempts → 60s lockout, configurable to permanent). One attempt wit… |
| personal | email_address | `library/claude/vmware-vcenter-attack/SKILL.md` | 149 | ad…@vsphere.local — curl -sk -u 'admi…al (27 chars):<pw>' "https://$TARGET/mob/?moid=ServiceInstance&doPath=content" |
| personal | email_address | `library/claude/vmware-vcenter-attack/SKILL.md` | 223 | ad…@vsphere.local — - 'admi…al (27 chars)' auth failures |
| personal | email_address | `library/claude/vmware-vcenter-attack/SKILL.md` | 272 | ad…@vsphere.local — - **'hunt-saml'** — vCenter Workspace ONE / VMware Identity Manager publishes SAML SP metadata at '/SAAS/API/1.0/GET/metadata/idp.xml' and consumes assertion… |
| personal | email_address | `library/claude/vmware-vcenter-attack/SKILL.md` | 275 | ad…@vsphere.local — - **'m365-entra-attack'** — Some VMware deployments federate vCenter SSO to Entra. Chain primitive: vCenter SSO discovery → AuthURL points to 'login.microsof… |
| personal | unix_user_path | `library/claude/vmware-vcenter-attack/SKILL.md` | 286 | …vs… — - **Attack flow:** Unauth POST to '/ui/vropspluginui/rest/services/uploadova' with a tar/OVA containing a path-traversal entry. On Windows write 'webshell.js… |
| personal | unix_user_path | `library/skill-issue/writing/clipify/SKILL.md` | 269 | …..… — 'subtitles=' filter breaks there: MSYS rewrites '/tmp/...' to 'C:/Use….. (10 chars)' and |
