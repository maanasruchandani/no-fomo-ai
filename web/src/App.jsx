import Nav from "./components/Nav.jsx";
import Hero from "./components/Hero.jsx";
import Lifecycle from "./components/Lifecycle.jsx";
import Classifier from "./components/Classifier.jsx";
import Method from "./components/Method.jsx";
import Footer from "./components/Footer.jsx";

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Lifecycle />
        <Classifier />
        <Method />
      </main>
      <Footer />
    </>
  );
}
