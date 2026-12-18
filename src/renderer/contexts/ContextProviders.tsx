import { PropsWithChildren } from 'react';
import { UnitProvider } from './unit';
import { RankingsProvider } from './rankings';
import { BackgroundImageProvider } from './backgroundImage';
import { SettingsProvider } from './settings';
import { UsageProvider } from './usage';

const providers = [
  UnitProvider,
  RankingsProvider,
  BackgroundImageProvider,
  SettingsProvider,
  UsageProvider,
];

export default function ContextProviders(props: PropsWithChildren) {
  const { children } = props;

  return (
    <>
      {providers.reduceRight((acc, Provider) => {
        return <Provider>{acc}</Provider>;
      }, children)}
    </>
  );
}
