
import { Building2, UserRound } from 'lucide-react';

function AccountTypeSelector({ accountType, onChange }) {
  const options = [
    { value: 'business', label: 'Business User', icon: Building2 },
    { value: 'personal', label: 'Normal User', icon: UserRound },
  ];

  return (
    <div
      className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-100 p-1.5"
      aria-label="Select account type"
    >
      {options.map(({ value, label, icon: Icon }) => {
        const active = accountType === value;

        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-pressed={active}
            className={`flex items-center justify-center gap-2 rounded-lg px-2 py-3 text-sm font-semibold transition ${
              active
                ? 'bg-blue-700 text-white shadow-md'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            <Icon size={17} />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default AccountTypeSelector;
