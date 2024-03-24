import 'tailwindcss/tailwind.css';
import { MemoryRouter as Router, Routes, Route } from 'react-router-dom';
import ContextProviders from './contexts/ContextProviders';
import Main from './components/Main';

function Hello() {
  return (
    <ContextProviders>
      <Main />
    </ContextProviders>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Hello />} />
      </Routes>
    </Router>
  );
}
