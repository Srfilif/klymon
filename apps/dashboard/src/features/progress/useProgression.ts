import { useApiResource, type Resource } from '../../core/useApiResource';
import type { StoredProgression } from '@klymon/api-client';

/** Last progression report from the launcher (stats, quests, shop). Display only. */
export function useProgression(): Resource<StoredProgression> {
  return useApiResource((client) => client.progression());
}
