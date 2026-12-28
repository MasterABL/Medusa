/**
 * Estados operacionais explícitos para impedir que "sem leitura", "carregando",
 * "vazio" e "indisponível" virem zero falso na interface.
 */

export type OperationalDataStatus = 'unknown' | 'loading' | 'empty' | 'ready' | 'unavailable';

export interface OperationalDataState<T> {
  status: OperationalDataStatus;
  data: T | null;
  reason?: string;
  updatedAt?: string | null;
}

export function deriveCollectionState<T>(params: {
  initialized: boolean;
  loading: boolean;
  error?: string | null;
  items: T[] | null | undefined;
  updatedAt?: string | null;
}): OperationalDataState<T[]> {
  if (params.loading) {
    return { status: 'loading', data: params.items ?? null, reason: 'Carregando dados...', updatedAt: params.updatedAt };
  }
  if (params.error) {
    return { status: 'unavailable', data: null, reason: params.error, updatedAt: params.updatedAt };
  }
  if (!params.initialized || params.items === null || params.items === undefined) {
    return { status: 'unknown', data: null, reason: 'Sem leitura confirmada ainda.', updatedAt: params.updatedAt };
  }
  if (params.items.length === 0) {
    return { status: 'empty', data: [], reason: 'Nenhum registro encontrado.', updatedAt: params.updatedAt };
  }
  return { status: 'ready', data: params.items, updatedAt: params.updatedAt };
}
