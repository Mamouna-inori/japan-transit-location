/**
 * My駅の保存層。
 *
 * 現在は localStorage 実装。将来 Firebase Auth + Firestore で同期する場合は、
 * 同じインターフェース（load/save/subscribe）を実装したアダプタに差し替える。
 *
 * 想定するFirestore構成:
 *   users/{uid}/myStations/{operator}  -> { items: [...], updatedAt: serverTimestamp }
 * ログイン前はlocalStorage、ログイン後にFirestoreへ移行（初回はローカル分をマージ）。
 * セキュリティルールは request.auth.uid == uid のみ読み書き可とする。
 */
const KEYS = {
  odakyu: 'myStations',
  keio: 'myStationsKeio',
  jr: 'myStationsJr',
  toei: 'myStationsToei',
  sotetsu: 'myStationsSotetsu',
  seibu: 'myStationsSeibu',
  keisei: 'myStationsKeisei',
  keikyu: 'myStationsKeikyu',
  tx: 'myStationsTx',
  yokohama: 'myStationsYokohama',
  metro: 'myStationsMetro',
};
const PREFIX = 'odakyuM3.';

const listeners = new Set();
function notify(operator, items) {
  for (const fn of listeners) {
    try { fn(operator, items); } catch (e) { /* noop */ }
  }
}

export const localMyStationStore = {
  load(operator) {
    try {
      const v = localStorage.getItem(PREFIX + (KEYS[operator] || operator));
      const parsed = v == null ? [] : JSON.parse(v);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  },
  save(operator, items) {
    try {
      localStorage.setItem(PREFIX + (KEYS[operator] || operator), JSON.stringify(items));
    } catch (e) { /* noop */ }
    notify(operator, items);
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

/**
 * 将来のFirestore実装の差し替え口。現時点では未実装のため、
 * 呼ばれた場合はlocalStorage実装を返す（ログイン機能追加時に実装する）。
 */
export function createFirestoreMyStationStore(/* { db, uid } */) {
  return localMyStationStore;
}

export const myStationStore = localMyStationStore;
