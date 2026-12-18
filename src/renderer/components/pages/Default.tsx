import { useUnitContext } from '../../contexts/unit';
import Overview from '../Overview';
import logo from '../../../../assets/logo.png';
import WordQuestion from '../WordQuestion';

export function Default() {
  const { currentUnit } = useUnitContext();

  if (!currentUnit) {
    return (
      <>
        <div className="flex items-center justify-center pb-8 pt-16">
          <img src={logo} alt="toucan" className="h-44 drop-shadow-md" />
        </div>
        <Overview />
      </>
    );
  }

  return <WordQuestion />;
}
