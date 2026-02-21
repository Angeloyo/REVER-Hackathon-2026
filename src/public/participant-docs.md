# REVER Hackathon API

Base URL: `https://rever-hackathon.vercel.app`

## Submit an answer

```
POST /api/submit
Content-Type: application/json
```

```json
{
  "team": <your_team_number>,
  "challenge_code": "<challenge_code>",
  "value": <your_answer>
}
```

- `team` — your team number (integer)
- `challenge_code` — provided with each challenge
- `value` — your answer (can be a number, string, or object depending on the challenge)

### Response

```json
{
  "submission_id": "...",
  "is_correct": true,
  "message": "Correct! Phase completed."
}
```

If wrong: `"is_correct": false`

### Errors

| Status | Meaning |
|--------|---------|
| 400 | Missing fields / no active phase / already passed |
| 403 | Team is eliminated |
| 404 | Team not found |

## Example (curl)

```bash
curl -X POST https://rever-hackathon.vercel.app/api/submit \
  -H "Content-Type: application/json" \
  -d '{"team": 5, "challenge_code": "phase_one_button", "value": 42}'
```
