import React, { useEffect, useState } from 'react';
import { APP_NAME, APP_TAGLINE, APP_VERSION_LABEL } from '../utils/constants';

interface SplashScreenProps {
  onFinish: () => void;
}

const SPLASH_VISIBLE_MS = 800;
const SPLASH_FADE_MS = 280;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, SPLASH_VISIBLE_MS);

    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, SPLASH_VISIBLE_MS + SPLASH_FADE_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div
      className={`splash-screen ${fadingOut ? 'is-fading-out' : ''}`.trim()}
      role="status"
      aria-label={`Avvio ${APP_NAME}`}
    >
      <div className="splash-screen-content">
        <div className="splash-logo-frame">
          <img
            src="./icon-512.png"
            alt={APP_NAME}
            className="splash-logo-img"
            width={172}
            height={172}
          />
        </div>
        <h1 className="splash-app-title">{APP_NAME}</h1>
        <p className="splash-app-tagline">{APP_TAGLINE}</p>
        <span className="splash-app-version">{APP_VERSION_LABEL}</span>
      </div>
    </div>
  );
};
