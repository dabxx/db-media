import { useLocation, useOutlet } from "react-router-dom";
import styles from "../CSS-Files/Layout.module.css";
import AnimeDirector from "../Components/AnimeDirector";
import Nav from "../Components/SideNav";

function Layout() {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <div>
      <Nav />
      <AnimeDirector routeKey={location.pathname} />
      <main key={location.pathname} className={styles.main} data-anime-route>
        {outlet}
      </main>
    </div>
  );
}

export default Layout;
