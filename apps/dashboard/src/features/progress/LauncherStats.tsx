import { Link } from 'react-router-dom';
import type { StoredProgression } from '@klymon/api-client';
import { formatDuration, formatRelative } from '../../core/format';
import { Section, Stat } from '../../ui';

/** Level, play time and streak as reported by the launcher; a gentle hint when nothing has been synced yet. */
export function LauncherStats({ stored, linkToQuests = true }: { stored: StoredProgression; linkToQuests?: boolean }): React.JSX.Element {
  const snapshot = stored.snapshot;
  if (!snapshot) {
    return (
      <Section id="launcher-stats" title="Estadísticas del launcher" description="Aún no hay datos.">
        <p className="muted">Abre el launcher con esta cuenta Klymon y aparecerán aquí tu nivel, tiempo de juego y misiones.</p>
      </Section>
    );
  }
  const { profile } = snapshot;
  const fraction = profile.neededForLevel > 0 ? Math.min(1, profile.intoLevel / profile.neededForLevel) : 1;
  return (
    <Section
      id="launcher-stats"
      title="Estadísticas del launcher"
      description={`Reportado por el launcher ${stored.updatedAt ? formatRelative(stored.updatedAt) : ''}. No se puede verificar desde aquí.`}
      actions={linkToQuests ? <Link to="/quests">Ver misiones</Link> : undefined}
    >
      <div className="level-card">
        <div className="level-badge" aria-label={`Nivel ${profile.level}`}>{profile.level}</div>
        <div className="level-body">
          <strong>Nivel {profile.level} {profile.rankPrefix}</strong>
          {profile.title ? <span className="muted">{profile.title.es}</span> : null}
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={profile.neededForLevel} aria-valuenow={profile.intoLevel}>
            <span style={{ width: `${fraction * 100}%` }} />
          </div>
          <small className="muted">{profile.intoLevel} / {profile.neededForLevel} puntos para el nivel {profile.level + 1}</small>
        </div>
      </div>
      <div className="stats">
        <Stat label="Tiempo de juego" value={formatDuration(profile.playSeconds)} />
        <Stat label="Sesiones" value={profile.sessions} hint={`${profile.daysUsed} días distintos`} />
        <Stat label="Racha" value={`${profile.streakCount} d`} />
        <Stat label="Puntos del launcher" value={profile.balance} hint={`${profile.lifetimePoints} acumulados`} />
      </div>
    </Section>
  );
}
