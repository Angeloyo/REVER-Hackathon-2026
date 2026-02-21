# Test Flow — Impersonating Test Team (number 0)

## Prerequisites

- Open leaderboard: `$BASE_URL/`
- Open admin: `$BASE_URL/admin`
- Start Phase 1 from admin UI, set timer and start it

Run commands one by one, not all at once! Admin actions (start/end phases, timer, revive) are done from the UI.

---

## Phase 1

### Submit WRONG answer (should see red flash on leaderboard)

```bash
curl -s -X POST "$BASE_URL/api/submit" \
  -H "Content-Type: application/json" \
  -d '{"team": 0, "challenge_code": "phase_one_button", "value": 123}'
```

Expected: `{"submission_id": "...", "is_correct": false, "message": "Wrong answer. Try again."}`

### Submit CORRECT answer (should see green)

```bash
curl -s -X POST "$BASE_URL/api/submit" \
  -H "Content-Type: application/json" \
  -d '{"team": 0, "challenge_code": "phase_one_button", "value": 999}'
```

Expected: `{"submission_id": "...", "is_correct": true, "message": "Correct! Phase completed."}`

### Try submitting again (should be blocked)

```bash
curl -s -X POST "$BASE_URL/api/submit" \
  -H "Content-Type: application/json" \
  -d '{"team": 0, "challenge_code": "phase_one_button", "value": 999}'
```

Expected: `{"error": "Already passed this challenge"}`

> End Phase 1 from admin UI — teams without correct answer get eliminated
> Revive all from admin UI
> Start Phase 2 from admin UI

---

## Phase 2

### Fetch the label (this is what participants do)

```bash
curl -s -o ./test-label.png "$BASE_URL/api/process/retp_2xMRpxelTNqglWuT3lEBQuOw8si/label"
```

Try invalid process_id (should 404):

```bash
curl -s -o /dev/null -w "HTTP %{http_code}" "$BASE_URL/api/process/invalid_id/label"
```

### Submit WRONG answer

```bash
curl -s -X POST "$BASE_URL/api/submit" \
  -H "Content-Type: application/json" \
  -d '{
    "team": 0,
    "challenge_code": "phase_two_label_data",
    "value": {
      "shipTo": {
        "name": "WRONG",
        "phone_number": "000",
        "address": "WRONG",
        "postal_code": "00000",
        "city": "WRONG",
        "country": "WRONG"
      },
      "tracking_information": {
        "tracking_id": "WRONG"
      }
    }
  }'
```

Expected: `is_correct: false`

### Submit CORRECT answer

```bash
curl -s -X POST "$BASE_URL/api/submit" \
  -H "Content-Type: application/json" \
  -d '{
    "team": 0,
    "challenge_code": "phase_two_label_data",
    "value": {
      "shipTo": {
        "name": "REVER",
        "phone_number": "34689812283",
        "address": "FRANCESC MACIA 3",
        "postal_code": "08080",
        "city": "BARCELONA",
        "country": "SPAIN"
      },
      "tracking_information": {
        "tracking_id": "1Z7631W89123330491"
      }
    }
  }'
```

Expected: `is_correct: true`

> End Phase 2 from admin UI
> Revive all from admin UI
> Start Phase 3 from admin UI

---

## Phase 3 — 3 challenges (bars light up one by one)

### Challenge 1

```bash
curl -s -X POST "$BASE_URL/api/submit" \
  -H "Content-Type: application/json" \
  -d '{"team": 0, "challenge_code": "final_phase_first", "value": "return_reason_59"}'
```

First bar lights up green.

### Challenge 2

```bash
curl -s -X POST "$BASE_URL/api/submit" \
  -H "Content-Type: application/json" \
  -d '{"team": 0, "challenge_code": "final_phase_second", "value": "ecommerce_4"}'
```

Second bar lights up green.

### Challenge 3

```bash
curl -s -X POST "$BASE_URL/api/submit" \
  -H "Content-Type: application/json" \
  -d '{"team": 0, "challenge_code": "final_phase_third", "value": "2458956"}'
```

Third bar lights up green — all 3 done!

---

## Cleanup

Via admin UI reset, or directly in the database:

```sql
DELETE FROM submissions;
UPDATE phases SET active = false, started_at = NULL, ended_at = NULL;
UPDATE teams SET eliminated = false;
```
