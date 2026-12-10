const episodePlayers = document.querySelectorAll(".happy-time-episode audio");

for (const player of episodePlayers) {
  player.addEventListener("play", () => {
    for (const other of episodePlayers) {
      if (other !== player) other.pause();
    }
  });
}
