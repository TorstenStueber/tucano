import { useUnitContext } from '../contexts/unit';
import DailyRankingGraphics from './DailyRankingGraphics';
import Statistics from './Statistics';

export default function Overview() {
  const { startUnit } = useUnitContext();

  return (
    <div className="pb-5">
      <div className="flex justify-around items-center">
        <button
          type="button"
          className="p-4 mt-3 block bg-slate-400 mx-auto rounded-md font-semibold hover:bg-slate-300 hover:scale-110 transition-all"
          onClick={() => startUnit(10)}
        >
          Start quick unit <br />
          (10 words)
        </button>

        <button
          type="button"
          className="p-4 mt-3 block bg-slate-400 mx-auto rounded-md font-semibold hover:bg-slate-300 hover:scale-110 transition-all"
          onClick={() => startUnit(20)}
        >
          Start medium unit
          <br />
          (20 words)
        </button>

        <button
          type="button"
          className="p-4 mt-3 block bg-slate-400 mx-auto rounded-md font-semibold hover:bg-slate-300 hover:scale-110 transition-all"
          onClick={() => startUnit(50)}
        >
          Start large unit <br />
          (50 words)
        </button>
      </div>
      <div className="flex mt-6">
        <Statistics />
        <DailyRankingGraphics />
      </div>
      <div className="absolute bottom-2 right-3 text-white opacity-80 font-bold">
        Developed by T. Stüber
      </div>
    </div>
  );
}
