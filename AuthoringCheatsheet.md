# Risky Text — JSON authoring cheat sheet

Episode file (e.g. `data/episode1.json`). **No JavaScript or expressions in JSON** — only data the engine reads.

---

## Root

```json
{
  "meta": { ... },
  "nodes": {
    "node_id": { "type": "...", ... }
  }
}
```

---

## `meta`

| Field | Required | Notes |
|--------|----------|--------|
| `title` | yes | Episode title (display / future use). |
| `version` | yes | String, your convention. |
| `startNode` | yes | ID of the first node to run. |
| `exName` | yes | Shown in header + “{name} sent a photo”. |
| `exAvatar` | yes | URL/path to image (e.g. `images/characters/ex.png`). |
| `totalEndings` | yes | **Count of distinct endings** in this episode (used on the ending card progress line). |

---

## Stats (hidden)

All start at **0**. Only these keys work in `stat_changes` and conditionals:

`attraction` · `control` · `compassion` · `confidence`

**Ending card labels** (configured in code, not JSON): value **≤ −4** → “low” label, **≥ 5** → “high” label; otherwise no label for that stat.

---

## Node types

Every node must have `"type"`. Navigation is either `"next"` on sequences, `"next` per choice option, or `conditional` rules.

### 1. `message_sequence`

Plays `messages` in order, then goes to `next`.

```json
"node_id": {
  "type": "message_sequence",
  "messages": [ /* see Message row below */ ],
  "next": "another_node_id"
}
```

**Choice UI:** The **choice button labels are not** drawn as chat bubbles. Put the lines the player “actually sends” in later sequences as `"sender": "player"` messages.

---

### 2. Message object (inside `messages[]`)

| Field | Required | Notes |
|--------|----------|--------|
| `sender` | yes | `"ex"` or `"player"`. |
| `text` | if no `image` | Message body. |
| `image` | if no `text` | Path/URL to image; shows caption (“Ex sent a photo” / “You sent a photo”). |
| `delay` | recommended | Milliseconds before this message appears (after typing, if any). |
| `typing` | optional | If **true** (default for **`ex`**): typing dots, then message. **`player`** default is no typing; set `"typing": false` explicitly when needed. |

---

### 3. `choice`

Shows 2–3 buttons. On pick: apply `stat_changes`, then go to `next` for that option (choice text is **not** shown in the thread).

```json
"node_id": {
  "type": "choice",
  "options": [
    {
      "id": "stable_id_for_you",
      "text": "What the player reads on the button",
      "stat_changes": { "confidence": 1, "control": -1 },
      "next": "following_node_id"
    }
  ]
}
```

`stat_changes` may omit keys or the whole object. Values are **numbers** (added to current stats).

---

### 4. `conditional`

**First matching rule wins.** Use one or more `{ "if": ..., "next": "..." }` entries, then **one** `{ "else": "node_id" }` as fallback.

`if` value is a **condition object** (see below).

```json
"node_id": {
  "type": "conditional",
  "conditions": [
    { "if": { "confidence": { "gte": 3 } }, "next": "ending_a" },
    { "if": { "all": [ { "attraction": { "gte": 2 } }, { "control": { "lte": 0 } } ] }, "next": "ending_b" },
    { "else": "ending_default" }
  ]
}
```

#### Condition objects

- **One stat:** `{ "statName": { "op": number } }`  
  **Operators:** `gte`, `lte`, `gt`, `lt`, `eq`.

- **AND (all must pass):** `{ "all": [ <condition>, <condition>, ... ] }`  
  Each inner value can be another one-stat object, or nested `all` / `any`.

- **OR (any passes):** `{ "any": [ <condition>, ... ] }`

- **Multiple stats on one object** (implicit AND):  
  `{ "confidence": { "gte": 2 }, "control": { "lte": 0 } }`  
  means both clauses must pass.

---

### 5. `ending`

Stops the story, shows overlay + canvas card, records discovery in **localStorage** (by `endingId`).

```json
"node_id": {
  "type": "ending",
  "endingId": "unique_snake_case",
  "title": "Short headline",
  "description": "1–3 sentences for the card.",
  "image": "images/endings/this_ending.png",
  "fakePlayerPercent": "Only 12% of players got this ending"
}
```

Use a **unique** `endingId` per ending. Set `meta.totalEndings` to how many endings exist in the file.

---

## Quick authoring checklist

1. Every node ID referenced in `next`, `options[].next`, `conditional` rules, and `meta.startNode` exists in `nodes`.  
2. Every path eventually hits an `ending` (no dead ends).  
3. `conditional` list ends with `else` if you need a guaranteed branch.  
4. Image paths are correct relative to the site root (same folder as `index.html` when deployed).  
5. After editing copy, run through once in the browser to check pacing (`delay` / `typing`).

---

*Engine reference: `engine.js`, `game.js`, sample story `data/episode1.json`.*
