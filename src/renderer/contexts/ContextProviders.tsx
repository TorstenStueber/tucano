import { PropsWithChildren } from 'react';
import { UnitProvider } from './unit';
import { RankingsProvider } from './rankings';
import { BackgroundImageProvider } from './backgroundImage';

const providers = [UnitProvider, RankingsProvider, BackgroundImageProvider];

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
