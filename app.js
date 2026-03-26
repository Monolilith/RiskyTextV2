import { Game } from "./game.js";

const game = new Game(document.body);
game.init().catch((err) => {
  console.error(err);
  const chat = document.querySelector("#chat-scroll");
  if (chat) {
    chat.textContent = "Could not load the story. Check the console.";
  }
});
