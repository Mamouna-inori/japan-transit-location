import React, { useEffect, useRef, useState } from 'react';
import {
  ToggleButton, ToggleButtonGroup, Chip, TextField, InputAdornment, IconButton,
  Card, CardActionArea, Box, Typography, List, ListItemButton, ListItemText,
  ListItemIcon, Divider, Button, Collapse,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';

/* エンジン（engine.js）のプレースホルダ <div data-mui="..."> にマウントされる
   MUIコンポーネント群。propsはJSON、コールバックは window.__muiCallbacks[id]。
   鉄道表示部（列車カード・発車行・タイムライン）もここにJSX化していく。 */

export function Segmented({ options, value, onChange, label, scrollable }) {
  const boxRef = useRef(null);
  useEffect(() => {
    if (!scrollable || !boxRef.current) return;
    const el = boxRef.current.querySelector('[aria-pressed="true"]');
    if (el) {
      /* ページ全体を縦スクロールさせないよう、タブ列の中だけ横に寄せる */
      const box = boxRef.current;
      box.scrollLeft = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
    }
  }, [value, scrollable]);
  return (
    <Box ref={boxRef} sx={{
      px: 2, pt: 1, pb: scrollable ? 1 : 0,
      /* 地域タブ等は改行せず1列で横スクロール（2027-01-01指摘。
         以前はscrollableでもflexWrap:wrapで2段に折れていた）。
         スクロールできることが分かるよう細いスクロールバーを出す。 */
      ...(scrollable ? {
        overflowX: 'auto', overflowY: 'hidden',
        scrollbarWidth: 'thin',
        '&::-webkit-scrollbar': { height: 6 },
        '&::-webkit-scrollbar-thumb': {
          backgroundColor: 'var(--md-outline, #888)', borderRadius: 3,
        },
      } : {}),
    }}>
      {/* DADS「タブ」: Gray-420枠・選択時は上辺6px key-900＋太字（テーマ側で定義） */}
      <ToggleButtonGroup
        exclusive fullWidth={!scrollable} value={value} aria-label={label || '路線'}
        onChange={(_, v) => { if (v != null) onChange?.(v); }}
        sx={{
          ...(scrollable ? { flexWrap: 'nowrap', width: 'max-content', minWidth: '100%' } : {}),
          '& .MuiToggleButton-root': {
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            marginLeft: '-1px !important',
            ...(scrollable ? { flex: 'none', px: 2 } : {}),
          },
          '& .MuiToggleButton-root:first-of-type': { marginLeft: '0 !important' },
        }}
      >
        {options.map((o) => (
          <ToggleButton key={String(o.value)} value={o.value} aria-pressed={o.value === value}>
            {o.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}

export function Chips({ options, value, onChange, extra }) {
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', px: 2, py: 1 }}>
      {options.map((o) => (
        <Chip
          key={String(o.value)} label={o.label} clickable
          color={o.value === value ? 'primary' : 'default'}
          variant={o.value === value ? 'filled' : 'outlined'}
          aria-pressed={o.value === value}
          onClick={() => onChange?.(o.value)}
          sx={{}}
        />
      ))}
      {extra && (
        <Chip label={extra} clickable variant="outlined" onClick={() => onChange?.('__extra')}
          sx={{}} />
      )}
    </Box>
  );
}

export function SearchBar({ value, placeholder, onInput }) {
  const [text, setText] = useState(value || '');
  const timer = useRef(null);
  const inputRef = useRef(null);
  useEffect(() => {
    if (value && inputRef.current && document.activeElement === document.body) {
      inputRef.current.focus();
      const n = inputRef.current.value.length;
      try { inputRef.current.setSelectionRange(n, n); } catch (e) { /* noop */ }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const fire = (v) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onInput?.(v), 180);
  };
  return (
    <Box sx={{ px: 2, pt: 2, pb: 1 }}>
      <TextField
        fullWidth value={text} placeholder={placeholder}
        inputRef={inputRef}
        onChange={(e) => { setText(e.target.value); fire(e.target.value); }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start"><SearchIcon /></InputAdornment>
          ),
          endAdornment: text ? (
            <InputAdornment position="end">
              <IconButton aria-label="クリア"
                onClick={() => { setText(''); onInput?.(''); }}>
                <CloseIcon />
              </IconButton>
            </InputAdornment>
          ) : null,
          sx: { height: 56 },
        }}
      />
    </Box>
  );
}

export function HomeCards({ cards, current, onPick }) {
  return (
    <Box className="home-cards" sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {cards.map((c) => (
        <Card key={c.id} variant="outlined"
          sx={{ overflow: 'hidden' }}>
          <CardActionArea onClick={() => onPick?.(c.id)}
            sx={{
              display: 'flex', alignItems: 'stretch', textAlign: 'left',
              '&:hover': { outline: '2px solid currentColor', outlineOffset: -2 },
            }}>
            <Box sx={{ width: 8, flex: 'none', bgcolor: c.color }} />
            <Box sx={{ flex: 1, minWidth: 0, px: 3, py: 2 }}>
              <Typography sx={{ fontSize: 20, fontWeight: 700, lineHeight: 1.5 }}>
                {c.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">{c.desc}</Typography>
            </Box>
            {/* 表示中 = DADSチップラベル filled-1 blue */}
            {current === c.id && (
              <Chip label="表示中"
                sx={{
                  alignSelf: 'center', mr: 1, height: 32, minWidth: 0, borderRadius: 1,
                  fontWeight: 400, bgcolor: 'var(--dads-chip-blue-bg)',
                  color: 'var(--dads-chip-blue-fg)',
                  border: '1px solid var(--dads-chip-blue-border)',
                }} />
            )}
            <ChevronRightIcon sx={{ alignSelf: 'center', mr: 2, color: 'text.secondary' }} />
          </CardActionArea>
        </Card>
      ))}
    </Box>
  );
}

export function MyStationChips({ items, onPick }) {
  if (!items?.length) return null;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
      {items.map((it, i) => (
        <Chip
          key={i} clickable onClick={() => onPick?.(i)}
          icon={it.numHtml
            ? <span dangerouslySetInnerHTML={{ __html: it.numHtml }} style={{ display: 'inline-flex', alignItems: 'center' }} />
            : <StarIcon sx={{ color: '#f2a900 !important' }} />}
          label={(
            <span>
              <b>{it.label}</b>
              <span style={{ marginLeft: 8, fontSize: 14, fontWeight: 400 }}>{it.sub}</span>
            </span>
          )}
          variant="outlined"
          sx={{
            height: 48, borderRadius: 1, minWidth: 0,
            borderLeft: `8px solid ${it.color}`, fontWeight: 700,
          }}
        />
      ))}
    </Box>
  );
}

/* 汎用リスト（駅一覧・路線一覧・もっと見る等）。
   item: {label, sub, numHtml, star, starOn, chevron, choices:[{label,pressed,star}]}
   onPick(index), onChoice(itemIndex, choiceIndex), onStar(index) */
export function MuiList({ items, onPick, onChoice, onStar, openIndex }) {
  const listRef = useRef(null);
  /* 駅行を開いたとき、方向チップが画面下に隠れる場合はチップが見える
     ところまで最小限スクロールする（既に見えていれば動かさない） */
  useEffect(() => {
    if (openIndex == null || openIndex < 0 || !listRef.current) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => {
      const box = listRef.current?.querySelector('[data-picker-open]');
      if (!box) return;
      let pane = box.parentElement;
      while (pane && pane.scrollHeight <= pane.clientHeight + 4) pane = pane.parentElement;
      if (!pane) return;
      const pr = pane.getBoundingClientRect(), br = box.getBoundingClientRect();
      if (br.bottom > pr.bottom - 8) {
        // スクロール保持の追従がこの移動を引き戻さないように止める
        window.__cancelPaneScrollRestore?.(pane);
        pane.scrollTo({ top: pane.scrollTop + (br.bottom - (pr.bottom - 8)),
          behavior: reduced ? 'auto' : 'smooth' });
      }
    }, reduced ? 0 : 280);
    return () => clearTimeout(timer);
  }, [openIndex]);
  return (
    <List disablePadding ref={listRef}>
      {items.map((it, i) => (
        <React.Fragment key={i}>
          <ListItemButton onClick={() => onPick?.(i)} sx={{ px: 2, py: 1.25, gap: 2, borderRadius: 0 }}>
            {it.numHtml && (
              <span dangerouslySetInnerHTML={{ __html: it.numHtml }} style={{ flex: 'none' }} />
            )}
            {it.dotsHtml && (
              <span dangerouslySetInnerHTML={{ __html: it.dotsHtml }} style={{ flex: 'none' }} />
            )}
            <ListItemText
              primary={it.label}
              secondary={it.sub || undefined}
              primaryTypographyProps={{ fontSize: 16, fontWeight: 400, lineHeight: 1.3 }}
              secondaryTypographyProps={{ fontSize: 14, lineHeight: 1.5 }}
            />
            {it.star && (
              <IconButton aria-label="My駅"
                onClick={(e) => { e.stopPropagation(); onStar?.(i); }}
                sx={{ color: it.starOn ? '#f2a900' : 'text.disabled' }}>
                {it.starOn ? <StarIcon /> : <StarBorderIcon />}
              </IconButton>
            )}
            {it.chevron && <ChevronRightIcon sx={{ color: 'text.secondary' }} />}
          </ListItemButton>
          {it.choices && (
            <Collapse in={openIndex === i} timeout="auto" unmountOnExit>
              <Box data-picker-open sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', px: 2, pb: 2, pl: 7 }}>
                {it.choices.map((c, j) => (
                  <Chip
                    key={j} label={c.label} clickable
                    icon={c.star ? (c.pressed ? <StarIcon /> : <StarBorderIcon />) : undefined}
                    color={c.pressed ? 'primary' : 'default'}
                    variant={c.pressed ? 'filled' : 'outlined'}
                    aria-pressed={!!c.pressed}
                    onClick={() => onChoice?.(i, j)}
                    sx={{}}
                  />
                ))}
              </Box>
            </Collapse>
          )}
          <Divider component="li" />
        </React.Fragment>
      ))}
    </List>
  );
}

/* 複数列車の選択（同一位置スタック）: JR式に種別色帯・行先・両数/列番・遅延 */
export function StackList({ items, onPick }) {
  return (
    <List disablePadding>
      {items.map((it, i) => (
        <React.Fragment key={i}>
          <ListItemButton onClick={() => onPick?.(i)} sx={{ px: 2, py: 2, gap: 2, borderRadius: 0 }}>
            <span
              className={`type-chip ${it.cls || ''}`}
              style={{
                ...(it.style ? Object.fromEntries(
                  it.style.split(';').filter(Boolean).map((d) => {
                    const [k, v] = d.split(':'); return [k.trim(), v.trim()];
                  })) : {}),
                flex: 'none', minWidth: 80, textAlign: 'center',
                borderRadius: 6, padding: '6px 8px', fontSize: 16, fontWeight: 700,
              }}
            >
              {it.typeHtml
                ? <span dangerouslySetInnerHTML={{ __html: it.typeHtml }} />
                : it.type}
            </span>
            {it.numHtml && (
              <span dangerouslySetInnerHTML={{ __html: it.numHtml }}
                style={{ flex: 'none', display: 'inline-flex', alignItems: 'center' }} />
            )}
            <ListItemText
              primary={<>{it.dest}{/方面$/.test(it.dest) ? '' : ' 行'}{it.destEstimated ? <span className="dest-est">(推定)</span> : null}</>}
              secondary={it.sub || undefined}
              primaryTypographyProps={{ fontSize: 17, fontWeight: 700, lineHeight: 1.5 }}
              secondaryTypographyProps={{ fontSize: 14, lineHeight: 1.5 }}
            />
            {it.delay
              ? <span className="delay-pill" style={{ border: 0, boxShadow: 'none', flex: 'none' }}>+{it.delay}分</span>
              : <Typography sx={{ fontSize: 14 }} color="text.secondary">定刻</Typography>}
            <ChevronRightIcon sx={{ color: 'text.secondary' }} />
          </ListItemButton>
          <Divider component="li" />
        </React.Fragment>
      ))}
    </List>
  );
}

export function CrowdCard({ level, word, note, peopleHtml, rows }) {
  const title = (
    <Typography sx={{ fontSize: 15, fontWeight: 700, color: 'text.secondary', whiteSpace: 'nowrap', alignSelf: 'flex-start' }}>
      混雑情報
    </Typography>
  );
  if (rows && rows.length) {
    // 普通車／グリーン車を同じ枠の中で区別して表示する
    return (
      <Card variant="outlined" className="crowd-card"
        sx={{
          display: 'flex', flexDirection: 'column', gap: 0.75,
          mx: 2, mt: 0, mb: 0, px: 2, py: 1.5,
          bgcolor: 'background.paper',
        }}>
        {title}
        {rows.map((r) => (
          <Box key={r.label} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 100 }}>
              {r.logo && <img src={r.logo} alt="" style={{ width: 20, height: 20 }} />}
              <Typography sx={{ fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap' }}>{r.label}</Typography>
            </Box>
            <span dangerouslySetInnerHTML={{ __html: r.peopleHtml || '' }} />
            <Typography sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.5, whiteSpace: 'nowrap' }}>{r.word}</Typography>
            {r.note && (
              <Typography sx={{ fontSize: 13, lineHeight: 1.5, ml: 'auto' }} color="text.secondary">
                {r.note}
              </Typography>
            )}
          </Box>
        ))}
      </Card>
    );
  }
  return (
    <Card variant="outlined" className="crowd-card"
      sx={{
        display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap',
        mx: 2, mt: 0, mb: 0, px: 2, py: 1.5,
        bgcolor: 'background.paper',
      }}>
      {title}
      <span dangerouslySetInnerHTML={{ __html: peopleHtml || '' }} />
      <Typography sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.5, whiteSpace: 'nowrap' }}>{word}</Typography>
      {note && (
        <Typography sx={{ fontSize: 13, lineHeight: 1.5, ml: 'auto' }} color="text.secondary">
          {note}
        </Typography>
      )}
    </Card>
  );
}

export function SheetActions({ onClose }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', px: 3, py: 2 }}>
      <Button variant="outlined" onClick={() => onClose?.()}>閉じる</Button>
    </Box>
  );
}

export { ExpandMoreIcon, ExpandLessIcon };

const parseStyle = (s) => (s ? Object.fromEntries(
  s.split(';').filter(Boolean).map((d) => {
    const i = d.indexOf(':');
    const raw = d.slice(0, i).trim();
    /* CSSカスタムプロパティ（--bg等）はcamelCase化すると無効になるため保持する */
    const k = raw.startsWith('--') ? raw : raw.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    return [k, d.slice(i + 1).trim()];
  })) : undefined);
const Html = ({ html, className, style, as: As = 'span' }) => (
  <As className={className} style={style}
    dangerouslySetInnerHTML={{ __html: html || '' }} />
);

/* 発車案内カード（全事業者共通）。HTML断片はエンジンが組み立て、構造はJSX。 */
export function DepartCard({
  isOpen, timeHtml, timeStyle, subHtml, order, badgeCls, badgeStyle,
  typeName, typeHtml, destNumHtml, destLines, destSuffix, destEstimated,
  metaHtml, posHtml,
  guideHtml, extraHtml, stopsHtml, womenHtml, hasStops = true, stopsLabel, onToggle,
}) {
  return (
    <article className={`card depart-card ${isOpen ? 'open' : ''}`}>
      <button type="button" className="depart-main" aria-expanded={isOpen}
        onClick={() => onToggle?.()}>
        <span className="depart-row1">
          <Html className="depart-time" html={timeHtml} style={parseStyle(timeStyle)} />
          <Html className="depart-sub" html={subHtml} />
          <span className="order">{order || ''}</span>
        </span>
        <span className="depart-row2">
          <span className={`type-badge ${badgeCls || ''}`} style={parseStyle(badgeStyle)}>
            {typeHtml ? <Html html={typeHtml} /> : (typeName || '')}
          </span>
          <Html html={destNumHtml} />
          <span className="dest-name">
            {(destLines || []).map((l, i) => (
              <React.Fragment key={i}>{i > 0 && <br />}{l}</React.Fragment>
            ))}
            {destSuffix === false ? '' : ' 行'}
            {destEstimated ? <span className="dest-est">(推定)</span> : null}
          </span>
          <span className="spacer" />
          <Html className="depart-meta" html={metaHtml} />
        </span>
        {posHtml ? <Html className="depart-pos" html={posHtml} /> : null}
      </button>
      {womenHtml ? <Html as="div" className="women-row" html={womenHtml} /> : null}
      {/* 備考は展開の中に隠さず常時表示する（全事業者共通） */}
      {guideHtml ? <Html as="div" className="guide-row" html={guideHtml} /> : null}

      {/* 停車駅が取れない列車（東武・JR西・近鉄等）は案内自体を出さない。
          取れない停車駅を推測で表示しない */}
      {hasStops && (
        <>
          <button type="button" className="expand-hint" aria-expanded={isOpen}
            onClick={() => onToggle?.()}>
            {isOpen ? `${stopsLabel || '停車駅'}を閉じる ` : `${stopsLabel || '停車駅'}を見る `}
            {isOpen
              ? <ExpandLessIcon sx={{ fontSize: 18, verticalAlign: '-4px' }} />
              : <ExpandMoreIcon sx={{ fontSize: 18, verticalAlign: '-4px' }} />}
          </button>
          <div className="stops-area">
            {isOpen && (
              <>
                <Html as="div" html={extraHtml} />
                <Html as="div" className="timeline" html={stopsHtml} />
              </>
            )}
          </div>
        </>
      )}
    </article>
  );
}

/* 停車駅タイムライン行（発車案内展開部）。詳細シート側の行も順次こちらへ寄せる。 */
export function TimelineRow({ passing, passed, current, anchor, timeHtml, numHtml, name, peopleHtml, lineColor }) {
  return (
    <div id={anchor && current ? 'tl-next' : undefined}
      className={`tl-row ${passing ? 'passing' : 'stop'} ${passed ? 'passed' : ''} ${current ? 'next' : ''}`}
      style={lineColor ? { '--line-color': lineColor } : undefined}>
      <Html html={timeHtml} />
      <Html html={numHtml} />
      <span className="nm">{name}</span>
      <span>
        <Html html={peopleHtml} />
        {current ? <span className="tag next-tag">{anchor ? '次駅' : '発車駅'}</span> : null}
      </span>
    </div>
  );
}
