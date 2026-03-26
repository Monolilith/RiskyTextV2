# 🎮 Project: **Risky Text**

**Genre:** Snackable chat narrative
**Target:** Teens 13–17, TikTok/Reels users
**Session Length:** ~3 minutes
**Platform:** Mobile-first web (portrait locked)
**Tech:** HTML + CSS + JS, JSON-authored narrative

---

# 1. CORE GAME LOOP

## Player Loop

```
Open game
→ Receive provocative text from "Ex - DO NOT REPLY!!!"
→ Conversation unfolds
→ Make 6–8 choices
→ Hidden stats change
→ Branch near ending
→ Receive 1 of 6 endings
→ Ending card shown
→ Play Again
```

## Emotional Stat Axes

All stats start at **0**.

| Stat       | Meaning                    |
| ---------- | -------------------------- |
| Attraction | Romantic/sexual pull       |
| Control    | Player's emotional control |
| Compassion | Empathy toward ex          |
| Confidence | Self-esteem/assertiveness  |

### Stat adjective thresholds

| Value  | Label Example   |
| ------ | --------------- |
| ≤ -4   | "Stone Cold"    |
| -3 → 4 | No label        |
| ≥ 5    | "Literal Angel" |

These appear only on the ending card.

---

# 2. PROTOTYPE SCOPE

The **prototype** is a *single fully playable conversation* with:

* 1 intro image
* 3 branching points
* 2 endings

This allows us to validate:

* JSON parsing
* stat tracking
* typing delays
* image rendering
* ending card generation

## Prototype Deliverables

### Required Systems

* Chat message renderer
* Choice buttons (2–3)
* JSON narrative loader
* Hidden stat tracking
* Typing indicator
* Message delay system
* Ending screen
* Canvas card generation

### Prototype Narrative Size

| Element  | Count |
| -------- | ----- |
| Messages | ~15   |
| Choices  | 3     |
| Endings  | 2     |

---

# 3. V1 SCOPE

## V1 Narrative Content

| Element  | Count |
| -------- | ----- |
| Messages | ~30   |
| Choices  | 6–8   |
| Images   | 2–3   |
| Endings  | 6     |

## V1 Systems

| System                     | Status            |
| -------------------------- | ----------------- |
| Branching logic            | Required          |
| Variable threshold endings | Required          |
| Ending card generation     | Required          |
| Stat adjective labeling    | Required          |
| Typing indicator           | Required          |
| Sound effects              | Required          |
| Haptic feedback            | Optional fallback |

---

# 4. GAME STATE MODEL

This is the runtime state object agents will maintain.

```js
gameState = {
  currentNodeId: "intro_01",
  stats: {
    attraction: 0,
    control: 0,
    compassion: 0,
    confidence: 0
  },
  messageHistory: [],
  choiceHistory: [],
  imagesSeen: [],
  endingReached: false
}
```

---

# 5. DIALOGUE JSON SCHEMA

This is designed to be:

* human writable
* agent readable
* deterministic

## Root Structure

```json
{
  "meta": {
    "title": "Risky Text Episode 1",
    "version": "1.0"
  },
  "nodes": {}
}
```

---

## Node Types

### MESSAGE NODE

```json
"intro_01": {
  "type": "message_sequence",
  "messages": [
    {
      "sender": "ex",
      "text": "I miss you so much, gorgeous",
      "delay": 800
    },
    {
      "sender": "ex",
      "text": "And I bet you miss me too...",
      "delay": 1200
    }
  ],
  "next": "choice_01"
}
```

---

### IMAGE MESSAGE

```json
{
  "sender": "ex",
  "image": "ex_selfie_01.png",
  "delay": 1000
}
```

---

### CHOICE NODE

```json
"choice_01": {
  "type": "choice",
  "options": [
    {
      "id": "flirty_reply",
      "text": "I definitely miss that chest 😍",
      "stat_changes": {
        "attraction": 2,
        "confidence": -1
      },
      "next": "flirty_branch"
    },
    {
      "id": "who_dis",
      "text": "Um, who are you?",
      "stat_changes": {
        "control": 2,
        "confidence": 1
      },
      "next": "defensive_branch"
    }
  ]
}
```

---

### CONDITIONAL NODE (for endings)

```json
"ending_check": {
  "type": "conditional",
  "conditions": [
    {
      "if": {
        "confidence": { "gte": 3 }
      },
      "next": "ending_self_respect"
    },
    {
      "else": "ending_took_him_back"
    }
  ]
}
```

---

### ENDING NODE

```json
"ending_self_respect": {
  "type": "ending",
  "title": "Blocked Him 🔥",
  "description": "You finally chose peace over chaos.",
  "image": "ending_blocked.png"
}
```

---

# 6. MESSAGE RENDERING SPEC

Each message object supports:

```json
{
  "sender": "ex | player",
  "text": "string",
  "image": "optional",
  "delay": 1000,
  "typing": true
}
```

### Typing Behavior

If `typing: true`:

```
show typing indicator
wait delay
render message
play sound
```

---

# 7. ENDING CARD SPEC

Generated via Canvas API.

## Card Layout

```
[ Ending Image ]
[ Ending Title ]

"You got: Stone Cold Compassion"
"You got: High Confidence"

"Only 12% of players got this ending"

[ Progress ]
3 / 6 endings discovered

[ Play Again ]
```

---

## Ending Card Data Model

```js
endingResult = {
  title: "Blocked Him 🔥",
  description: "...",
  stats: gameState.stats,
  statLabels: {
    compassion: "Stone Cold",
    confidence: "Unshakeable"
  }
}
```

---

# 8. FILE STRUCTURE

Designed for GitHub Pages simplicity.

```
/index.html
/style.css
/app.js
/audio/
  ping.mp3
/data/
  episode1.json
/images/
  characters/
  endings/
```

---

# 9. SYSTEM ARCHITECTURE

## Core Engine Modules

### DialogueEngine

Responsible for:

* loading JSON
* moving between nodes
* applying stat changes

### ChatRenderer

Responsible for:

* DOM message bubbles
* scrolling
* image display

### ChoiceRenderer

Responsible for:

* buttons
* disabling during typing

### EndingRenderer

Responsible for:

* generating canvas card
* showing replay button

---

# 10. PROTOTYPE → V1 MILESTONES

## Milestone 1 – Static Chat UI

Goal:

* Visual match to mockup
* Hardcoded messages

## Milestone 2 – JSON Dialogue Playback

Goal:

* Engine reads message_sequence nodes

## Milestone 3 – Choice System

Goal:

* Choices affect stat variables

## Milestone 4 – Branching + Conditional Endings

Goal:

* Multiple endings reachable

## Milestone 5 – Image + Typing + Sound

Goal:

* Realism layer added

## Milestone 6 – Ending Card Canvas

Goal:

* Shareable visual output

## Milestone 7 – Content Expansion to 30 Messages + 6 Endings

Goal:

* V1 complete narrative

---

# 11. VIRALITY & RETENTION DESIGN

## Built-in replay hooks

After ending:

```
"You were close to another ending..."
"Try being more compassionate next time."
```

## Screenshot Bait Moments

Script should include:

* dramatic accusations
* flirty lines
* awkward double texts
* unexpected vulnerability

These are surfaced via:

```
Pause after message
No immediate choice
```

---

# 12. AI-AGENT FRIENDLY IMPLEMENTATION RULES

To ensure agentic coding works reliably:

### Deterministic Node Navigation

Every node must contain:

```
"type"
"next" OR "options"
```

### No dynamic code in JSON

JSON must never contain:

* JS expressions
* inline conditions
* functions

Only declarative logic.

---

# 13. DEFINITION OF DONE (V1)

The game is V1-complete when:

* A full conversation plays from start to finish
* 6 endings are reachable
* Ending card renders correctly
* Game runs on GitHub Pages mobile browser
* Session length is ~3 minutes