import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/Home";

export default function App() {
  return (
    <div className="app">
      <header>
        <h1>My EHR</h1>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
        </Routes>
      </main>
    </div>
  );
}
