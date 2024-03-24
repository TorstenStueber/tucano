import { useEffect, useState } from 'react';

import { useUnitContext } from '../contexts/unit';
import WordQuestion from './WordQuestion';

import bg1 from '../../../assets/bg1.jpg';
import bg2 from '../../../assets/bg2.jpg';
import bg3 from '../../../assets/bg3.jpg';
import bg4 from '../../../assets/bg4.jpg';
import bg5 from '../../../assets/bg5.jpg';
import bg6 from '../../../assets/bg6.jpg';
import bg7 from '../../../assets/bg7.jpg';
import bg8 from '../../../assets/bg8.jpg';
import bg9 from '../../../assets/bg9.jpg';
import bg10 from '../../../assets/bg10.jpg';
import bg11 from '../../../assets/bg11.jpg';
import bg12 from '../../../assets/bg12.jpg';
import bg13 from '../../../assets/bg13.jpg';
import toucan from '../../../assets/toucan.png';
import Overview from './Overview';

const backgroundImages = [
  bg1,
  bg2,
  bg3,
  bg4,
  bg5,
  bg6,
  bg7,
  bg8,
  bg9,
  bg10,
  bg11,
  bg12,
  bg13,
];

export default function Main() {
  const { currentUnit, resetAllStorage, loadAllStorage, cancelUnit } =
    useUnitContext();

  const [background, setBackground] = useState(bg1);

  useEffect(() => {
    setBackground(
      backgroundImages[Math.floor(Math.random() * backgroundImages.length)],
    );
  }, [!!currentUnit]);

  return (
    <div>
      <div
        style={{ backgroundImage: `url(${background})` }}
        className="w-screen h-screen bg-cover"
      >
        <div>
          {1 + 1 === 0 && (
            <>
              <button
                type="button"
                className="w-24 h-20 bg-slate-400"
                onClick={() => resetAllStorage()}
              >
                Reset All
              </button>

              <button
                type="button"
                className="w-24 h-20 bg-slate-400"
                onClick={() => loadAllStorage()}
              >
                Load storage
              </button>
            </>
          )}
        </div>

        {!currentUnit && (
          <>
            <div className="text-center text-9xl font-bold text-transparent pb-10 pt-5  text-white flex items-center justify-center drop-shadow-md shadow-black	">
              <img src={toucan} alt="toucan" className="h-32" />
              Tucano
            </div>
            <div className="text-center text-7xl font-bold text-transparent pb-10 pt-5 drop-shadow-md text-white">
              Learn Portuguese!
            </div>
          </>
        )}
        {currentUnit ? <WordQuestion /> : <Overview />}
        {currentUnit && (
          <div className="absolute top-5 right-10">
            <button
              type="button"
              className="p-4 mt-3 block bg-slate-400 mx-auto rounded-md"
              onClick={() => cancelUnit()}
            >
              Quit Unit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
