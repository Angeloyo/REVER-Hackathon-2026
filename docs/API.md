# API Documentation

Base URL: `https://rever-hackathon.vercel.app` (or `http://localhost:3000` for local dev)

## Public Endpoints

### `GET /api/leaderboard`

Returns current state of the hackathon: teams, phases, and submission status. Used by the projected leaderboard (polls every 3s).

**Response:**
```json
{
  "activePhase": { "id": 1, "name": "UI", "active": true, "started_at": "...", "ended_at": null },
  "phases": [
    { "id": 1, "name": "UI", "active": true, "started_at": "...", "ended_at": null },
    { "id": 2, "name": "Backend", "active": false, "started_at": null, "ended_at": null },
    { "id": 3, "name": "Data", "active": false, "started_at": null, "ended_at": null }
  ],
  "teams": [
    {
      "id": "uuid",
      "name": "Team Name",
      "eliminated": false,
      "phases": ["completed", "active", "pending"],
      "lastSubmission": "2026-02-19T13:00:00Z",
      "lastResult": "correct"
    }
  ]
}
```

Phase statuses per team: `"completed"` | `"active"` | `"pending"` | `"eliminated"`

---

### `GET /api/timer`

Returns the current timer state.

**Response:**
```json
{
  "remaining": 1234,
  "status": "running"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `remaining` | number \| null | Seconds remaining (null if no timer) |
| `status` | string | `"running"`, `"paused"`, or `"stopped"` |

---

### `POST /api/submit`

Participants submit answers here. CORS enabled.

**Request body:**
```json
{
  "team": 12,
  "challenge_code": "phase_one",
  "value": 329
}
```

| Field | Type | Description |
|-------|------|-------------|
| `team` | number | Team number (assigned at registration) |
| `challenge_code` | string | Identifier for the challenge |
| `value` | any | The answer (number, string, or object depending on phase) |

**Phase 2 example** (value is an object):
```json
{
  "team": 12,
  "challenge_code": "phase_two_label_data",
  "value": {
    "shipTo": {
      "name": "...",
      "phone_number": "...",
      "address": "...",
      "postal_code": "...",
      "city": "...",
      "country": "..."
    },
    "tracking_information": {
      "tracking_id": "..."
    }
  }
}
```

**Success response (200):**
```json
{
  "submission_id": "uuid",
  "is_correct": true,
  "message": "Correct! Phase completed."
}
```

**Error responses:**

| Status | Error | When |
|--------|-------|------|
| 400 | `"Missing required fields: team (number), challenge_code, value"` | Missing fields |
| 400 | `"No active phase right now"` | No phase is live |
| 400 | `"Already passed this challenge"` | Team already submitted a correct answer for this challenge_code |
| 403 | `"Team is eliminated"` | Team was eliminated |
| 404 | `"Team not found"` | Team number doesn't exist |

---

### `GET /api/process/{process_id}/label`

Returns a shipping label image (PNG) for the given process ID. Used by participants in phase 2.

**Response:** PNG image (`Content-Type: image/png`). CORS enabled.

Returns 404 if the process ID is invalid.

---

## Admin Endpoints

All admin endpoints require the header:
```
Authorization: Bearer <ADMIN_SECRET>
```

### `POST /api/admin/phases`

Start or end a phase. Ending a phase automatically eliminates teams that didn't pass.

**Request body:**
```json
{
  "phase_id": 1,
  "action": "start"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `phase_id` | number | Phase ID (1, 2, or 3) |
| `action` | string | `"start"` or `"end"` |

Starting a phase deactivates all other phases first. Ending a phase marks all teams without a correct submission as eliminated.

**Response:** `{ "ok": true }`

---

### `POST /api/admin/timer`

Control the countdown timer.

**Request body:**
```json
{ "action": "start" }
```

| Action | Description |
|--------|-------------|
| `"start"` | Start or resume the timer |
| `"pause"` | Pause the timer (preserves remaining time) |
| `"reset"` | Stop and reset the timer |
| `"set"` | Set duration (requires `duration_seconds` field) |

**Set example:**
```json
{ "action": "set", "duration_seconds": 1800 }
```

**Response:** `{ "ok": true }`

---

### `GET /api/admin/teams`

List all teams.

**Response:**
```json
{
  "teams": [
    { "id": "uuid", "name": "Team Name", "number": 1, "eliminated": false, "created_at": "..." }
  ]
}
```

---

### `POST /api/admin/teams`

Create a new team.

**Request body:**
```json
{ "name": "Team Name" }
```

**Response:**
```json
{ "team": { "id": "uuid", "name": "Team Name", "number": null, "eliminated": false, "created_at": "..." } }
```

Note: team `number` must be assigned manually in the DB after creation.

---

### `PATCH /api/admin/teams`

Update a team (revive, eliminate, rename).

**Request body:**
```json
{ "id": "uuid", "eliminated": false }
```

Any team column can be updated: `name`, `eliminated`, `number`.

**Response:** `{ "ok": true }`

---

### `DELETE /api/admin/teams`

Delete a team and all its submissions.

**Request body:**
```json
{ "id": "uuid" }
```

**Response:** `{ "ok": true }`

---

## Challenge Codes

| Phase | Challenge Code | Value Type | Team-specific? |
|-------|---------------|------------|----------------|
| 1 - UI | `phase_one_button` | number | Yes — each team has a unique answer |
| 2 - Label | `phase_two_label_data` | object (`{shipTo: {...}, tracking_information: {...}}`) | No — same for all |
| 3 - Data | `final_phase_first` | string | No — same for all |
| 3 - Data | `final_phase_second` | string | No — same for all |
| 3 - Data | `final_phase_third` | string | No — same for all |

Phase 3 has 3 separate challenges. Each is submitted independently. The leaderboard shows 3 boxes per team that light up green as each is completed.

---

## Pages

| URL | Description |
|-----|-------------|
| `/` | Leaderboard — projected at the event, auto-updates every 3s |
| `/admin` | Admin panel — manage teams, toggle phases, protected by password |

## Database

| Table | Purpose |
|-------|---------|
| `teams` | Team registry (name, number, eliminated status) |
| `phases` | The 3 phases (active toggle, timestamps) |
| `submissions` | Every answer submitted (team, phase, payload, correct/wrong) |
| `solutions` | Expected answers per challenge. `team_number` nullable: NULL = same for all teams, set = team-specific |
| `timer` | Single-row timer state (duration, started_at, paused_remaining) |
