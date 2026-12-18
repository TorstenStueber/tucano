import { FormEvent, useEffect, useState } from 'react';

import { useSettingsContext } from '../../contexts/settings';
import { useUsageContext } from '../../contexts/usage';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function Settings() {
  const { settings, setDataDirectory, chooseDataDirectory } =
    useSettingsContext();
  const { error: usageError } = useUsageContext();

  const [directory, setDirectory] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (settings !== undefined) {
      setDirectory(settings.dataDirectory ?? '');
    }
  }, [settings]);

  const handleChooseDirectory = async () => {
    setError(undefined);
    setMessage(undefined);

    try {
      const selected = await chooseDataDirectory();
      if (selected !== undefined) {
        setDirectory(selected);
      }
    } catch (chooseError) {
      setError(getErrorMessage(chooseError));
    }
  };

  const handleSave = async () => {
    setError(undefined);
    setMessage(undefined);

    if (directory.trim().length === 0) {
      setError('Choose a data directory first.');
      return;
    }

    setIsSaving(true);
    try {
      await setDataDirectory(directory);
      setMessage('Settings saved.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSave().catch(console.error);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 pb-8 pt-16">
      <div className="w-full max-w-3xl rounded-md bg-slate-300 bg-opacity-80 p-6 shadow-xl">
        <h1 className="text-xl font-semibold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure persistent user data.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div className="rounded-md bg-slate-100/80 p-4">
            <div className="text-sm font-semibold text-slate-800">
              Data directory
            </div>
            <p id="data-directory-help" className="mt-1 text-sm text-slate-600">
              Usage annotations are stored in <code>usage.json</code> inside
              this directory, and pre-generated audio clips are stored in{' '}
              <code>audio/</code>. Choose the data directory in your Tucano Git
              repository to keep them checked in.
            </p>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                id="data-directory-input"
                aria-label="Data directory"
                aria-describedby="data-directory-help"
                spellCheck="false"
                className="min-w-0 flex-1 rounded-md border border-slate-400 bg-white px-3 py-2 text-sm shadow-inner focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500/40 disabled:opacity-60"
                value={directory}
                disabled={settings === undefined}
                placeholder="/path/to/tucano/data"
                onChange={(changeEvent) => {
                  setDirectory(changeEvent.target.value);
                  setMessage(undefined);
                  setError(undefined);
                }}
              />
              <button
                type="button"
                className="rounded-md bg-slate-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-600 disabled:opacity-60"
                disabled={settings === undefined}
                onClick={() => {
                  handleChooseDirectory().catch(console.error);
                }}
              >
                Choose folder…
              </button>
            </div>

            <div className="mt-3 text-xs text-slate-600">
              File: <code>usage.json</code>
            </div>

            {usageError !== undefined && (
              <div className="mt-3 rounded-md bg-red-100 px-3 py-2 text-sm text-red-900">
                {usageError}
              </div>
            )}
          </div>

          {error !== undefined && (
            <div className="rounded-md bg-red-100 px-3 py-2 text-sm text-red-900">
              {error}
            </div>
          )}
          {message !== undefined && (
            <div className="rounded-md bg-emerald-100 px-3 py-2 text-sm text-emerald-900">
              {message}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-md bg-slate-700 px-5 py-2 text-sm font-semibold text-white shadow-md transition-colors hover:bg-slate-600 disabled:opacity-60"
              disabled={isSaving || settings === undefined}
            >
              {isSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
