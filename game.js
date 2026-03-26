import {
  loadEpisode,
  createInitialStats,
  applyStatChanges,
  pickConditionalNext,
  recordEndingDiscovered,
  getDiscoveredEndingCount,
} from "./engine.js";
import { initAudioOnGesture, playMessagePing, playChoiceTap } from "./audioCue.js";
import { drawEndingCard } from "./endingCanvas.js";

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export class Game {
  constructor(root) {
    this.root = root;
    this.data = null;
    this.stats = createInitialStats();
    this.currentNodeId = null;
    this.playing = false;
    this.choiceResolve = null;

    this.el = {
      chat: root.querySelector("#chat-scroll"),
      choicePanel: root.querySelector("#choice-panel"),
      choiceButtons: root.querySelector("#choice-buttons"),
      headerAvatar: root.querySelector("#header-avatar"),
      headerName: root.querySelector("#header-name"),
      endingOverlay: root.querySelector("#ending-overlay"),
      endingCanvas: root.querySelector("#ending-canvas"),
      playAgain: root.querySelector("#play-again"),
    };
  }

  async init() {
    document.addEventListener(
      "click",
      () => {
        initAudioOnGesture();
      },
      { once: true }
    );

    this.el.playAgain.addEventListener("click", () => this.restart());

    this.data = await loadEpisode("data/episode1.json");
    const { meta } = this.data;
    this.el.headerName.textContent = meta.exName;
    this.el.headerAvatar.src = meta.exAvatar;
    this.el.headerAvatar.alt = meta.exName;

    this.buildChatChrome();
    await this.enterNode(meta.startNode);
  }

  buildChatChrome() {
    const chat = this.el.chat;
    chat.innerHTML = "";
    const div = document.createElement("div");
    div.className = "date-divider";
    div.textContent = "Today";
    chat.appendChild(div);
  }

  getNode(id) {
    return this.data.nodes[id] || null;
  }

  async enterNode(nodeId) {
    this.currentNodeId = nodeId;
    const node = this.getNode(nodeId);
    if (!node) {
      console.error("Missing node", nodeId);
      return;
    }

    if (node.type === "message_sequence") {
      this.playing = true;
      this.setChoicesEnabled(false);
      await this.runSequence(node);
      this.playing = false;
      if (node.next) {
        await this.enterNode(node.next);
      }
      return;
    }

    if (node.type === "choice") {
      await this.showChoices(node);
      return;
    }

    if (node.type === "conditional") {
      const next = pickConditionalNext(node, this.stats);
      if (next) await this.enterNode(next);
      else console.error("conditional has no match", nodeId);
      return;
    }

    if (node.type === "ending") {
      await this.showEnding(node);
    }
  }

  async runSequence(node) {
    const exName = this.data.meta.exName;
    for (const msg of node.messages || []) {
      const isEx = msg.sender === "ex";
      const useTyping =
        isEx && (msg.typing === undefined ? true : Boolean(msg.typing));
      const delay = typeof msg.delay === "number" ? msg.delay : 600;

      if (useTyping) {
        const row = document.createElement("div");
        row.className = "typing-row";
        row.innerHTML =
          '<div class="typing-indicator" aria-hidden="true"><span></span><span></span><span></span></div>';
        this.el.chat.appendChild(row);
        this.scrollChat();
        await wait(delay);
        row.remove();
      } else {
        await wait(delay);
      }

      if (msg.image) {
        this.appendImageMessage(msg.sender, msg.image, exName);
      } else if (msg.text) {
        this.appendTextBubble(msg.sender, msg.text);
      }

      if (isEx) playMessagePing();
      this.scrollChat();
    }
  }

  appendTextBubble(sender, text) {
    const row = document.createElement("div");
    row.className = `message-row ${sender === "player" ? "player" : "ex"}`;
    const bubble = document.createElement("div");
    bubble.className = `bubble bubble-${sender === "player" ? "player" : "ex"}`;
    bubble.textContent = text;
    row.appendChild(bubble);
    this.el.chat.appendChild(row);
  }

  appendImageMessage(sender, src, exName) {
    const row = document.createElement("div");
    row.className = `message-row ${sender === "player" ? "player" : "ex"}`;
    const cap = document.createElement("div");
    cap.className = "image-caption";
    cap.textContent =
      sender === "player" ? "You sent a photo" : `${exName} sent a photo`;
    const wrap = document.createElement("div");
    wrap.className = "image-bubble";
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.loading = "eager";
    wrap.appendChild(img);
    row.appendChild(cap);
    row.appendChild(wrap);
    this.el.chat.appendChild(row);
  }

  scrollChat() {
    const el = this.el.chat;
    el.scrollTop = el.scrollHeight;
  }

  showChoices(node) {
    return new Promise((resolve) => {
      this.choiceResolve = resolve;
      const panel = this.el.choicePanel;
      const host = this.el.choiceButtons;
      host.innerHTML = "";
      panel.hidden = false;

      for (const opt of node.options || []) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = opt.text;
        btn.addEventListener("click", () => this.onPickOption(opt));
        host.appendChild(btn);
      }
      this.scrollChat();
    });
  }

  onPickOption(opt) {
    this.el.choiceButtons.querySelectorAll(".choice-btn").forEach((b) => {
      b.disabled = true;
    });
    playChoiceTap();
    applyStatChanges(this.stats, opt.stat_changes);
    this.el.choicePanel.hidden = true;
    if (this.choiceResolve) {
      this.choiceResolve();
      this.choiceResolve = null;
    }
    const next = opt.next;
    if (next) {
      queueMicrotask(() => this.enterNode(next));
    }
  }

  setChoicesEnabled(on) {
    this.el.choiceButtons.querySelectorAll(".choice-btn").forEach((b) => {
      b.disabled = !on;
    });
  }

  async showEnding(node) {
    const endingId = node.endingId || this.currentNodeId;
    recordEndingDiscovered(endingId);

    const total = this.data.meta.totalEndings || 4;
    const discovered = getDiscoveredEndingCount();

    const ending = {
      title: node.title,
      description: node.description,
      image: node.image,
      fakePlayerPercent: node.fakePlayerPercent,
    };

    await wait(500);
    this.el.endingOverlay.hidden = false;
    drawEndingCard(this.el.endingCanvas, {
      ending,
      stats: { ...this.stats },
      totalEndings: total,
      discoveredCount: discovered,
    });
  }

  restart() {
    this.el.endingOverlay.hidden = true;
    this.stats = createInitialStats();
    this.buildChatChrome();
    this.el.choicePanel.hidden = true;
    this.el.choiceButtons.innerHTML = "";
    this.enterNode(this.data.meta.startNode);
  }
}
