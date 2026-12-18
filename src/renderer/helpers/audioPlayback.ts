let currentAudio: HTMLAudioElement | undefined;

export async function playAudioDataUrl(dataUrl: string): Promise<void> {
  currentAudio?.pause();

  const audio = new Audio(dataUrl);
  currentAudio = audio;
  audio.addEventListener('ended', () => {
    if (currentAudio === audio) {
      currentAudio = undefined;
    }
  });

  try {
    await audio.play();
  } catch (error) {
    if (currentAudio === audio) {
      currentAudio = undefined;
    }
    throw error;
  }
}
