import { useCallback, useEffect, useState } from 'react';
import {
  AtSign,
  BadgeCheck,
  BadgeAlert,
  Cloud,
  CloudOff,
  Copy,
  ExternalLink,
  Link2,
  LockKeyhole,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  Share2,
  ShieldCheck,
  Unlink,
  Upload,
  UserRound,
  UserRoundPlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PlatformMinecraftLinkModel, SyncDocStatusModel, SyncProfileModel } from '@klymon/shared-types';
import { errorMessage, invoke } from '../lib/api';
import { useApp } from '../lib/app-context';
import { useI18n } from '../lib/i18n';
import { usePlatform } from '../lib/platform';
import { isValidEmail, isValidKlymonUsername, isValidPassword, passwordScore } from '../lib/klymon-validation';
import { cn, formatDate } from '../lib/utils';
import { Alert, PageHeader, Spinner } from '../components/ui/misc';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { Field, Input, Textarea } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { InputWithIcon, PasswordField, StrengthBar } from '../components/klymon/PasswordField';

const NAMESPACES = ['launcher-settings', 'loadout', 'client-config', 'keybindings'];

export function PlatformPage(): React.JSX.Element {
  const { t } = useI18n();
  const { settings } = useApp();
  const platform = usePlatform();

  if (platform.loading || !settings) {
    return <Spinner label={t('common.loading')} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('nav.platform')} subtitle={t('platform.subtitle')} />
      {platform.signedIn ? <SignedInCard /> : <AuthCard />}
      {platform.signedIn ? <MinecraftCard /> : null}
      {platform.signedIn ? <SyncCard /> : null}
      <ServerCard />
    </div>
  );
}

// ── Signed-out: login / register ─────────────────────────────────────────────

function AuthCard(): React.JSX.Element {
  const { t } = useI18n();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [resetOpen, setResetOpen] = useState(false);
  return (
    <Card className="relative mx-auto w-full max-w-md overflow-hidden border-primary/25">
      <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary" aria-hidden />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
        aria-hidden
      />
      <CardContent className="relative space-y-5 p-6">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="grid size-13 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent p-3 text-2xl font-black text-white shadow-lg shadow-primary/30">
            K
          </div>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{t('platform.welcome')}</h2>
            <p className="mt-0.5 max-w-70 text-xs text-muted-foreground">{t('platform.welcomeHint')}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/60 bg-muted/50 p-1" role="tablist">
          <TabButton
            active={mode === 'login'}
            onClick={() => setMode('login')}
            label={t('platform.login')}
            icon={<LogIn className="size-4" />}
          />
          <TabButton
            active={mode === 'register'}
            onClick={() => setMode('register')}
            label={t('platform.register')}
            icon={<UserRoundPlus className="size-4" />}
          />
        </div>

        {mode === 'login' ? (
          <LoginForm onForgot={() => setResetOpen(true)} onSwitch={() => setMode('register')} />
        ) : (
          <RegisterForm onSwitch={() => setMode('login')} />
        )}

        <ul className="grid gap-2 rounded-xl border border-border/50 bg-muted/30 p-3.5 text-xs text-muted-foreground">
          <Perk icon={<Share2 className="size-4 text-primary" />} text={t('platform.perk.profile')} />
          <Perk icon={<Cloud className="size-4 text-accent" />} text={t('platform.perk.sync')} />
          <Perk icon={<ShieldCheck className="size-4 text-success" />} text={t('platform.perk.secure')} />
        </ul>

        <ResetDialog open={resetOpen} onOpenChange={setResetOpen} />
      </CardContent>
    </Card>
  );
}

function Perk({ icon, text }: { icon: React.ReactNode; text: string }): React.JSX.Element {
  return (
    <li className="flex items-center gap-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-md bg-surface-raised/80">{icon}</span>
      {text}
    </li>
  );
}

function TabButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}): React.JSX.Element {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'focus-ring flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all',
        active ? 'bg-primary text-primary-foreground shadow-md shadow-primary/30' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function LoginForm({ onForgot, onSwitch }: { onForgot: () => void; onSwitch: () => void }): React.JSX.Element {
  const { t } = useI18n();
  const { toast } = useApp();
  const { login } = usePlatform();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    const next: typeof errors = {};
    if (identifier.trim().length === 0) next.identifier = t('platform.error.identifier');
    if (password.length === 0) next.password = t('platform.error.required');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setBusy(true);
    setServerError(null);
    try {
      await login(identifier.trim(), password);
      toast(t('platform.loggedIn'), 'success');
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <Field label={t('platform.identifier')} error={errors.identifier}>
        <InputWithIcon icon={<AtSign className="size-4" />}>
          <Input
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            autoComplete="username"
            autoFocus
            spellCheck={false}
            placeholder="steve"
            className="h-10 pl-9"
          />
        </InputWithIcon>
      </Field>
      <Field label={t('platform.password')} error={errors.password}>
        <PasswordField value={password} onChange={setPassword} autoComplete="current-password" icon={<LockKeyhole className="size-4" />} />
      </Field>
      {serverError ? <Alert variant="error">{serverError}</Alert> : null}
      <Button type="submit" className="h-10 w-full font-semibold shadow-lg shadow-primary/25" loading={busy}>
        <LogIn className="size-4" /> {t('platform.login')}
      </Button>
      <div className="flex items-center justify-between text-xs">
        <button type="button" onClick={onForgot} className="focus-ring text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          {t('platform.forgotPassword')}
        </button>
        <button type="button" onClick={onSwitch} className="focus-ring font-medium text-primary underline-offset-4 hover:underline">
          {t('platform.showRegister')}
        </button>
      </div>
    </form>
  );
}

function RegisterForm({ onSwitch }: { onSwitch: () => void }): React.JSX.Element {
  const { t } = useI18n();
  const { toast } = useApp();
  const { register } = usePlatform();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ username?: string; email?: string; password?: string; confirm?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const score = passwordScore(password);
  const strengthLabel = [t('platform.passwordHint'), t('platform.strength.weak'), t('platform.strength.fair'), t('platform.strength.good'), t('platform.strength.strong')][score] ?? '';

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!isValidKlymonUsername(username)) next.username = t('platform.error.username');
    if (!isValidEmail(email)) next.email = t('platform.error.email');
    if (!isValidPassword(password)) next.password = t('platform.error.passwordShort');
    else if (password !== confirm) next.confirm = t('platform.error.passwordMismatch');
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setBusy(true);
    setServerError(null);
    try {
      await register(username.trim(), email.trim(), password);
      toast(t('platform.accountCreated'), 'success');
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <Field label={t('platform.username')} hint={t('platform.usernameHint')} error={errors.username}>
        <InputWithIcon icon={<UserRound className="size-4" />}>
          <Input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            maxLength={20}
            spellCheck={false}
            autoFocus
            placeholder="steve"
            className="h-10 pl-9"
          />
        </InputWithIcon>
      </Field>
      <Field label={t('platform.email')} error={errors.email}>
        <InputWithIcon icon={<Mail className="size-4" />}>
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            spellCheck={false}
            placeholder="steve@example.com"
            className="h-10 pl-9"
          />
        </InputWithIcon>
      </Field>
      <Field label={t('platform.password')} hint={t('platform.passwordHint')} error={errors.password}>
        <PasswordField value={password} onChange={setPassword} autoComplete="new-password" icon={<LockKeyhole className="size-4" />} />
      </Field>
      {password.length > 0 ? (
        <div className="rounded-lg border border-border/50 bg-muted/30 px-3 py-2">
          <StrengthBar score={score} label={strengthLabel} />
        </div>
      ) : null}
      <Field label={t('platform.confirmPassword')} error={errors.confirm}>
        <PasswordField value={confirm} onChange={setConfirm} autoComplete="new-password" icon={<LockKeyhole className="size-4" />} />
      </Field>
      {serverError ? <Alert variant="error">{serverError}</Alert> : null}
      <Button type="submit" className="h-10 w-full font-semibold shadow-lg shadow-primary/25" loading={busy}>
        <UserRoundPlus className="size-4" /> {t('platform.register')}
      </Button>
      <div className="text-center text-xs">
        <button type="button" onClick={onSwitch} className="focus-ring font-medium text-primary underline-offset-4 hover:underline">
          {t('platform.showLogin')}
        </button>
      </div>
    </form>
  );
}

function ResetDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }): React.JSX.Element {
  const { t } = useI18n();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = (next: boolean): void => {
    if (!next) {
      setStep('email');
      setError(null);
      setInfo(null);
      setToken('');
      setPassword('');
    }
    onOpenChange(next);
  };

  const sendCode = async (): Promise<void> => {
    if (!isValidEmail(email)) {
      setError(t('platform.error.email'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await invoke('platform:request-password-reset', { email: email.trim() });
      setInfo(t('platform.resetEmailSent'));
      setStep('code');
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const confirmReset = async (): Promise<void> => {
    if (token.trim().length < 8) {
      setError(t('platform.error.token'));
      return;
    }
    if (!isValidPassword(password)) {
      setError(t('platform.error.passwordShort'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await invoke('platform:reset-password', { token: token.trim(), newPassword: password });
      setInfo(t('platform.resetDone'));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close} title={t('platform.resetTitle')} description={t('platform.resetHint')}>
      <div className="flex flex-col gap-3">
        {step === 'email' ? (
          <>
            <Field label={t('platform.resetEmailLabel')}>
              <InputWithIcon icon={<Mail className="size-4" />}>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  autoFocus
                  placeholder="steve@example.com"
                  className="h-10 pl-9"
                />
              </InputWithIcon>
            </Field>
            <Button onClick={() => void sendCode()} loading={busy} className="h-10 font-semibold shadow-lg shadow-primary/25">
              {t('platform.resetSend')}
            </Button>
          </>
        ) : (
          <>
            <Field label={t('platform.resetToken')}>
              <InputWithIcon icon={<KeyRound className="size-4" />}>
                <Input value={token} onChange={(event) => setToken(event.target.value)} spellCheck={false} autoFocus className="h-10 pl-9 font-mono" />
              </InputWithIcon>
            </Field>
            <Field label={t('platform.resetNewPassword')} hint={t('platform.passwordHint')}>
              <PasswordField value={password} onChange={setPassword} autoComplete="new-password" icon={<LockKeyhole className="size-4" />} />
            </Field>
            <Button onClick={() => void confirmReset()} loading={busy} className="h-10 font-semibold shadow-lg shadow-primary/25">
              {t('platform.resetConfirm')}
            </Button>
          </>
        )}
        {info ? <Alert variant="success">{info}</Alert> : null}
        {error ? <Alert variant="error">{error}</Alert> : null}
      </div>
    </Dialog>
  );
}

// ── Signed-in: account overview ──────────────────────────────────────────────

function SignedInCard(): React.JSX.Element {
  const { t } = useI18n();
  const { toast } = useApp();
  const { status, profile, profileLoading, profileError, logout, updateBio, profileLinks, refreshProfile, requestVerification } = useExtendedPlatform();
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const [savingBio, setSavingBio] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const username = profile?.username ?? status?.username ?? '?';
  const links = profileLinks();
  const bio = bioDraft ?? profile?.bio ?? '';

  const copy = async (text: string, message: string): Promise<void> => {
    try {
      await invoke('app:copy', { text });
      toast(message, 'success');
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  const saveBio = async (): Promise<void> => {
    setSavingBio(true);
    try {
      await updateBio(bio.trim() === '' ? null : bio.trim());
      setBioDraft(null);
      toast(t('platform.bioSaved'), 'success');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setSavingBio(false);
    }
  };

  const verify = async (): Promise<void> => {
    setVerifying(true);
    try {
      const result = await requestVerification();
      toast(result.alreadyVerified ? t('platform.alreadyVerified') : t('platform.verifySent'), 'success');
      await refreshProfile();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setVerifying(false);
    }
  };

  const signOut = async (): Promise<void> => {
    setSigningOut(true);
    try {
      await logout();
      toast(t('platform.loggedOut'), 'success');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="grid size-12 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-lg font-black text-white">
            {username.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-base font-semibold">@{username}</p>
              {profile ? (
                profile.emailVerified ? (
                  <Badge variant="success" className="flex items-center gap-1">
                    <BadgeCheck className="size-3" /> {t('platform.verified')}
                  </Badge>
                ) : (
                  <Badge variant="warning" className="flex items-center gap-1">
                    <BadgeAlert className="size-3" /> {t('platform.notVerified')}
                  </Badge>
                )
              ) : null}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {profile?.email ?? ''} · {status?.persisted ? t('platform.persisted') : t('platform.memoryOnly')}
            </p>
          </div>
          <Button variant="secondary" loading={signingOut} onClick={() => void signOut()}>
            <LogOut className="size-4" /> {t('platform.logout')}
          </Button>
        </div>

        {profileLoading ? <Spinner label={t('common.loading')} /> : null}
        {profileError ? <Alert variant="warning">{profileError}</Alert> : null}

        {profile ? (
          <>
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t('prog.profile.klymon.id')}</p>
                  <p className="truncate font-mono">{profile.id}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => void copy(profile.id, t('prog.profile.klymon.idCopied'))}>
                  <Copy className="size-3.5" /> {t('platform.copyId')}
                </Button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t('platform.memberSince')}</p>
                  <p className="truncate">{formatDate(profile.createdAt)}</p>
                </div>
                {links ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void invoke('app:open-external', { url: links.shareUrl }).catch(() => undefined)}
                  >
                    <ExternalLink className="size-3.5" /> {t('platform.openProfile')}
                  </Button>
                ) : null}
              </div>
            </div>

            <Field label={t('platform.bio')}>
              <Textarea
                value={bio}
                maxLength={280}
                rows={2}
                placeholder={t('platform.bioPlaceholder')}
                onChange={(event) => setBioDraft(event.target.value)}
              />
            </Field>
            {bioDraft !== null && bioDraft !== (profile.bio ?? '') ? (
              <Button size="sm" loading={savingBio} onClick={() => void saveBio()}>
                {t('common.save')}
              </Button>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {links ? (
                <Button size="sm" variant="outline" onClick={() => void copy(links.shareUrl, t('prog.profile.klymon.linkCopied'))}>
                  <Link2 className="size-3.5" /> {t('platform.shareProfile')}
                </Button>
              ) : null}
              {!profile.emailVerified ? (
                <Button size="sm" variant="outline" loading={verifying} onClick={() => void verify()}>
                  {t('platform.verifyEmail')}
                </Button>
              ) : null}
              <Link to="/profile" className="focus-ring inline-flex h-8 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted">
                {t('prog.profile.klymon.goAccount')}
              </Link>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** usePlatform plus the verification helper (kept out of the global context). */
function useExtendedPlatform(): ReturnType<typeof usePlatform> & { requestVerification: () => Promise<{ alreadyVerified: boolean }> } {
  const platform = usePlatform();
  return {
    ...platform,
    requestVerification: () => invoke('platform:request-verification'),
  };
}

// ── Signed-in: linked Minecraft accounts ─────────────────────────────────────

function MinecraftCard(): React.JSX.Element {
  const { t } = useI18n();
  const { toast, accounts } = useApp();
  const [links, setLinks] = useState<PlatformMinecraftLinkModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [pick, setPick] = useState('');

  const reload = useCallback(async () => {
    try {
      setLinks(await invoke('platform:minecraft'));
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const link = async (): Promise<void> => {
    if (!pick) return;
    setBusy('link');
    try {
      await invoke('platform:link-minecraft', { accountId: pick });
      setPick('');
      toast(t('platform.linkDone'), 'success');
      await reload();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(null);
    }
  };

  const unlink = async (id: string): Promise<void> => {
    setBusy(id);
    try {
      await invoke('platform:unlink-minecraft', { id });
      toast(t('platform.unlinkDone'), 'success');
      await reload();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(null);
    }
  };

  const linkedUuids = new Set(links.map((entry) => entry.uuid.toLowerCase()));
  const candidates = accounts.filter((account) => !linkedUuids.has(account.uuid.toLowerCase()));

  return (
    <Card>
      <CardContent className="space-y-3">
        <div>
          <h3 className="font-medium">{t('platform.minecraftTitle')}</h3>
          <p className="text-xs text-muted-foreground">{t('platform.linkHint')}</p>
        </div>
        {loading ? <Spinner label={t('common.loading')} /> : null}
        {!loading && links.length === 0 ? <p className="text-xs text-muted-foreground">{t('common.empty')}</p> : null}
        <ul className="flex flex-col gap-1.5">
          {links.map((entry) => (
            <li key={entry.id} className="flex items-center gap-2 rounded-md border border-border/60 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{entry.username}</p>
                <p className="truncate font-mono text-[10px] text-muted-foreground">{entry.uuid}</p>
              </div>
              {entry.verified ? <Badge variant="success">{t('platform.verified')}</Badge> : <Badge variant="muted">{t('platform.notVerified')}</Badge>}
              <Button size="sm" variant="ghost" loading={busy === entry.id} onClick={() => void unlink(entry.id)}>
                <Unlink className="size-3.5" /> {t('platform.unlink')}
              </Button>
            </li>
          ))}
        </ul>
        {candidates.length > 0 ? (
          <div className="flex gap-2">
            <div className="min-w-40 flex-1">
              <Select
                aria-label={t('platform.minecraftTitle')}
                value={pick}
                placeholder={t('accounts.title')}
                options={candidates.map((account) => ({ value: account.id, label: account.name }))}
                onValueChange={setPick}
              />
            </div>
            <Button variant="secondary" disabled={!pick} loading={busy === 'link'} onClick={() => void link()}>
              <Link2 className="size-4" /> {t('platform.linkMinecraft')}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

// ── Signed-in: cloud sync (unchanged behaviour, global session) ──────────────

function SyncCard(): React.JSX.Element {
  const { t } = useI18n();
  const { settings, toast } = useApp();
  const [profiles, setProfiles] = useState<SyncProfileModel[]>([]);
  const [docs, setDocs] = useState<SyncDocStatusModel[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [listed, docStatus] = await Promise.all([invoke('sync:profiles'), invoke('sync:status')]);
      setProfiles(listed);
      setDocs(docStatus);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = async (key: string, action: () => Promise<unknown>, done?: string): Promise<void> => {
    setBusy(key);
    setError(null);
    try {
      await action();
      if (done) toast(done, 'success');
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const activeProfile = settings?.syncProfileId;

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-medium">{t('sync.title')}</h3>
          <div className="min-w-48 flex-1">
            <Select
              aria-label={t('sync.profiles')}
              value={activeProfile ?? ''}
              placeholder={t('sync.noProfile')}
              options={profiles.map((profile) => ({ value: profile.id, label: `${profile.name} (${profile.documentCount})` }))}
              onValueChange={(value) => void run('select', () => invoke('sync:select-profile', { profileId: value || null }))}
            />
          </div>
          <Button variant="secondary" disabled={busy !== null || !activeProfile} onClick={() => void run('pull', () => invoke('sync:pull'), t('sync.pulled'))}>
            <RefreshCw className="size-4" /> {t('sync.pull')}
          </Button>
        </div>
        {error ? <Alert variant="error">{error}</Alert> : null}
        {!activeProfile ? (
          <Alert variant="info">{t('sync.noProfileHint')}</Alert>
        ) : (
          <ul className="divide-y divide-border/60">
            {NAMESPACES.map((namespace) => {
              const doc = docs.find((entry) => entry.namespace === namespace);
              return (
                <li key={namespace} className="flex flex-wrap items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{namespace}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc?.conflict
                        ? t('sync.conflict', { version: doc.conflict.version })
                        : doc
                          ? t('sync.synced', { version: doc.baseVersion ?? 0 })
                          : t('sync.neverSynced')}
                      {doc?.dirty ? ` · ${t('sync.dirty')}` : ''}
                      {doc?.queued ? ` · ${t('sync.queued')}` : ''}
                    </p>
                  </div>
                  {doc?.conflict ? <Badge variant="destructive">{t('sync.conflictBadge')}</Badge> : null}
                  {doc && !doc.dirty && !doc.conflict ? (
                    <Badge variant="success">
                      <Cloud className="size-3" /> v{doc.baseVersion ?? 0}
                    </Badge>
                  ) : null}
                  {!doc || doc.dirty ? (
                    <Badge variant="warning">
                      <CloudOff className="size-3" /> {t('sync.local')}
                    </Badge>
                  ) : null}
                  <Button
                    variant="secondary"
                    disabled={busy !== null}
                    onClick={() => void run(`push-${namespace}`, () => invoke('sync:push', { namespace }), t('sync.pushed'))}
                  >
                    <Upload className="size-4" /> {t('sync.push')}
                  </Button>
                  {doc?.conflict ? (
                    <>
                      <Button
                        disabled={busy !== null}
                        onClick={() => void run(`mine-${namespace}`, () => invoke('sync:resolve', { namespace, keep: 'mine' }), t('sync.resolved'))}
                      >
                        {t('sync.keepMine')}
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={busy !== null}
                        onClick={() => void run(`theirs-${namespace}`, () => invoke('sync:resolve', { namespace, keep: 'theirs' }), t('sync.resolved'))}
                      >
                        {t('sync.keepTheirs')}
                      </Button>
                    </>
                  ) : null}
                  {doc && (doc.dirty || doc.conflict) ? (
                    <Button variant="ghost" disabled={busy !== null} onClick={() => void run(`revert-${namespace}`, () => invoke('sync:revert', { namespace }), t('sync.reverted'))}>
                      {t('sync.revert')}
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// ── Advanced: API server URL ─────────────────────────────────────────────────

function ServerCard(): React.JSX.Element {
  const { t } = useI18n();
  const { toast, updateSettings } = useApp();
  const { status } = usePlatform();
  const [apiUrl, setApiUrl] = useState(status?.apiUrl ?? '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setApiUrl(status?.apiUrl ?? '');
  }, [status?.apiUrl]);

  const save = async (): Promise<void> => {
    setBusy(true);
    try {
      await updateSettings({ platformApiUrl: apiUrl.trim() });
      toast(t('platform.saved'), 'success');
    } catch {
      // updateSettings already toasts the error.
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="rounded-lg border border-border/60 bg-surface/40">
      <summary className="focus-ring cursor-pointer px-4 py-3 text-sm font-medium">{t('platform.advanced')}</summary>
      <div className="space-y-3 px-4 pb-4">
        <Field label={t('platform.apiUrl')} hint={t('platform.apiUrlHint')}>
          <Input value={apiUrl} onChange={(event) => setApiUrl(event.target.value)} spellCheck={false} />
        </Field>
        <Button variant="secondary" loading={busy} onClick={() => void save()}>
          {t('common.save')}
        </Button>
      </div>
    </details>
  );
}
