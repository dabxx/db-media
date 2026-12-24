import { useCallback, useRef, useState } from "react";
import { useLocation, useOutlet } from "react-router-dom";
import styles from "../CSS-Files/Layout.module.css";
import AnimeDirector from "../Components/AnimeDirector";
import SlashIntro, { shouldPlayIntro } from "../Components/intro/SlashIntro";
import Nav from "../Components/SideNav";

function Layout() {
  const location = useLocation();
  const outlet = useOutlet();
  const pageRef = useRef(null);
  const isHome = location.pathname === "/";
  const [revealed, setRevealed] = useState(() => !shouldPlayIntro());
  const handleReveal = useCallback(() => setRevealed(true), []);

  return (
    <>
      {isHome && <SlashIntro onReveal={handleReveal} pageRef={pageRef} />}
      <div ref={pageRef}>
        <Nav />
        <AnimeDirector routeKey={location.pathname} active={revealed || !isHome} />
        <main key={location.pathname} className={styles.main} data-anime-route>
          {outlet}
        </main>
      </div>
    </>
  );
}

export default Layout;
