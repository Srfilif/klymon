import { useState } from 'react';
import type { ProgressionQuest } from '@klymon/api-client';
import { Check } from 'lucide-react';
import { useSession } from '../../core/session';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { Alert, Badge, Button, EmptyState, Loading, PageHeader, cx } from '../../ui';
import { LauncherStats } from './LauncherStats';
import { useProgression } from './useProgression';

type Tab = 'daily' | 'weekly' | 'achievements';
const TABS: ReadonlyArray<{ id: Tab; label: string }> = [
  { id: 'daily', label: 'Diarias' },
  { id: 'weekly', label: 'Semanales' },
  { id: 'achievements', label: 'Logros' },
];

function QuestRow({ quest, pending, busy, onClaim }: { quest: ProgressionQuest; pending: boolean; busy: boolean; onClaim: (quest: ProgressionQuest) => void }): React.JSX.Element {
  const fraction = quest.target > 0 ? Math.min(1, quest.progress / quest.target) : 1;
  return (
    <li className={cx('quest', quest.claimed && 'is-claimed')}>
      <div className="quest-main">
        <strong>{quest.name.es}</strong>
        <span className="muted">{quest.description.es}</span>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={quest.target} aria-valuenow={Math.min(quest.progress, quest.target)}>
          <span style={{ width: `${fraction * 100}%` }} />
        </div>
        <small className="muted">{Math.min(quest.progress, quest.target)} / {quest.target}</small>
      </div>
      <div className="quest-side">
        <Badge tone="warn">+{quest.points} pts</Badge>
        {quest.claimed ? (
          <Badge tone="ok"><Check size={11} aria-hidden="true" /> Reclamada</Badge>
        ) : pending ? (
          <Badge tone="info">Reclamación enviada</Badge>
        ) : quest.completed ? (
          <Button size="sm" variant="primary" onClick={() => onClaim(quest)} disabled={busy}>Reclamar</Button>
        ) : (
          <Badge>En curso</Badge>
        )}
      </div>
    </li>
  );
}

export function QuestsPage(): React.JSX.Element {
  const { client } = useSession();
  const { notify } = useToast();
  const action = useAction();
  const progression = useProgression();
  const [tab, setTab] = useState<Tab>('daily');

  if (!progression.data) return progression.error ? <Alert tone="danger">{progression.error}</Alert> : <Loading />;
  const snapshot = progression.data.snapshot;
  const quests = snapshot ? snapshot.quests[tab] : [];
  const pending = new Set(progression.data.pendingClaims);

  const daily = snapshot?.daily;
  const claimDaily = (): void => {
    void action.run(async () => {
      await client.requestQuestClaim('daily');
      await progression.reload();
      notify('Reclamación enviada: el launcher la aplicará en cuanto esté abierto (hasta 1 minuto).');
    });
  };

  const claim = (quest: ProgressionQuest): void => {
    void action.run(async () => {
      await client.requestQuestClaim(quest.id);
      await progression.reload();
      notify('Reclamación enviada: el launcher la aplicará en cuanto esté abierto (hasta 1 minuto).');
    });
  };

  return (
    <div className="stack">
      <PageHeader title="Misiones" description="Tu progreso en las misiones del launcher. Puedes reclamarlas aquí o en el launcher." />
      {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
      {progression.data.pendingClaims.length > 0 ? <Alert tone="info" title="Reclamaciones pendientes">El launcher las aplicará cuando esté abierto con tu cuenta Klymon.</Alert> : null}
      <LauncherStats stored={progression.data} linkToQuests={false} />
      {daily ? (
        <Alert tone="info" title={`Recompensa diaria · racha de ${daily.streak} día${daily.streak === 1 ? '' : 's'}`}>
          {daily.claimed ? 'Ya la reclamaste hoy. Vuelve mañana.' : `Hoy te dan ${daily.nextReward} puntos.`}{' '}
          {daily.canClaim ? <Button size="sm" variant="primary" disabled={action.busy || pending.has('daily')} onClick={claimDaily}>{pending.has('daily') ? 'Pendiente…' : 'Reclamar'}</Button> : null}
        </Alert>
      ) : null}
      {snapshot ? (
        <>
          <div className="tabs" role="tablist" aria-label="Tipo de misión">
            {TABS.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={cx('tab', tab === item.id && 'is-active')} onClick={() => setTab(item.id)}>
                {item.label} ({snapshot.quests[item.id].length})
              </button>
            ))}
          </div>
          {quests.length === 0 ? <EmptyState title="Sin misiones en esta categoría" /> : null}
          <ul className="list">
            {quests.map((quest) => (
              <QuestRow key={quest.id} quest={quest} pending={pending.has(quest.id)} busy={action.busy} onClaim={claim} />
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
