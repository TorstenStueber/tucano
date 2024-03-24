import { useUnitContext } from '../contexts/unit';
import Statistics from './Statistics';

export default function Overview() {
  const { startUnit } = useUnitContext();

  return (
    <>
      <div className="flex justify-around items-center">
        <button
          type="button"
          className="p-4 mt-3 block bg-slate-400 mx-auto rounded-md font-semibold hover:bg-slate-300 hover:scale-110 transition-all"
          onClick={() => startUnit(10)}
        >
          Start quick unit <br />
          (10)
        </button>

        <button
          type="button"
          className="p-4 mt-3 block bg-slate-400 mx-auto rounded-md font-semibold hover:bg-slate-300 hover:scale-110 transition-all"
          onClick={() => startUnit(20)}
        >
          Start medium unit
          <br />
          (20)
        </button>

        <button
          type="button"
          className="p-4 mt-3 block bg-slate-400 mx-auto rounded-md font-semibold hover:bg-slate-300 hover:scale-110 transition-all"
          onClick={() => startUnit(50)}
        >
          Start large unit <br />
          (50)
        </button>
      </div>
      <Statistics />
    </>
  );
}
