import { Activity, ChevronDown, Globe2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

function Navbar() {
  const handleLanguage = () => {
    toast('English is currently the available language.');
  };

  const navigate = useNavigate();

  const handleLogin = () => {
    navigate('/login?type=personal');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 lg:px-10">

        {/* Brand */}
        <a href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-white shadow-lg shadow-blue-200">
            <Activity size={25} strokeWidth={2.5} />
          </div>

          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Tweet<span className="text-blue-700">Sense</span>
          </span>
        </a>

        {/* Right actions */}
        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={handleLanguage}
            className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 sm:flex"
          >
            <Globe2 size={16} />
            English
            <ChevronDown size={15} />
          </button>

          <button
            type="button"
            onClick={handleLogin}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-800"
          >
            Login
          </button>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;