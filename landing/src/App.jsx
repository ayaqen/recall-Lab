import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import NotesDemo from "./components/NotesDemo.jsx";
import SpacingRuler from "./components/SpacingRuler.jsx";
import MixingDemo from "./components/MixingDemo.jsx";
import Screens from "./components/Screens.jsx";
import Research from "./components/Research.jsx";
import GetStarted from "./components/GetStarted.jsx";
import Footer from "./components/Footer.jsx";

export default function App() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <NotesDemo />
        <SpacingRuler />
        <MixingDemo />
        <Screens />
        <Research />
        <GetStarted />
      </main>
      <Footer />
    </>
  );
}
