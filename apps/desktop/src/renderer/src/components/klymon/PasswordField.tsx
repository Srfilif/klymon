import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { cn } from '../../lib/utils';
import { Input } from '../ui/input';

export function PasswordField({
  value,
  onChange,
  autoComplete,
  placeholder,
  disabled,
  id,
  icon,
}: {
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  icon?: React.ReactNode;
}): React.JSX.Element {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      {icon ? (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</span>
      ) : null}
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={128}
        className={cn('h-10 pr-10', icon && 'pl-9')}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        disabled={disabled}
        aria-label={visible ? t('platform.hidePassword') : t('platform.showPassword')}
        title={visible ? t('platform.hidePassword') : t('platform.showPassword')}
        className="focus-ring absolute right-1 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

/** Plain input with a leading icon, matching PasswordField's icon style. */
export function InputWithIcon({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</span>
      {children}
    </div>
  );
}

export function StrengthBar({ score, label }: { score: 0 | 1 | 2 | 3 | 4; label: string }): React.JSX.Element {
  const colors = ['bg-muted', 'bg-destructive', 'bg-warning', 'bg-primary', 'bg-success'];
  return (
    <div className="flex items-center gap-2" aria-label={label}>
      <div className="flex flex-1 gap-1">
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className={cn('h-1 flex-1 rounded-full', step <= score ? colors[score] : 'bg-muted')} />
        ))}
      </div>
      <span className="w-16 text-right text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
}
