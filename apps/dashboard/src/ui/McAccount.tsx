import { BadgeCheck, PencilLine, WifiOff } from 'lucide-react';
import type { MinecraftAccountKind } from '@klymon/api-client';
import { uiLanguage } from '../core/format';
import { Badge } from './primitives';

const KIND = {
  microsoft: { icon: BadgeCheck, tone: 'ok', label: { es: 'Microsoft', en: 'Microsoft' } },
  offline: { icon: WifiOff, tone: 'warn', label: { es: 'Offline', en: 'Offline' } },
  manual: { icon: PencilLine, tone: 'neutral', label: { es: 'Manual', en: 'Manual' } },
} as const;

/** How a Minecraft player signs in: icon + word, so premium, offline and hand-typed accounts never look alike. */
export function McKindBadge({ kind }: { kind: MinecraftAccountKind | string | undefined }): React.JSX.Element {
  const entry = KIND[(kind as MinecraftAccountKind) in KIND ? (kind as MinecraftAccountKind) : 'manual'];
  const Icon = entry.icon;
  return (
    <Badge tone={entry.tone}>
      <Icon size={12} aria-hidden="true" /> {entry.label[uiLanguage()]}
    </Badge>
  );
}

/** The Klymon account name, always with "@" so it is never mistaken for the in-game Minecraft name. */
export function KlymonName({ name }: { name: string }): React.JSX.Element {
  return <span className="klymon-name" title={uiLanguage() === 'en' ? 'Klymon account username' : 'Nombre de usuario de la cuenta Klymon'}>@{name}</span>;
}
