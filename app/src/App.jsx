import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppBar, Toolbar, Typography, IconButton, Switch, FormControlLabel,
  BottomNavigation, BottomNavigationAction, Fab, Snackbar, Dialog, Button,
  Box, List, ListItemButton, ListItemIcon, ListItemText, ThemeProvider,
  createTheme, CssBaseline, useMediaQuery,
} from '@mui/material';
import ScheduleIcon from '@mui/icons-material/Schedule';
import TrainIcon from '@mui/icons-material/Train';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import StarIcon from '@mui/icons-material/Star';
import MenuIcon from '@mui/icons-material/Menu';
import RefreshIcon from '@mui/icons-material/Refresh';
import ContrastIcon from '@mui/icons-material/Contrast';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import {
  Segmented, Chips, SearchBar, HomeCards, MyStationChips, MuiList,
  StackList, CrowdCard, SheetActions, DepartCard, TimelineRow,
} from './components.jsx';

const MUI_COMPONENTS = {
  segmented: Segmented, chips: Chips, search: SearchBar,
  homeCards: HomeCards, myChips: MyStationChips, list: MuiList,
  stackList: StackList, crowd: CrowdCard, sheetActions: SheetActions,
  departCard: DepartCard, timelineRow: TimelineRow,
};

const NAV = [
  ['depart', '発車案内', 'Departures', ScheduleIcon],
  ['location', '走行位置', 'Train locations', TrainIcon],
  ['stations', '駅選択', 'Stations', StarIcon],
  ['bus', 'バス', 'Bus', DirectionsBusIcon],
  ['more', 'もっと見る', 'More', MenuIcon],
];

/* 鉄道表示ペイン。描画はエンジン（engine.js）が担い、Reactは器を提供する。
   路線図・列車カード・タイムライン等のHTMLはエンジン側コンポーネント関数が生成する。 */
function RailwayPane({ id, label, loading }) {
  const ref = useRef(null);
  useEffect(() => {
    // 初期ローディング表示のみReact外で入れ、以降はエンジンがinnerHTMLを管理する
    if (loading && ref.current && !ref.current.innerHTML) {
      ref.current.innerHTML = '<p class="loading">列車の位置を読み込んでいます…</p>';
    }
  }, [loading]);
  return <section ref={ref} className="pane" id={id} aria-label={label} />;
}

export default function App() {
  const [state, setState] = useState({
    view: 'depart', operator: 'odakyu', title: '小田急線',
    subtitle: '発車案内・列車走行位置', autoRefresh: false,
    themePref: 'auto', dark: false, lang: 'ja',
    busy: false, busyLabel: '', refreshing: false, manualRefreshing: false,
  });
  const [dialog, setDialog] = useState({ html: null, sheet: false, open: false });
  const [snack, setSnack] = useState('');
  const started = useRef(false);
  const isDesktop = useMediaQuery('(min-width:1024px)');

  useEffect(() => {
    const onState = (e) => setState((prev) => ({ ...prev, ...e.detail }));
    /* 閉じるアニメーション中は中身とシート形状を保持する。html=nullと
       sheet=falseを同時に渡すと、退出中の紙が空の中央ダイアログへ
       変形して一瞬ゴーストとして見えるため、消去はonExitedで行う。 */
    const onDialog = (e) => setDialog((prev) => (e.detail.html
      ? { ...e.detail, open: true }
      : { ...prev, open: false }));
    const onSnack = (e) => setSnack(e.detail.msg || '');
    window.addEventListener('trainapp:state', onState);
    window.addEventListener('trainapp:dialog', onDialog);
    window.addEventListener('trainapp:snack', onSnack);
    if (!started.current) {
      started.current = true;
      /* 世代ずれ自動回復（2026-12-26）: pushで旧ハッシュassetsが削除された後、
         HTTP/CDN/SWキャッシュに残った旧indexが削除済みengine-*.jsを参照して
         初期化に失敗することがよくあった。失敗したらキャッシュを迂回する
         クエリ付きで読み直す。無限リロード防止に10分で2回まで。 */
      const recoverFromStaleAssets = (err) => {
        let stamps = [];
        try { stamps = JSON.parse(sessionStorage.getItem('engine-recovery') || '[]'); } catch (e) { stamps = []; }
        const now = Date.now();
        stamps = stamps.filter((t) => now - t < 10 * 60 * 1000);
        if (stamps.length >= 2) {
          setSnack('初期化に失敗しました: ' + err.message);
          return;
        }
        stamps.push(now);
        try { sessionStorage.setItem('engine-recovery', JSON.stringify(stamps)); } catch (e) { /* noop */ }
        setSnack('新しい版を読み込み直しています…');
        const url = new URL(location.href);
        url.searchParams.set('reload', String(now));
        setTimeout(() => location.replace(url.href), 600);
      };
      window.addEventListener('vite:preloadError', (e) => {
        e.preventDefault();
        recoverFromStaleAssets(new Error('preload failed'));
      });
      // DOM（ペイン等）が揃ってからエンジンを起動する
      import('./engine.js').then(() => {
        // 自動回復用のクエリは成功したらURLから消す
        if (new URL(location.href).searchParams.has('reload')) {
          const url = new URL(location.href);
          url.searchParams.delete('reload');
          window.history.replaceState(null, '', url.href);
        }
        const s = window.__trainApp?.getState?.();
        if (s) setState((prev) => ({ ...prev, ...s }));
      }).catch(recoverFromStaleAssets);
      if ('serviceWorker' in navigator) {
        const registerSw = () => {
          // sw.js自体がHTTPキャッシュ（max-age=14400）に乗ると更新が
          // 何時間も届かず古い版が見え続けるため、更新確認は常に
          // ネットワークへ行かせ、新SWが有効になったら再読み込みする。
          // 以前はセッション中1回だけの再読み込みで、同日複数回pushされると
          // 2回目以降の更新が取り込まれず世代ずれが残ったため、時間間隔で制限する。
          let regPromise = null;
          const checkUpdate = () => {
            if (!regPromise) {
              regPromise = navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
            }
            regPromise.then((reg) => reg.update()).catch(() => {});
          };
          checkUpdate();
          let lastCheck = Date.now();
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && Date.now() - lastCheck > 5 * 60 * 1000) {
              lastCheck = Date.now();
              checkUpdate();
            }
          });
          navigator.serviceWorker.addEventListener('controllerchange', () => {
            const last = Number(sessionStorage.getItem('sw-reloaded-at') || 0);
            if (Date.now() - last < 15000) return;
            try { sessionStorage.setItem('sw-reloaded-at', String(Date.now())); } catch (e) { /* noop */ }
            location.reload();
          });
        };
        if (document.readyState === 'complete') registerSw();
        else window.addEventListener('load', registerSw);
      }
    }
    return () => {
      window.removeEventListener('trainapp:state', onState);
      window.removeEventListener('trainapp:dialog', onDialog);
      window.removeEventListener('trainapp:snack', onSnack);
    };
  }, []);

  /* デジタル庁デザインシステム（DADS β版）準拠テーマ。
     色・角丸・エレベーションは公式デザイントークン
     @digital-go-jp/design-tokens 2.1.0 の実値（Blue-900 #0017c1 等）。
     コンポーネント寸法は公式サンプル実装（Button/Input/Tab/MenuList/
     ModalDialog/NotificationBanner/Switch）の値に合わせる。
     ダークモードはDADSに規定が無いため、同じグレースケール・Blue階調
     からコントラスト比を満たすよう派生させた（逸脱としてREADMEに明記）。 */
  const theme = useMemo(() => {
    const dark = state.dark;
    const focusVisible = {
      outline: '4px solid #000000', outlineOffset: 2,
      boxShadow: '0 0 0 2px #ffd43d',
    };
    return createTheme({
      palette: {
        mode: dark ? 'dark' : 'light',
        primary: {
          main: dark ? '#9db7f9' : '#0017c1', // Blue-300 / Blue-900(key)
          dark: dark ? '#7096f8' : '#00118f', // Blue-400 / Blue-1000
          light: dark ? '#c5d7fb' : '#264af4', // Blue-200 / Blue-700
          contrastText: dark ? '#000060' : '#ffffff',
        },
        secondary: {
          main: dark ? '#cccccc' : '#4d4d4d', // Gray-200 / Gray-700
          contrastText: dark ? '#1a1a1a' : '#ffffff',
        },
        secondaryContainer: {
          main: dark ? '#0017c1' : '#d9e6ff', // Blue-900 / Blue-100
          contrastText: dark ? '#ffffff' : '#00118f',
        },
        onSecondaryContainer: { main: dark ? '#ffffff' : '#00118f' },
        error: {
          main: dark ? '#ff9696' : '#ec0000', // Red-300 / semantic-error-1
          dark: dark ? '#ff7171' : '#ce0000',
          contrastText: dark ? '#620000' : '#ffffff',
        },
        warning: { main: dark ? '#ffd43d' : '#927200', contrastText: dark ? '#1a1a1a' : '#ffffff' },
        success: { main: dark ? '#71c598' : '#197a4b', contrastText: dark ? '#032213' : '#ffffff' },
        text: {
          primary: dark ? '#f2f2f2' : '#1a1a1a', // Gray-50 / Gray-900
          secondary: dark ? '#cccccc' : '#4d4d4d', // Gray-200 / Gray-700
          disabled: dark ? '#7f7f7f' : '#949494', // Gray-500 / Gray-420
        },
        divider: dark ? '#4d4d4d' : '#cccccc',
        background: {
          default: dark ? '#1a1a1a' : '#ffffff',
          paper: dark ? '#333333' : '#ffffff',
        },
        action: {
          hover: dark ? 'rgba(255,255,255,0.08)' : '#f2f2f2', // Gray-50
          selected: dark ? '#0017c1' : '#d9e6ff', // Blue-900 / Blue-100
          disabledBackground: dark ? '#333333' : '#f2f2f2',
          disabled: dark ? '#7f7f7f' : '#b3b3b3',
        },
      },
      shape: { borderRadius: 8 },
      typography: {
        fontFamily: '"Noto Sans JP","Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic",Meiryo,sans-serif',
        fontSize: 16,
        fontWeightRegular: 400,
        fontWeightMedium: 400,
        fontWeightBold: 700,
        h1: { fontSize: 28, fontWeight: 700, lineHeight: 1.5, letterSpacing: '0.02em' },
        h2: { fontSize: 24, fontWeight: 700, lineHeight: 1.5, letterSpacing: '0.02em' },
        h3: { fontSize: 20, fontWeight: 700, lineHeight: 1.5, letterSpacing: '0.02em' },
        h4: { fontSize: 20, fontWeight: 700, lineHeight: 1.6, letterSpacing: '0.02em' },
        h5: { fontSize: 16, fontWeight: 700, lineHeight: 1.7, letterSpacing: '0.02em' },
        h6: { fontSize: 16, fontWeight: 700, lineHeight: 1.7, letterSpacing: '0.02em' },
        subtitle1: { fontSize: 16, lineHeight: 1.7 },
        subtitle2: { fontSize: 14, lineHeight: 1.5 },
        body1: { fontSize: 17, lineHeight: 1.7, letterSpacing: '0.02em' }, // Std-17N-170
        body2: { fontSize: 16, lineHeight: 1.7 },
        caption: { fontSize: 14, lineHeight: 1.5 },
        button: { fontSize: 16, fontWeight: 700, lineHeight: 1, letterSpacing: 0, textTransform: 'none' },
        overline: { fontSize: 14, fontWeight: 700, lineHeight: 1.5, letterSpacing: 0 },
      },
      shadows: [
        'none',
        '0 2px 8px 1px rgba(0,0,0,0.1), 0 1px 5px 0 rgba(0,0,0,0.3)', // elevation-1
        '0 2px 12px 2px rgba(0,0,0,0.1), 0 1px 6px 0 rgba(0,0,0,0.3)', // elevation-2
        '0 4px 16px 3px rgba(0,0,0,0.1), 0 1px 6px 0 rgba(0,0,0,0.3)', // elevation-3
        '0 6px 20px 4px rgba(0,0,0,0.1), 0 2px 6px 0 rgba(0,0,0,0.3)', // elevation-4
        '0 8px 24px 5px rgba(0,0,0,0.1), 0 2px 10px 0 rgba(0,0,0,0.3)', // elevation-5
        '0 10px 30px 6px rgba(0,0,0,0.1), 0 3px 12px 0 rgba(0,0,0,0.3)', // elevation-6
        '0 12px 36px 7px rgba(0,0,0,0.1), 0 3px 14px 0 rgba(0,0,0,0.3)', // elevation-7
        '0 14px 40px 7px rgba(0,0,0,0.1), 0 3px 16px 0 rgba(0,0,0,0.3)', // elevation-8
        ...Array(16).fill('0 14px 40px 7px rgba(0,0,0,0.1), 0 3px 16px 0 rgba(0,0,0,0.3)'),
      ],
      components: {
        MuiCssBaseline: {
          styleOverrides: {
            body: { fontSize: 17, lineHeight: 1.7, letterSpacing: '0.02em' },
          },
        },
        MuiButton: {
          defaultProps: { disableElevation: true },
          styleOverrides: {
            root: {
              // Button md: min 96x48, radius-8, oln-16B-100
              minWidth: 96, minHeight: 48, borderRadius: 8,
              padding: '8px 16px', gap: 4,
              '&:hover': { textDecoration: 'underline', textUnderlineOffset: 3 },
              '&:focus-visible': focusVisible,
              '&.Mui-focusVisible': { ...focusVisible, boxShadow: '0 0 0 6px #ffd43d' },
            },
            sizeLarge: { minWidth: 136, minHeight: 56, padding: '12px 16px' },
            sizeSmall: { minWidth: 80, minHeight: 36, borderRadius: 6, padding: '2px 12px' },
            contained: {
              // solid-fill: key-900 / hover key-1000 / active key-1200
              backgroundColor: dark ? '#264af4' : '#0017c1', color: '#ffffff',
              border: '4px double transparent', padding: '4px 12px',
              '&:hover': { backgroundColor: dark ? '#3460fb' : '#00118f' },
              '&:active': { backgroundColor: dark ? '#4979f5' : '#000060' },
              '&.Mui-disabled': {
                backgroundColor: dark ? '#4d4d4d' : '#b3b3b3',
                color: dark ? '#cccccc' : '#f2f2f2',
              },
            },
            containedSizeLarge: { padding: '8px 12px' },
            containedSizeSmall: { padding: '0 8px' },
            outlined: {
              // outline: 白地・key-900文字/枠、hover key-200、active key-300
              backgroundColor: dark ? '#1a1a1a' : '#ffffff',
              color: dark ? '#9db7f9' : '#0017c1',
              border: `1px solid ${dark ? '#9db7f9' : '#0017c1'}`,
              '&:hover': {
                backgroundColor: dark ? '#000071' : '#c5d7fb',
                color: dark ? '#c5d7fb' : '#00118f',
                border: `1px solid ${dark ? '#c5d7fb' : '#00118f'}`,
              },
              '&:active': { backgroundColor: dark ? '#00118f' : '#9db7f9' },
            },
            text: {
              color: dark ? '#9db7f9' : '#0017c1', textDecoration: 'underline',
              textUnderlineOffset: 3,
              '&:hover': { backgroundColor: dark ? '#000071' : '#e8f1fe', textDecorationThickness: 3 },
              '&:active': { backgroundColor: dark ? '#00118f' : '#d9e6ff' },
              '&:focus-visible': { ...focusVisible, backgroundColor: '#ffd43d', color: '#00118f' },
            },
          },
        },
        MuiIconButton: {
          styleOverrides: {
            root: {
              width: 44, height: 44, borderRadius: 6,
              border: '1px solid transparent', color: dark ? '#f2f2f2' : '#333333',
              '&:hover': {
                backgroundColor: dark ? '#333333' : '#f2f2f2',
                borderColor: dark ? '#f2f2f2' : '#000000',
              },
              '&:focus-visible': focusVisible,
            },
            sizeSmall: { width: 44, height: 44 },
          },
        },
        MuiChip: {
          styleOverrides: {
            root: {
              // 選択チップはButton sm相当（80x36・radius-6・16B）
              height: 36, minWidth: 80, borderRadius: 6,
              fontSize: 16, fontWeight: 700, lineHeight: 1,
              '&:focus-visible': focusVisible,
            },
            label: { paddingLeft: 12, paddingRight: 12 },
            outlined: {
              backgroundColor: dark ? '#1a1a1a' : '#ffffff',
              color: dark ? '#9db7f9' : '#0017c1',
              border: `1px solid ${dark ? '#9db7f9' : '#0017c1'}`,
              '&:hover': { backgroundColor: dark ? '#000071' : '#c5d7fb' },
            },
            filledPrimary: {
              backgroundColor: dark ? '#264af4' : '#0017c1', color: '#ffffff',
              '&:hover': { backgroundColor: dark ? '#3460fb' : '#00118f' },
            },
          },
        },
        MuiToggleButton: {
          styleOverrides: {
            root: {
              // Tab: 白地・Gray-420枠・dns-16N-120・選択時は上辺6px key-900＋太字
              minHeight: 52, padding: '16px', borderRadius: 0,
              fontSize: 16, fontWeight: 400, lineHeight: 1.2, letterSpacing: 0,
              textTransform: 'none',
              color: dark ? '#f2f2f2' : '#333333',
              backgroundColor: dark ? '#1a1a1a' : '#ffffff',
              border: `1px solid ${dark ? '#666666' : '#949494'}`,
              '&:hover': {
                backgroundColor: dark ? '#333333' : '#f2f2f2',
                textDecoration: 'underline', textUnderlineOffset: 3,
              },
              '&.Mui-selected': {
                backgroundColor: dark ? '#1a1a1a' : '#ffffff',
                color: dark ? '#ffffff' : '#1a1a1a', fontWeight: 700,
                boxShadow: `inset 0 6px 0 ${dark ? '#7096f8' : '#0017c1'}`,
                '&:hover': { backgroundColor: dark ? '#1a1a1a' : '#ffffff' },
              },
              '&:focus-visible': { ...focusVisible, zIndex: 1 },
            },
          },
        },
        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              // Input lg: h-56・radius-8・枠Gray-600・px-16 py-12・16N
              borderRadius: 8, backgroundColor: dark ? '#1a1a1a' : '#ffffff',
              fontSize: 16, lineHeight: 1,
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: dark ? '#949494' : '#666666', borderWidth: 1,
              },
              '&:hover .MuiOutlinedInput-notchedOutline': {
                borderColor: dark ? '#ffffff' : '#000000',
              },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: dark ? '#949494' : '#666666', borderWidth: 1,
              },
              '&.Mui-focused': focusVisible,
              '&.Mui-error .MuiOutlinedInput-notchedOutline': {
                borderColor: dark ? '#ff9696' : '#ec0000',
              },
            },
            input: { padding: '12px 16px', color: dark ? '#f2f2f2' : '#333333' },
          },
        },
        MuiCard: {
          styleOverrides: {
            root: {
              // Card作例: radius-16・Gray-420枠・影なし（elevation 0）
              borderRadius: 16, boxShadow: 'none',
              border: `1px solid ${dark ? '#666666' : '#949494'}`,
              backgroundColor: dark ? '#262626' : '#ffffff',
            },
          },
        },
        MuiListItemButton: {
          styleOverrides: {
            root: {
              // MenuList regular: min-h-44・px-16 py-10・dns-16N-130・radius-8
              minHeight: 44, padding: '10px 16px', borderRadius: 8,
              fontSize: 16, lineHeight: 1.3,
              '&:hover': { backgroundColor: dark ? '#333333' : '#f2f2f2' },
              '&.Mui-selected': {
                backgroundColor: dark ? '#0017c1' : '#d9e6ff',
                color: dark ? '#ffffff' : '#00118f', fontWeight: 700,
                '&:hover': { backgroundColor: dark ? '#00118f' : '#e8f1fe' },
              },
              '&:focus-visible': { ...focusVisible, backgroundColor: '#ffd43d', color: '#1a1a1a' },
            },
          },
        },
        MuiDivider: {
          styleOverrides: { root: { borderColor: dark ? '#4d4d4d' : '#949494' } },
        },
        MuiDialog: {
          styleOverrides: {
            paper: {
              // ModalDialog: radius-8・黒枠・elevation-3
              borderRadius: 8, border: `1px solid ${dark ? '#f2f2f2' : '#000000'}`,
              boxShadow: '0 4px 16px 3px rgba(0,0,0,0.1), 0 1px 6px 0 rgba(0,0,0,0.3)',
              backgroundColor: dark ? '#1a1a1a' : '#ffffff',
            },
          },
        },
        MuiBackdrop: {
          styleOverrides: { root: { backgroundColor: 'rgba(0,0,0,0.6)' } }, // opacity-gray-600
        },
        MuiSnackbarContent: {
          styleOverrides: {
            root: {
              borderRadius: 8, fontSize: 16, lineHeight: 1.5, padding: '16px 24px',
              backgroundColor: dark ? '#f2f2f2' : '#1a1a1a',
              color: dark ? '#1a1a1a' : '#ffffff',
              boxShadow: '0 4px 16px 3px rgba(0,0,0,0.1), 0 1px 6px 0 rgba(0,0,0,0.3)',
            },
          },
        },
        MuiBottomNavigation: {
          styleOverrides: {
            root: {
              backgroundColor: dark ? '#1a1a1a' : '#ffffff',
              borderTop: `1px solid ${dark ? '#666666' : '#949494'}`,
            },
          },
        },
        MuiBottomNavigationAction: {
          styleOverrides: {
            root: {
              // HorizontalMenu current: key-1000太字＋key-900の下辺4px（下部ナビでは上辺）
              minWidth: 0, padding: '8px 4px',
              color: dark ? '#cccccc' : '#4d4d4d',
              '& .MuiBottomNavigationAction-label': { fontSize: 14, lineHeight: 1.5, marginTop: 2 },
              '&.Mui-selected': {
                color: dark ? '#9db7f9' : '#00118f', fontWeight: 700,
                boxShadow: `inset 0 4px 0 ${dark ? '#7096f8' : '#0017c1'}`,
                '& .MuiBottomNavigationAction-label': { fontSize: 14, fontWeight: 700 },
              },
              '&:hover': { backgroundColor: dark ? '#333333' : '#f2f2f2' },
              '&:focus-visible': focusVisible,
            },
          },
        },
        MuiFab: {
          styleOverrides: {
            root: {
              // DADSにFABは無いためButton lg寸法（56px・radius-8・solid-fill）に寄せる
              minWidth: 56, width: 'auto', height: 56, padding: '0 20px', borderRadius: 8, whiteSpace: 'nowrap',
              backgroundColor: dark ? '#264af4' : '#0017c1', color: '#ffffff',
              border: '4px double transparent',
              boxShadow: '0 2px 12px 2px rgba(0,0,0,0.1), 0 1px 6px 0 rgba(0,0,0,0.3)',
              '&:hover': { backgroundColor: dark ? '#3460fb' : '#00118f' },
              '&:active': { backgroundColor: dark ? '#4979f5' : '#000060' },
              '&:focus-visible': focusVisible,
            },
          },
        },
        MuiSwitch: {
          styleOverrides: {
            root: { width: 64, height: 44, padding: 4 },
            switchBase: {
              padding: 10, // thumb 24px の中心をトラック(56x36)に合わせる
              '&.Mui-checked': {
                transform: 'translateX(20px)', color: dark ? '#9db7f9' : '#0017c1',
                '& + .MuiSwitch-track': {
                  backgroundColor: dark ? '#000071' : '#e8f1fe', opacity: 1,
                  borderColor: dark ? '#7096f8' : '#0017c1',
                },
              },
              '&:focus-visible': focusVisible,
            },
            thumb: {
              width: 24, height: 24, boxShadow: 'none',
              backgroundColor: dark ? '#cccccc' : '#333333',
            },
            track: {
              // Switch On/Off: w-56・枠2px Gray-600・白地・p-4
              width: 56, height: 36, borderRadius: 999, opacity: 1,
              backgroundColor: dark ? '#1a1a1a' : '#ffffff',
              border: `2px solid ${dark ? '#949494' : '#666666'}`,
              boxSizing: 'border-box',
            },
          },
        },
        MuiFormControlLabel: {
          styleOverrides: { label: { fontSize: 16, lineHeight: 1.5 } },
        },
      },
    });
  }, [state.dark]);

  /* エンジンが置いた <div data-mui> プレースホルダへMUIコンポーネントをマウントする。
     propsはJSON、コールバックは window.__muiCallbacks[id]（引数はJSON化可能な値）。 */
  const muiRoots = useRef(new Map());
  useEffect(() => {
    const renderEl = (el) => {
      const type = el.dataset.mui;
      const Comp = MUI_COMPONENTS[type];
      if (!Comp) return;
      let props = {};
      try { props = JSON.parse(el.dataset.props || '{}'); } catch (e) { props = {}; }
      const cb = window.__muiCallbacks?.[el.dataset.muiId];
      const handlers = {
        onChange: (v) => cb?.(v),
        onInput: (v) => cb?.(v),
        onPick: (v) => cb?.('pick', v),
        onChoice: (i, j) => cb?.('choice', i, j),
        onStar: (i) => cb?.('star', i),
        onClose: () => cb?.('close'),
        onToggle: () => cb?.('toggle'),
      };
      let root = muiRoots.current.get(el);
      if (!root) { root = createRoot(el); muiRoots.current.set(el, root); }
      /* 同期描画する。非同期のままだとinnerHTML差し替え直後の空プレースホルダが
         1フレーム描画され、更新のたびに白画面が挟まってちらつく
         （2026-12-22実測: 手動・自動更新ともカード0件のフレームが発生）。 */
      flushSync(() => {
        root.render(
          <ThemeProvider theme={theme}>
            <Comp {...props} {...handlers} />
          </ThemeProvider>,
        );
      });
      el.dataset.mounted = '1';
    };
    const scan = () => {
      document.querySelectorAll('[data-mui]').forEach((el) => {
        if (!el.dataset.mounted) renderEl(el);
      });
      // 切断されたルートを掃除する
      muiRoots.current.forEach((root, el) => {
        if (!el.isConnected) {
          try { root.unmount(); } catch (e) { /* noop */ }
          muiRoots.current.delete(el);
          if (el.dataset.muiId && window.__muiCallbacks) {
            delete window.__muiCallbacks[el.dataset.muiId];
          }
        }
      });
    };
    scan();
    /* MutationObserverのコールバックは描画前のマイクロタスクで走るため、
       ここで同期マウントすれば空プレースホルダが画面に出る前に埋まる。
       rAFへ遅らせると白いフレームが挟まる（ちらつきの原因だった）。 */
    let scanning = false;
    const obs = new MutationObserver(() => {
      if (scanning) return;
      scanning = true;
      try { scan(); } finally { scanning = false; }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [theme]);

  const app = () => window.__trainApp;
  const themeIcon = state.themePref === 'dark' ? <DarkModeIcon />
    : state.themePref === 'light' ? <LightModeIcon /> : <ContrastIcon />;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static" elevation={0} color="default"
        sx={{
          bgcolor: 'background.paper', color: 'text.primary',
          // 見出しの飾り罫（rule-4）相当。色は路線色を維持する（鉄道情報）
          borderBottom: '4px solid var(--line-color)',
        }}>
        <Toolbar sx={{ gap: 0.5, px: { xs: 2, sm: 3 }, py: 0, minHeight: 56,
          flexWrap: 'nowrap', alignItems: 'center' }}>
          <Box className="titles" sx={{ flex: '1 1 auto', minWidth: 0 }}>
            <Typography variant="h6" component="h1" id="appTitle" noWrap
              sx={{ fontSize: 20, fontWeight: 700, lineHeight: 1.4, letterSpacing: '0.02em' }}>
              {state.title}
            </Typography>
            <Typography variant="body2" id="appSubtitle" color="text.secondary" noWrap
              sx={{ display: { xs: 'none', sm: 'block' }, fontSize: 14, lineHeight: 1.4 }}>
              {state.subtitle}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'nowrap', gap: 0.5, alignItems: 'center', flexShrink: 0 }}
            role="group" aria-label="表示設定">
            {state.view !== 'bus' && (
            <FormControlLabel
              sx={{ mr: 0, minHeight: 48 }}
              control={(
                <Switch checked={!!state.autoRefresh}
                  onChange={(e) => app()?.setAuto(e.target.checked)}
                  inputProps={{ 'aria-label': '自動更新' }} />
              )}
              label={(
                <Typography sx={{ fontSize: 14, lineHeight: 1.5, whiteSpace: 'nowrap' }} color="text.primary">
                  自動更新
                </Typography>
              )}
              labelPlacement="start"
            />
            )}
            <IconButton aria-label={`テーマ切替（現在: ${({ auto: '自動', light: 'ライト', dark: 'ダーク' })[state.themePref]}）`}
              title={`テーマ: ${({ auto: '自動', light: 'ライト', dark: 'ダーク' })[state.themePref]}`}
              onClick={() => app()?.cycleTheme()}
              sx={{ width: 44, height: 44, border: '1px solid', borderColor: 'divider',
                borderRadius: '6px', transition: 'none',
                '&:focus-visible': { outline: '4px solid #000', outlineOffset: 2, boxShadow: '0 0 0 6px #ffd43d' } }}>
              {themeIcon}
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <main>
        <Box component="nav" id="navrail" aria-label="メイン">
          <List sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, p: 0 }}>
            {NAV.map(([view, label, labelEn, Icon]) => (
              <ListItemButton key={view} selected={state.view === view}
                onClick={() => app()?.setView(view)}>
                <ListItemIcon><Icon /></ListItemIcon>
                <ListItemText primary={label}
                  primaryTypographyProps={{ fontSize: 14, lineHeight: 1.5, textAlign: 'center' }} />
              </ListItemButton>
            ))}
          </List>
        </Box>
        <RailwayPane id="pane-location" label="列車走行位置" loading />
        <RailwayPane id="pane-depart" label="発車案内" loading />
        <RailwayPane id="pane-stations" label="駅選択" loading />
        <RailwayPane id="pane-bus" label="バス接近情報" />
        <RailwayPane id="pane-more" label="もっと見る" />
        <RailwayPane id="pane-home" label="会社選択" loading />
        <RailwayPane id="pane-lines" label="路線選択" loading />
      </main>

      {!isDesktop && (
        <BottomNavigation id="navbar" aria-label="メイン" showLabels
          value={NAV.some(([v]) => v === state.view) ? state.view : false}
          onChange={(_, v) => app()?.setView(v)}>
          {NAV.map(([view, label, labelEn, Icon]) => (
            <BottomNavigationAction key={view} value={view} label={label} icon={<Icon />} />
          ))}
        </BottomNavigation>
      )}

      {(state.busy || state.manualRefreshing) && (
        <div className="busy-bar" role="progressbar" aria-label="読み込み中" />
      )}
      {state.busy && (
        <div className="busy-overlay" role="status" aria-live="polite">
          <p className="loading">{state.busyLabel || '読み込んでいます…'}</p>
        </div>
      )}

      {state.view !== 'bus' && (
      <Fab color="primary" variant="extended"
        aria-label="今すぐ更新"
        aria-busy={state.refreshing || undefined}
        className={state.refreshing ? 'fab-refreshing' : undefined}
        onClick={() => app()?.refresh(true)}
        sx={{
          position: 'fixed', right: 16, zIndex: 40, gap: 1,
          minHeight: 56, borderRadius: '8px', fontSize: 16, fontWeight: 700,
          textTransform: 'none',
          bottom: isDesktop ? 24 : 'calc(96px + env(safe-area-inset-bottom))',
        }}>
        <RefreshIcon />
        更新
      </Fab>
      )}

      <Dialog
        disableScrollLock
        open={dialog.open}
        onClose={() => window.closeDialog?.()}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          className: dialog.sheet ? 'dialog mui-sheet-paper' : 'dialog mui-dialog-paper',
          sx: dialog.sheet
            ? { position: 'fixed', bottom: 0, m: 0, maxHeight: '92vh', width: '100%' }
            : { maxHeight: '92vh' },
        }}
        sx={dialog.sheet ? { '& .MuiDialog-container': { alignItems: 'flex-end' } } : undefined}
        TransitionProps={{
          onExited: () => setDialog({ html: null, sheet: false, open: false }),
        }}
      >
        <div dangerouslySetInnerHTML={{ __html: dialog.html || '' }} />
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={3200} message={snack}
        onClose={() => setSnack('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        sx={{ bottom: isDesktop ? 24 : 'calc(88px + env(safe-area-inset-bottom))',
          left: isDesktop ? 112 : 16, right: 96, pointerEvents: 'none' }} />
    </ThemeProvider>
  );
}
