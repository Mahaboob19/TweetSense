import { useState } from 'react';
import { Activity, ChevronDown, Globe2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'te', label: 'తెలుగు (Telugu)' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
];

function Navbar() {
  const { language, changeLanguage } = useLanguage();
  const [openLang, setOpenLang] = useState(false);
  const navigate = useNavigate();

  const currentLabel =
    languageOptions.find((l) => l.value === language)?.label.split(' ')[0] || 'English';

  const handleLogin = () => {
    navigate('/login?type=personal');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8 lg:px-10">
        {/* Brand */}
        <a href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-lg shadow-blue-200 sm:h-11 sm:w-11">
            <Activity size={23} strokeWidth={2.5} />
          </div>

          <span className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
            Tweet<span className="text-blue-700">Sense</span>
          </span>
        </a>

        {/* Right actions */}
        <div className="relative flex items-center gap-2 sm:gap-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenLang((prev) => !prev)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:text-sm"
            >
              <Globe2 size={16} />
              <span className="hidden sm:inline">{currentLabel}</span>
              <span className="sm:hidden">{language.toUpperCase()}</span>
              <ChevronDown size={15} />
            </button>

            {openLang && (
              <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                {languageOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      changeLanguage(opt.value);
                      setOpenLang(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                      language === opt.value
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogin}
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-800 sm:px-5 sm:py-2.5 sm:text-sm"
          >
            Login
          </button>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;