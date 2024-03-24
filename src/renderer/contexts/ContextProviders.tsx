import { PropsWithChildren } from 'react';
import { UnitProvider } from './unit';

const providers = [UnitProvider];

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
