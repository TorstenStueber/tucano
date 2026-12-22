import { useState } from 'react';

import makeIpcCall from '../helpers/ipcCall';
import { playAudioDataUrl } from '../helpers/audioPlayback';

function SpeakerIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-4 w-4"
    >
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
    </svg>
  );
}

export default function AudioButton({
  wordId,
  slot,
  variant,
  ariaLabel,
  ipa,
  large,
}: {
  wordId: number;
  slot: string;
  variant: number;
  ariaLabel: string;
  ipa: string | undefined;
  large: boolean;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const label = ipa === undefined ? ariaLabel : `${ariaLabel} — IPA: ${ipa}`;

  const handlePlay = async () => {
    setError(undefined);
    setIsLoading(true);

    try {
      const clip = await makeIpcCall('getAudioClip', {
        wordId,
        slot,
        variant,
      });
      await playAudioDataUrl(clip.dataUrl);
    } catch (playError) {
      setError(
        playError instanceof Error ? playError.message : String(playError),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <span className="inline-flex items-center">
      <button
        type="button"
        aria-label={label}
        title={error ?? label}
        aria-busy={isLoading}
        className={`inline-flex shrink-0 items-center justify-center rounded text-slate-800 transition-colors hover:bg-slate-200 hover:text-slate-950 disabled:opacity-50 ${
          large ? 'h-7 w-7' : 'h-5 w-5'
        }`}
        disabled={isLoading}
        onClick={() => {
          handlePlay().catch(console.error);
        }}
      >
        {isLoading ? (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : (
          <SpeakerIcon />
        )}
      </button>
      {error !== undefined && (
        <span
          className="ml-0.5 text-xs font-bold text-red-700"
          title={error}
          aria-label={`Audio error: ${error}`}
        >
          !
        </span>
      )}
    </span>
  );
}
