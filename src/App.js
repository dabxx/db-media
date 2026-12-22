import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "./Pages/LandingPage";
import Layout from "./Pages/Layout";
import LandingPage1 from "./Pages/LandingPage1";
import LandingPage2 from "./Pages/LandingPage2";
import ErrorPage from "./Pages/ErrorPage";
import PricingPage from "./Pages/Pricing";
import CircleOfFifthsApp from "./Pages/ScaleGenerator";

// These pages use Three.js; loading them on demand keeps it out of the main bundle.
const LandingPage3 = lazy(() => import("./Pages/LandingPage3"));
const ChristmasPage = lazy(() => import("./Pages/ChristmasPage"));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/merry-christmas-daniel" element={<Suspense fallback={null}><ChristmasPage /></Suspense>} />
        <Route path="/" element={<Layout />}>
          <Route index element={<LandingPage />} />
          <Route path="scale-generator" element={<CircleOfFifthsApp />} />
          <Route path="gatiLanding1" element={<LandingPage1 />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="Landing2" element={<LandingPage2 />} />
          <Route path="Landing3" element={<Suspense fallback={null}><LandingPage3 /></Suspense>} />
          <Route path="*" element={<ErrorPage />} /> {/* Catch-all route */}
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
