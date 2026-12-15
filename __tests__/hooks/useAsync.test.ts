import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useAsync } from '../../src/hooks/useAsync';

const FALLBACK = 'Chargement impossible.';
const apiFailure = (message?: string) => ({ response: { status: 500, data: { message } } });

describe('useAsync', () => {
  it('charge la ressource au montage', async () => {
    const loader = jest.fn().mockResolvedValue(['a']);
    const { result } = await renderHook(() => useAsync(loader, FALLBACK));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual(['a']);
    expect(result.current.error).toBeNull();
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('utilise le message par défaut quand l’API n’en donne pas', async () => {
    const loader = jest.fn().mockRejectedValue(apiFailure());
    const { result } = await renderHook(() => useAsync(loader, FALLBACK));

    await waitFor(() => expect(result.current.error).toBe(FALLBACK));
    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('garde les données affichées si le rechargement échoue, puis efface l’erreur', async () => {
    const loader = jest
      .fn()
      .mockResolvedValueOnce('v1')
      .mockRejectedValueOnce(apiFailure('Service indisponible.'))
      .mockResolvedValueOnce('v2');
    const { result } = await renderHook(() => useAsync(loader, FALLBACK));
    await waitFor(() => expect(result.current.data).toBe('v1'));

    await act(() => result.current.reload());
    expect(result.current.data).toBe('v1');
    expect(result.current.error).toBe('Service indisponible.');
    expect(result.current.refreshing).toBe(false);

    await act(() => result.current.reload());
    expect(result.current.data).toBe('v2');
    expect(result.current.error).toBeNull();
  });

  it('permet de modifier les données sans nouvel appel', async () => {
    const loader = jest.fn().mockResolvedValue([1]);
    const { result } = await renderHook(() => useAsync<number[]>(loader, FALLBACK));
    await waitFor(() => expect(result.current.data).toEqual([1]));

    await act(() => result.current.setData((current) => [...(current ?? []), 2]));
    expect(result.current.data).toEqual([1, 2]);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('ignore la réponse de l’ancienne ressource quand elle arrive en retard', async () => {
    let resolveOld: (value: string) => void = () => undefined;
    const oldLoader = () => new Promise<string>((resolve) => (resolveOld = resolve));
    const newLoader = () => Promise.resolve('nouveau');
    const { result, rerender } = await renderHook(
      ({ loader }: { loader: () => Promise<string> }) => useAsync(loader, FALLBACK),
      { initialProps: { loader: oldLoader } },
    );

    await rerender({ loader: newLoader });
    await waitFor(() => expect(result.current.data).toBe('nouveau'));
    await act(async () => resolveOld('ancien'));

    expect(result.current.data).toBe('nouveau');
  });
});
