import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { PlatformAliasModel, PlatformMinecraftLinkModel, PlatformProfileModel, PlatformProfileUpdate } from '@klymon/shared-types';
import { errorMessage, invoke, useAsync } from '../lib/api';
import { useApp } from '../lib/app-context';
import { useI18n } from '../lib/i18n';
import { usePlatform } from '../lib/platform';
import { cn } from '../lib/utils';
import { Button } from './ui/button';
import { Field, Input, Textarea } from './ui/input';
import { Select } from './ui/select';
import { Switch } from './ui/switch';

/** Banner presets: ids are stored by the API, the look is rendered here (and in the web dashboard). */
const BANNERS: Array<{ id: string; background: string }> = [
  { id: 'aurora', background: 'linear-gradient(120deg, #3b2bb5, #7c5cff 40%, #2fc4ff)' },
  { id: 'cubes', background: 'linear-gradient(135deg, #1b1740, #2a2470)' },
  { id: 'nebula', background: 'radial-gradient(circle at 20% 30%, #b04bff, transparent 45%), radial-gradient(circle at 80% 70%, #2fc4ff, transparent 45%), #15103a' },
  { id: 'forest', background: 'linear-gradient(135deg, #0f3a2a, #1e7a4f 55%, #8fe3a1)' },
  { id: 'ember', background: 'linear-gradient(135deg, #3a0f1d, #c2410c 60%, #ffb84d)' },
  { id: 'ocean', background: 'linear-gradient(135deg, #082a4a, #0e7490 55%, #7de3ff)' },
  { id: 'mono', background: 'linear-gradient(135deg, #14122b, #2b2850)' },
];

/**
 * Public profile settings of the Klymon account: banner, displayed skin,
 * privacy, aliases and bio. Same fields as the web dashboard. Security
 * (password, email, 2FA, sessions, deletion) is not here: it is dashboard-only.
 */
export function PlatformProfileEditor({ profile }: { profile: PlatformProfileModel }): React.JSX.Element {
  const { t } = useI18n();
  const { toast } = useApp();
  const { refreshProfile } = usePlatform();
  const accounts = useAsync<PlatformMinecraftLinkModel[]>(() => invoke('platform:minecraft'), []);
  const aliases = useAsync<PlatformAliasModel[]>(() => invoke('platform:aliases'), []);
  const [bio, setBio] = useState<string | null>(null);
  const [alias, setAlias] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (update: PlatformProfileUpdate, done = t('kacct.profileSaved')): Promise<void> => {
    setBusy(true);
    try {
      await invoke('platform:update-profile', update);
      await refreshProfile();
      toast(done, 'success');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const addAlias = async (): Promise<void> => {
    setBusy(true);
    try {
      await invoke('platform:alias-add', { alias: alias.trim() });
      setAlias('');
      aliases.reload();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeAlias = async (id: string): Promise<void> => {
    try {
      await invoke('platform:alias-remove', { id });
      aliases.reload();
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  const bioValue = bio ?? profile.bio ?? '';
  const list = aliases.data ?? [];

  return (
    <div className="space-y-5">
      <Field label={t('kacct.banner')}>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7" role="radiogroup" aria-label={t('kacct.banner')}>
          {BANNERS.map((banner) => (
            <button
              key={banner.id}
              type="button"
              role="radio"
              aria-checked={(profile.banner ?? 'aurora') === banner.id}
              aria-label={banner.id}
              disabled={busy}
              onClick={() => void save({ banner: banner.id })}
              className={cn('focus-ring h-10 rounded-md border-2', (profile.banner ?? 'aurora') === banner.id ? 'border-primary' : 'border-border/60')}
              style={{ background: banner.background }}
            />
          ))}
        </div>
      </Field>

      <Field label={t('kacct.skin')} hint={t('kacct.skinHint')}>
        <Select
          value={profile.displaySkinId ?? 'none'}
          onValueChange={(value) => void save({ displaySkinId: value === 'none' ? null : value })}
          disabled={busy}
          options={[{ value: 'none', label: t('kacct.none') }, ...(accounts.data ?? []).map((account) => ({ value: account.id, label: account.username }))]}
          aria-label={t('kacct.skin')}
        />
      </Field>

      <Field label={t('platform.bio')}>
        <Textarea value={bioValue} maxLength={280} rows={2} placeholder={t('platform.bioPlaceholder')} onChange={(event) => setBio(event.target.value)} />
      </Field>
      {bio !== null && bio !== (profile.bio ?? '') ? (
        <Button size="sm" loading={busy} onClick={() => void save({ bio: bio.trim() === '' ? null : bio.trim() }).then(() => setBio(null))}>
          {t('common.save')}
        </Button>
      ) : null}

      <div className="space-y-2">
        <p className="text-sm font-medium">{t('kacct.privacy')}</p>
        {(
          [
            ['profilePublic', t('kacct.public'), t('kacct.publicHint')],
            ['showInventory', t('kacct.showInventory'), t('kacct.showInventoryHint')],
            ['showStats', t('kacct.showStats'), t('kacct.showStatsHint')],
          ] as const
        ).map(([key, label, hint]) => (
          <div key={key} className={cn('flex items-center justify-between gap-3 rounded-md border border-border/60 px-3 py-2', key !== 'profilePublic' && !profile.profilePublic && 'opacity-50')}>
            <div className="min-w-0">
              <p className="text-sm">{label}</p>
              <p className="text-[11px] text-muted-foreground">{hint}</p>
            </div>
            <Switch checked={profile[key]} disabled={busy || (key !== 'profilePublic' && !profile.profilePublic)} onCheckedChange={(next) => void save({ [key]: next })} aria-label={label} />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{t('kacct.aliases', { count: list.length })}</p>
        <ul className="space-y-1.5">
          {list.map((item) => (
            <li key={item.id} className="flex items-center justify-between rounded-md border border-border/60 px-3 py-1.5 text-sm">
              <span>{item.alias}</span>
              <Button size="icon" variant="ghost" aria-label={t('common.delete')} onClick={() => void removeAlias(item.id)}>
                <Trash2 className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
        {list.length < 2 ? (
          <div className="flex gap-2">
            <Input value={alias} maxLength={20} placeholder="mi_alias" onChange={(event) => setAlias(event.target.value)} />
            <Button size="sm" loading={busy} disabled={alias.trim().length < 3} onClick={() => void addAlias()}>
              {t('kacct.addAlias')}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
