import { IpcMessages } from '../../shared/icpMessages';

export default async function makeIpcCall<S extends keyof IpcMessages>(
  tag: S,
  ...args: IpcMessages[S]['input']
): Promise<IpcMessages[S]['output']> {
  return window.electron.invoke(tag, args);
}
