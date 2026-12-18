import { useCallback, useState } from 'react';
import createContextAndProvider from '.';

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
import bg14 from '../../../assets/bg14.jpg';
import bg15 from '../../../assets/bg15.jpg';
import bg16 from '../../../assets/bg16.jpg';
import bg17 from '../../../assets/bg17.jpg';
import bg18 from '../../../assets/bg18.jpg';
import bg19 from '../../../assets/bg19.jpg';
import bg20 from '../../../assets/bg20.jpg';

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
  bg14,
  bg15,
  bg16,
  bg17,
  bg18,
  bg19,
  bg20,
];

const useBackgroundImage = () => {
  const [backgroundIndex1, setBackgroundIndex1] = useState<number>(
    Math.floor(Math.random() * backgroundImages.length),
  );

  const [backgroundIndex2, setBackgroundIndex2] = useState<number>(
    Math.floor(Math.random() * backgroundImages.length),
  );

  const [backgroundMode, setBackgroundMode] = useState<0 | 1>(0);

  const switchBackground = useCallback(() => {
    const currentBackgroundIndex =
      backgroundMode === 0 ? backgroundIndex1 : backgroundIndex2;

    let newBackgroundIndex;
    do {
      newBackgroundIndex = Math.floor(Math.random() * backgroundImages.length);
    } while (newBackgroundIndex === currentBackgroundIndex);

    if (backgroundMode === 0) {
      setBackgroundIndex2(newBackgroundIndex);
      setBackgroundMode(1);
    } else {
      setBackgroundIndex1(newBackgroundIndex);
      setBackgroundMode(0);
    }
  }, [backgroundIndex1, backgroundIndex2, backgroundMode]);

  const background1 = backgroundImages[backgroundIndex1];
  const background2 = backgroundImages[backgroundIndex2];

  return {
    background1,
    background2,
    backgroundMode,
    switchBackground,
  };
};

const { useContext, Provider } = createContextAndProvider(useBackgroundImage);
export const useBackgroundImageContext = useContext;
export const BackgroundImageProvider = Provider;
