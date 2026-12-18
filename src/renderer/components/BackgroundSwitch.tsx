import { useBackgroundImageContext } from '../contexts/backgroundImage';

export default function BackgroundSwitch() {
  const { background1, background2, backgroundMode } =
    useBackgroundImageContext();

  return (
    <>
      <div
        style={{
          backgroundImage: `url(${background1})`,
          backgroundPosition: 'center top',
        }}
        className="absolute top-0 bottom-0 left-0 right-0 bg-cover bg-fixed -z-10"
      />
      <div
        style={{
          backgroundImage: `url(${background2})`,
          backgroundPosition: 'center top',
        }}
        className={`absolute top-0 bottom-0 left-0 right-0 bg-cover bg-fixed -z-10 transition-opacity duration-1000 ${
          backgroundMode === 0 ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </>
  );
}
