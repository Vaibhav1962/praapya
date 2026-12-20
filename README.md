# Praapya (प्राप्य)

**Paste the airline's cancellation message and see what India's DGCA rules say you can ask for, with the clause behind every line, then send a checked claim letter yourself.**

- One-page write-up: [WRITEUP.md](WRITEUP.md). Feedback and problems: [GitHub Issues](https://github.com/Vaibhav1962/Praapya/issues).
- Live site: <https://praapya.amplify.app>
- Demo video: <https://www.youtube.com/watch?v=zY40tCJci8w>
- Built solo for Winter Hacks 2026 (17 to 20 December 2026).

Praapya checks Indian airline rules. It isn't legal advice.

## The problem

When a flight in India is cancelled, the passenger gets a short message and a queue at the counter. In December 2025, more than 10.4 lakh passengers were affected by flight cancellations (DGCA data, reported by PTI: [ETV Bharat, 4 February 2026](https://www.etvbharat.com/en/bharat/indigo-flight-cancellations-impacted-over-9-lakh-passengers-in-december-says-dgca-data-enn26020406427)). The rules for this exist: DGCA's CAR Section 3, Series M, Part IV sets out refunds, alternate flights, meals, hotels and cash in some cases. Almost nobody reads them at the counter, the airline's message does not say what they give, and many people read Hindi or Hinglish more easily than English. Praapya puts the rules in the passenger's hand, in their language, at that moment.

## What it does

1. **Paste or screenshot.** Paste the airline's message (English, Hinglish or Hindi), or upload a screenshot, which is read on the device by Tesseract.js and never uploaded.
2. **Underlined facts you can fix.** The message is shown with the facts it was read from underlined (flight, route, time, the reason the airline gave). Each one has an Edit control.
3. **One question.** The only thing the message cannot tell is asked: did you give the airline your phone number or email? Whether the rules give cash depends on it.
4. **The pass.** A boarding-pass-style result: what the rules say you can ask for, the condition on each line in plain words, and the clause number behind it. "Show rule" opens the clause's own wording.
5. **The message to say, with Hindi audio.** The result carries the whole message to show or read to the airline staff, in English or Hindi, each ask with its DGCA clause quoted in full and linked to the PDF. A round speaker button speaks it in Hindi.
6. **A checked claim letter you send yourself.** The letter is built from the facts and the rules, and a checker verifies every number and clause it cites. "Open in Gmail" opens a draft in the passenger's own email app, or they copy it. Praapya sends nothing.
7. **The airline-reply reader.** Paste the airline's reply and it is sorted (voucher offered, refund only, rejection, documents asked for, cause outside the airline's control). Each finding quotes the airline's own words and says what the rules say about it.
8. **The follow-up ladder.** When the passenger says they sent the letter, a follow-up starts with reminders at each step: airline customer care, then the nodal officer, then the appellate authority, then AirSewa, then the consumer commission. The 15-day gaps are reminders, not deadlines in the CAR.

| Home | The pass |
|---|---|
| ![Home](docs-public/home.png) | ![The pass](docs-public/result.png) |

| The message to say, with each clause quoted |
|---|
| ![The message card](docs-public/message-card.png) |

Also in the app: **Replay a real day** (two reported disruption days reconstructed with invented passengers, each with its sources), **How it decides** (the rules, the clause list and when DGCA's PDF was last checked) and a privacy screen. Everything is in English and Hindi.

## How it decides

- **A TypeScript rules engine, in the browser.** `rules/engine.ts` applies the rules in `data/car-m-iv.json` to the confirmed facts. The decision never leaves the device.
- **34 clauses, verified word for word.** The file holds the exact text of CAR Section 3, Series M, Part IV (Rev. 4, 25 January 2023). `npm run verify-clauses` downloads DGCA's PDF, checks its SHA-256, extracts the text and fails unless every clause is found in it word for word. All 34 passed on 19 December 2026. That checks the text; the structured reading of it (`rules` and `cause_phrases`) is Praapya's own, not legal advice.
- **Conditional answers.** Where the rules do not settle something, such as whether the reason was in the airline's control, the pass says what depends on it ("If the reason is the airline's") instead of picking an answer.
- **The letter checker.** `checker/check.ts` compares every amount, date and clause number in a letter with the rules and the facts; a letter that fails is not offered.
- **No AI model is in the decision path.** The message is read by fixed patterns, the decision is made by the rules engine, and the letter is a standard letter filled in from the facts.
- **Scope.** A flight with at least one end in India, on any airline (Praapya's reading of CAR 1.1, 1.2 and 1.7). Foreign carriers may pay under their own country's rules (CAR 3.6.1), and a flight with neither end in India gets a notice and no amount. See `design/scope.md`.
- **Not legal advice.** Praapya says what the rules say you can ask for. It does not say what you will get.

## Architecture

The decision is made in the browser. AWS runs the Hindi voice, the follow-up and the daily rules check. All of it is in AWS CDK (`infra/lib/backend-stack.ts`, code in `backend/`). The dashed lines are used only where the page is built with the function addresses (`VITE_*_URL`); without them the page works alone.

```mermaid
flowchart LR
  subgraph Browser["The passenger's browser (the engine runs here)"]
    P["Paste or screenshot"] --> C["Confirm facts"] --> E["Rules engine<br/>data/car-m-iv.json"] --> R["Result with the message<br/>to say, claim letter"]
  end
  R -- "opens" --> M["Passenger's own<br/>email app"]
  R -. "Hindi lines, on the speaker button" .-> A["Lambda: Audio"] --> PO["Amazon Polly<br/>Aditi, hi-IN"]
  R -. "weather evidence" .-> MT["Lambda: Metar"]
  R -. "airline code and step,<br/>when she says she sent it" .-> CL["Lambda: ClaimCreate,<br/>ClaimRead"] --> DB[("DynamoDB<br/>Claims, 180 days")]
  R -. "start and replies" .-> LS["Lambda: LadderStart,<br/>LadderEvent"] --> SF["Step Functions<br/>PraapyaLadder"] --> LST["Lambda: ladder-step"] --> DB
  EB["EventBridge Scheduler<br/>daily 08:00 IST"] --> W["Lambda: rule-watch"] --> WT[("DynamoDB<br/>RuleWatch")]
  RS["Lambda: RuleStatus"] --> WT
  R -. "How it decides page" .-> RS
  A & MT & CL & LS & SF & W --> CW["CloudWatch logs<br/>and dashboard"]
  AM["Amplify Hosting<br/>(Git builds)"] -. "serves the site" .-> Browser
```

| Service | What it does here |
|---|---|
| **AWS Amplify Hosting** | Builds the site from Git (`amplify.yml`) and serves it. |
| **AWS Lambda** (9 functions, Node.js 24, `backend/`) | **Seven behind function URLs:** `audio` (speaks the Hindi lines), `metar` (an airport's weather report, as evidence only), `claim-create` and `claim-read` (the follow-up record), `ladder-start` and `ladder-event` (start the follow-up and move it on), `rule-status` (reads the daily check's result). **Two internal:** `ladder-step` (runs one step of the ladder) and `rule-watch` (the daily DGCA check). |
| **Amazon Polly** | Speaks the Hindi lines: voice Aditi, hi-IN. The browser's own voice is the fallback. |
| **AWS Step Functions** | The follow-up ladder: task-token waits, 15 days between steps (seconds when deployed in demo mode). |
| **Amazon DynamoDB** | `Claims`: the follow-up record (airline code, step, dates, no personal details), deleted by TTL after 180 days. `RuleWatch`: the result of the daily PDF check. Both on-demand. |
| **Amazon EventBridge Scheduler** | Runs `rule-watch` daily at 08:00 IST (02:30 UTC). It fetches DGCA's PDF and compares its SHA-256 with the one the rules were written from. |
| **Amazon CloudWatch** | Log groups for every function and the ladder, and a dashboard named Praapya. |
| **AWS IAM** | One least-privilege role per function; the scheduler's role may invoke `rule-watch` and nothing else. |
| **AWS CDK** | The whole backend as code (`infra/`). |

## Tech stack

TypeScript throughout. React 19 and Vite for the app, with react-router and plain CSS (design tokens in `web/src/tokens.css`). Tesseract.js for reading screenshots on the device. Vitest for tests, plus a rendered design audit in headless Chromium. AWS CDK for the infrastructure and the AWS SDK for JavaScript v3 in the functions.

## Privacy

- **On the device:** the pasted message, any screenshot, the facts, the name typed for the letter and the letter itself. The decision is made in the browser and none of these are sent anywhere.
- **What reaches AWS:** (1) the Hindi lines of the message card, sent to the `audio` function only when the speaker button is pressed; (2) when the passenger says they sent the letter, the airline's two-letter code and the ladder step; the follow-up record holds a random 22-character id, the airline code, the step and dates, and no name, contact details, flight or message; (3) an airport's code, when a weather report is shown as evidence.
- **Retention:** the follow-up record is deleted by DynamoDB TTL after 180 days. The browser entry is kept 7 days after the last change, or 60 days for a claim being followed. "Clear my data" removes it at any time.

### What is kept on the device

One entry in the browser's `localStorage`, key `praapya.claim.v3`, written by `web/src/lib/store.ts` (`tests/stored-data.test.ts` holds this list to what is really written). It is kept 7 days after the last change; **a claim being followed** (the customer-care letter was marked sent, and it is not a sample) is kept **60 days** after the last change, because its steps are 15 days apart. "Clear my data" removes it at any time.

| Field | What it holds |
|---|---|
| `form` | `event`, `airline`, `flightNumber`, `from`, `to`, `dep`, `arr`, `told`, `reason` (the words the airline gave), `contact`, `fare` (only if typed), `delayed`, `checkedIn`, `domestic`, `oversold`, `alt`, `altAt`: the confirm form |
| `sources` | for each form field, whether it came from the message or was typed |
| `ladder` | `sent`: the date each letter was marked sent. `caseId`: the Case ID, only if typed (the airline's complaint reference, not a booking reference). `reply`: the date and the outcome word (`paid`, `refused` or `more_info`), not the reply's text |
| `serverClaimId` | the random 22-character key of the follow-up record on AWS (empty if none) |
| `sample` | which sample was used, or null |
| `parsed` | only `looksLikeFlightMessage` (true or false): nothing read from the message is in it |
| `savedAt` | when it was last changed |

**There is no name, phone number, email address or PNR in it.** No field is for them; the name typed for a letter is held in memory while the page is open and is not written (it was, before 19 Dec 2026; entries written then are cleaned on load); and the free-text fields that are kept (`reason`, `flightNumber`, `fare`, `caseId`) are emptied when they hold something that looks like an email address or a phone number. A booking reference has no fixed shape, so it cannot be detected by pattern: nothing in the page asks for one, the message parser does not read one, and the pasted message itself is never stored. If a passenger types a PNR into the Case ID or the reason box, it would be kept.

Also kept: the language choice (`praapya.lang`, until cleared) and, for the visit only (`sessionStorage`), whether the opening animation has played.

## Repository layout

| Folder | What is in it |
|---|---|
| `web/` | The app: React screens, components, strings (English and Hindi), styles and the build config. |
| `rules/` | The rules engine (TypeScript, no dependencies). |
| `data/` | The DGCA clause file `car-m-iv.json`, the airline directory, airport codes, samples and the replay days. |
| `checker/` | The letter checker. |
| `audio/` | The Polly request builder. |
| `backend/` | The Lambda function code. |
| `infra/` | The AWS CDK stack. |
| `tests/` | Vitest tests for the engine, parser, letters, checker, functions, wording and the built pages. |
| `fieldtest/` | Real-style airline messages run through the parser and engine, with what each got wrong. |
| `scripts/` | Clause verification, the design audit, screenshots and the Gmail check. |
| `design/` | Design notes: scope, the ladder, the rule watcher, metrics, the hosted checklist. |
| `docs-public/` | The screenshots in this README. |

## Run it locally

Node 22.12 or newer.

```sh
npm run setup   # clean install of the root, web and infra folders from the lockfiles
npm run dev     # the app at http://localhost:5173
```

`npm run build` and `npm run preview` build and serve the production version. Without the function addresses the app works on its own (the speaker button then uses the browser's voice if it has a Hindi one).

## Run the tests

```sh
npm test                 # the whole suite
npm run typecheck
npm run verify-clauses   # every clause against DGCA's PDF (needs pdftotext from poppler)
npm run audit            # the rendered design audit in headless Chromium (about 15 minutes)
```

On Windows, run tests from a terminal whose path starts with an uppercase drive letter.

## Deploy

- **Backend:** `cd infra && npm run deploy` (AWS CDK; your AWS credentials come from your own environment). The stack's outputs are the function addresses.
- **Site:** Amplify Hosting builds from Git using `amplify.yml`. Set these environment variable names in the Amplify console to the function addresses from the stack outputs: `VITE_AUDIO_URL`, `VITE_METAR_URL`, `VITE_CLAIM_CREATE_URL`, `VITE_CLAIM_READ_URL`, `VITE_LADDER_START_URL`, `VITE_LADDER_EVENT_URL`, `VITE_RULE_STATUS_URL`. Optional: `PRAAPYA_SITE_ORIGIN` (the site's own address). `design/hosted-checklist.md` has the checklist.
- **Demo timing:** deploy with `PRAAPYA_LADDER_DEMO=1` and the ladder's waits are seconds, not days, so a whole follow-up can be shown live. Leave it unset for the real 15-day gaps.
- Never commit `.env` files or stack output files; `.gitignore` covers them.

## Try it yourself

Both messages below are **invented for testing, not real messages**.

**A cancellation.** On the home page, "Try it with a sample message" fills one in, or paste this (use tomorrow's date):

```text
Subject: IndiGo flight 6E 2417 DEL-BOM cancelled
Dear Passenger,
Your IndiGo flight 6E 2417 from Delhi (DEL) to Mumbai (BOM) has been cancelled due to operational reasons.
Departure: <tomorrow>, 06:40 AM
Arrival: <tomorrow>, 08:55 AM
Route: DEL to BOM
PNR: XK7M2Q
You can rebook or request a refund at goindigo.in/manage.
Team IndiGo
```

Answer the contact question and the pass shows a refund and up to ₹10,000 if the reason is the airline's.

**A voucher reply.** After the letter step, open "I got a reply" and paste:

```text
Dear Customer, regarding your cancelled flight 6E 2417, we have issued a travel credit voucher of Rs 6,500 to your email. The voucher is valid for 12 months.
```

The reader flags it as a voucher offer and shows what the rules say about taking a voucher instead of a refund.

## Limitations and what's next

- **Pattern-based reading and a standard letter, for now.** The message is read by fixed patterns, so an unusual message may need corrections on the confirm screen. The letter is one standard letter filled in from the facts.
- **Amazon Bedrock was planned** for reading messy messages and personalising the letter, with the checker verifying every number the model wrote. Model access did not come through during the event, so it is not built. The design keeps the model out of the decision either way.
- **Hindi text** has not yet been read by a Hindi speaker; the app says so.
- **Airline directory:** only IndiGo, Air India and, in part, Akasa Air have sourced contact addresses; for others the letter has an empty To line and the page says so.
- **Other countries' rules** are not covered. A flight with neither end in India gets a notice.

## Source and licence

- The rules: DGCA CAR Section 3, Series M, Part IV, Rev. 4, 25 January 2023 ([PDF](https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=we1PSlOuQhYdHcwKKrm7ew%3D%3D)).
- **Licence:** this repository does not yet carry a licence file, so all rights are reserved by default. Third-party components keep their own licences, listed below.

## Credits and licences

- [Tesseract.js](https://github.com/naptha/tesseract.js) 7.0.0 and tesseract.js-core: Apache License 2.0. The OCR engine inside the core is [Tesseract OCR](https://github.com/tesseract-ocr/tesseract), Apache License 2.0.
- Language data `eng.traineddata` and `hin.traineddata`, unmodified, from [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast): Apache License 2.0.
- Fonts, self-hosted through Fontsource: [Martel](https://fonts.google.com/specimen/Martel) by Dan Reynolds and [Mukta](https://fonts.google.com/specimen/Mukta) by Ek Type, both SIL Open Font License 1.1.
- React, React Router and Vite: MIT.
- AI tool used to build this project: Claude Code (Anthropic).
