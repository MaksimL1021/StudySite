/**
 * Генератор обложек работ в PNG.
 *
 * Кадр 960 × 540 (плеер разбора на экране 1440), три уровня текста и рисунок номера:
 *   1. номер и его название   «24 · НОМЕР · Обработка символьных строк»
 *   2. тип работы             «Классная работа» / «Домашнее задание» / «Повторение» / «NEW»
 *   3. название работы        только если работ в номере несколько
 *
 * Кегли текста ОДИНАКОВЫ на всех номерах; подстраивается только высота цифры, чтобы
 * текст справа не выходил за неё, и число строк в названии номера.
 *
 * Данные берутся из тех же модулей, что и приложение (`lib/numbers-data.ts`,
 * `lib/plan-data.ts`, `lib/number-art-shapes.ts`), чтобы подписи не разъезжались с
 * таблицей номера.
 *
 * Рендер идёт В КОНТЕКСТЕ ЗАПУЩЕННОГО ПРИЛОЖЕНИЯ: страница открывается по адресу
 * dev-сервера, поэтому шрифт берётся тот же самый Inter, что подключает next/font, а
 * цвета читаются прямо из CSS-переменных `globals.css`. Иначе PNG уезжали и по шрифту
 * (в headless-браузере Inter не установлен, подставлялся системный), и по цвету.
 *
 * Запуск:  npm run dev, затем
 *          node scripts/render-covers.mjs [--variant circle|third|cut] [--scale 2] [--base URL]
 * Результат: public/covers/<номер>/<грань><индекс>.png
 */
import { chromium } from 'playwright';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'public/covers');
const W = 960;
const H = 540;

const args = process.argv.slice(2);
const argOf = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const VARIANT = argOf('variant', 'circle');
const SCALE = Number(argOf('scale', '2'));
const BASE = argOf('base', 'http://localhost:3000');

/* ── Данные из исходников приложения ─────────────────────────────────────── */

const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');

/** Тело объектного литерала по имени константы. */
function objectBody(src, name) {
  const at = src.indexOf(name);
  if (at < 0) throw new Error('не найдено: ' + name);
  const open = src.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(open + 1, i);
  }
  throw new Error('не закрыт литерал: ' + name);
}

const numbersSrc = read('lib/numbers-data.ts');
const planSrc = read('lib/plan-data.ts');

const pairs = (body, re) => {
  const out = {};
  let m;
  while ((m = re.exec(body))) out[m[1]] = m[2];
  return out;
};

/** '1': 'Анализ информационных моделей', */
const TOPICS = pairs(objectBody(numbersSrc, 'const TOPICS'), /'([^']+)':\s*'([^']*)'/g);
/** '24': 2, */
const REPEATS = pairs(objectBody(numbersSrc, 'const REPEAT_COUNTS'), /'([^']+)':\s*(\d+)/g);
/** kr: 'Классная работа', */
const FACE_LABEL = pairs(objectBody(numbersSrc, 'const COLUMN_HEADER'), /(\w+):\s*'([^']*)'/g);
/** '24': ['Линейный проход', …] */
const THEMES = {};
{
  const body = objectBody(planSrc, 'const THEMES');
  const re = /'([^']+)':\s*\[([\s\S]*?)\]/g;
  let m;
  while ((m = re.exec(body))) {
    THEMES[m[1]] = [...m[2].matchAll(/'([^']*)'/g)].map((x) => x[1]);
  }
}
/** b('24', 6) в ROUTE: число пар «КР+ДЗ» у номера. */
const PAIRS = {};
for (const m of planSrc.matchAll(/b\('([^']+)',\s*(\d+)\)/g)) PAIRS[m[1]] = Number(m[2]);

/** Разметка фигур: файл содержит только строковый словарь, поэтому читается напрямую. */
const SHAPES = (() => {
  const body = objectBody(read('lib/number-art-shapes.ts'), 'NUMBER_ART_SHAPES');
  // eslint-disable-next-line no-new-func
  return new Function('return {' + body + '}')();
})();

/** Карточки сетки: 1…18, 19-21 одной карточкой, 22…27. */
const CARDS = [];
for (let n = 1; n <= 18; n++) CARDS.push({ id: String(n), label: `№${n}` });
CARDS.push({ id: '19-21', label: '№19–21' });
for (let n = 22; n <= 27; n++) CARDS.push({ id: String(n), label: `№${n}` });

/** Все работы номера по граням: как в таблице на странице номера. */
function worksOf(card) {
  const p = PAIRS[card.id] ?? 1;
  const rep = Number(REPEATS[card.id] ?? 1);
  const themes = THEMES[card.id] ?? [];
  const list = [];
  const push = (face, count) => {
    for (let i = 0; i < count; i++) {
      const name =
        face === 'kr' || face === 'dz'
          ? themes[i] || ''
          : count > 1
            ? `${FACE_LABEL[face]} ${i + 1}`
            : '';
      list.push({ face, index: i + 1, type: FACE_LABEL[face], name });
    }
  };
  push('kr', p);
  push('dz', p);
  push('repeat', rep);
  // Грань NEW пуста у всех номеров (новые типы добавляются в течение года).
  return list;
}

/* ── Страница-рендерер ───────────────────────────────────────────────────── */

const RENDER_JS = `
const NS='http://www.w3.org/2000/svg';
const W=960,H=540;
/* Поля кадра и зелёная зона: одинаковы во всех трёх формах, поэтому текст
   набирается одинаково независимо от выбранного варианта. */
const PAD=40, ZONE_X=696, ZONE_W=W-ZONE_X, GAP=24, META_GAP=4;
const DIG=150, TOP_SIZE=38, EYE_SIZE=16, SUB_SIZE=30, LEAD=TOP_SIZE*1.12;
/* Цвета берём из токенов приложения, чтобы обложка совпадала с сайтом. Исключение
   одно: серый у подписей «НОМЕР» и типа работы. На сайте --muted-2 нейтральный
   #999999, а на обложке он должен быть с зеленцой (#8d9791), как в утверждённом
   макете, иначе подписи выглядят чужеродно на зелёном кадре. */
const cssVar=(n,fallback)=>{const v=getComputedStyle(document.documentElement).getPropertyValue(n).trim();return v||fallback;};
const GREEN=cssVar('--green','#2f5a43'), INK=cssVar('--graphite','#18231d'),
      MUTED='#8d9791', PAPER=cssVar('--white','#ffffff');
let SHAPES={};
const E=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;};
const T=(p,x,y,s,o={})=>{const t=E('text',{x,y,'font-size':o.size||16,'font-weight':o.weight||500,
  'letter-spacing':o.ls!=null?o.ls:'-0.01em',fill:o.fill||INK},p);t.textContent=s;return t;};
const wid=(t)=>{try{return t.getComputedTextLength();}catch(e){return 0;}};
const box=(t)=>t.getBBox();
function fitDown(t,maxW,min){let s=+t.getAttribute('font-size'),w=wid(t),g=0;
  while(w>maxW&&s>(min||14)&&g++<14){s=Math.max(min||14,s*Math.min(.95,maxW/w));t.setAttribute('font-size',s.toFixed(2));w=wid(t);}return t;}
const _mc=document.createElement('canvas').getContext('2d');
function inkOffset(t){try{const cs=getComputedStyle(t);_mc.font=cs.fontWeight+' '+parseFloat(cs.fontSize)+'px '+cs.fontFamily;
  return -_mc.measureText(t.textContent||'').actualBoundingBoxLeft;}catch(e){return 0;}}
/* Часть фигур залита fill="currentColor" (точки, закрашенные ячейки). Без явного color
   он резолвится в чёрный, и на зелёном круге эти элементы выпадали чернотой, поэтому
   color задаём тем же цветом, что и обводку. */
function art(p,id,x,y,size,o={}){const m=SHAPES[id];if(!m)return null;
  const c=o.color||GREEN;
  const g=E('g',{transform:'translate('+x+' '+y+') scale('+(size/60).toFixed(4)+')',fill:'none',color:c,
    stroke:c,'stroke-width':(((o.sw||2.8)*60)/size).toFixed(3),'stroke-linecap':'round','stroke-linejoin':'round'},p);
  g.innerHTML=m;return g;}

/** Блок номера: цифра слева, справа «НОМЕР» и название. Цифра не ниже текста. */
function numHead(svg,x,top,d,maxW){
  const eye=T(svg,x,0,'НОМЕР',{size:EYE_SIZE,weight:500,ls:'0.14em',fill:MUTED});
  const eb=box(eye);
  const dig=T(svg,x,0,d.num,{size:DIG,weight:500,ls:'-0.04em',fill:GREEN});
  const words=d.topic.split(' ');
  const wrapAt=(tw)=>{const probe=T(svg,x,0,'',{size:TOP_SIZE});const out=[];let cur=[];
    words.forEach((w)=>{probe.textContent=cur.concat([w]).join(' ');
      if(cur.length&&wid(probe)>tw){out.push(cur.join(' '));cur=[w];}else cur.push(w);});
    if(cur.length)out.push(cur.join(' '));probe.remove();return out;};
  let digSize=DIG,lines=[];
  for(let i=0;i<4;i++){dig.setAttribute('font-size',digSize.toFixed(2));fitDown(dig,maxW*.6,90);
    digSize=+dig.getAttribute('font-size');
    lines=wrapAt(maxW-(wid(dig)||digSize)-GAP);
    const metaH0=eb.height+META_GAP+TOP_SIZE*1.02+(lines.length-1)*LEAD;
    digSize=Math.max(DIG,Math.min(300,digSize*.45+((metaH0*1.08)/0.72)*.55));}
  dig.setAttribute('font-size',digSize.toFixed(2));fitDown(dig,maxW*.6,90);
  digSize=+dig.getAttribute('font-size');
  const digW=wid(dig)||digSize, tw=maxW-digW-GAP;
  lines=wrapAt(tw);
  const els=lines.map((ln)=>T(svg,x,0,ln,{size:TOP_SIZE,weight:500}));
  els.forEach((t)=>fitDown(t,tw,18));
  const hs=els.map(box);
  const topicH=hs[0].height+(els.length-1)*LEAD;
  const metaH=eb.height+META_GAP+topicH, capH=digSize*.72, mx=x+digW+GAP;
  const metaTop=top+Math.max(0,(capH-metaH)/2);
  eye.setAttribute('x',mx);eye.setAttribute('y',(metaTop-eb.y).toFixed(1));
  els.forEach((t,i)=>{t.setAttribute('x',mx);
    t.setAttribute('y',(metaTop+eb.height+META_GAP-hs[i].y+i*LEAD).toFixed(1));});
  const blockH=Math.max(metaH,capH);
  dig.setAttribute('x',x);dig.setAttribute('y',(top+blockH/2+capH/2).toFixed(1));
  return {h:blockH,digInk:inkOffset(dig)};
}
/* Серый eyebrow с типом рисуем, только если он добавляет информацию. У повторений
   название работы само начинается с типа («Повторение 1»), поэтому eyebrow дублировал
   бы слово — тогда его не показываем, оставляя только название с порядковым номером. */
function eyeShown(d){return !!d.name&&!(d.type&&d.name.indexOf(d.type)===0);}
/** Тип работы и подтема. Подтемы нет → тип встаёт на её место обычным набором. */
function rest(svg,x,top,d,w){
  if(eyeShown(d)){
    T(svg,x,top+EYE_SIZE,d.type.toUpperCase(),{size:EYE_SIZE,weight:500,ls:'0.14em',fill:MUTED});
    fitDown(T(svg,x,top+EYE_SIZE+META_GAP+SUB_SIZE,d.name,{size:SUB_SIZE,weight:500}),w,18);
  } else {
    fitDown(T(svg,x,top+SUB_SIZE,d.name||d.type,{size:SUB_SIZE,weight:500}),w,18);
  }
}
function shape(svg,variant,id){
  if(variant==='circle'){
    const uid='c'+Math.random().toString(36).slice(2,8);
    const cp=E('clipPath',{id:uid},E('defs',{},svg));
    E('circle',{cx:1010,cy:H/2,r:314},cp);
    const g=E('g',{'clip-path':'url(#'+uid+')'},svg);
    E('rect',{x:0,y:0,width:W,height:H,fill:GREEN},g);
    art(g,id,731,H/2-105,210,{color:PAPER});
    return;
  }
  if(variant==='cut'){
    const uid='k'+Math.random().toString(36).slice(2,8);
    const mask=E('mask',{id:uid},E('defs',{},svg));
    E('rect',{x:ZONE_X,y:0,width:ZONE_W,height:H,fill:'#fff'},mask);
    const g=art(mask,id,ZONE_X+(ZONE_W-210)/2,H/2-105,210,{sw:6});
    if(g)g.setAttribute('stroke','#000');
    E('rect',{x:ZONE_X,y:0,width:ZONE_W,height:H,fill:GREEN,mask:'url(#'+uid+')'},svg);
    return;
  }
  E('rect',{x:ZONE_X,y:0,width:ZONE_W,height:H,fill:GREEN},svg);
  art(svg,id,ZONE_X+(ZONE_W-210)/2,H/2-105,210,{color:PAPER});
}
window.renderCover=function(d,variant){
  const stage=document.getElementById('cover-stage');
  stage.textContent='';
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('viewBox','0 0 '+W+' '+H);
  svg.setAttribute('width',W);svg.setAttribute('height',H);
  svg.style.display='block';
  stage.appendChild(svg);
  E('rect',{x:0,y:0,width:W,height:H,fill:PAPER},svg);
  shape(svg,variant,d.id);
  /* Текст меряем в нуле, потом сдвигаем: так блок центрируется по рисунку. */
  const w=ZONE_X-PAD-24;
  const head=numHead(svg,PAD,0,d,w);
  const restH=eyeShown(d)?EYE_SIZE+META_GAP+SUB_SIZE:SUB_SIZE;
  const lead=26;
  const total=head.h+lead+restH;
  const top=Math.round(H/2-total/2);
  svg.querySelectorAll('text').forEach((t)=>{const y=+t.getAttribute('y');
    if(!isNaN(y))t.setAttribute('y',(y+top).toFixed(1));});
  const before=svg.querySelectorAll('text').length;
  rest(svg,PAD,top+head.h+lead,d,w);
  const made=Array.prototype.slice.call(svg.querySelectorAll('text'),before);
  if(made.length){/* Выравниваем нижний текст по штриху цифры, а не по координате. */
    const shift=head.digInk-Math.min.apply(null,made.map(inkOffset));
    if(Math.abs(shift)>0.4)made.forEach((t)=>t.setAttribute('x',(+t.getAttribute('x')+shift).toFixed(1)));}
};
window.setShapes=(s)=>{SHAPES=s;};
`;

/* ── Прогон ──────────────────────────────────────────────────────────────── */

const jobs = [];
for (const card of CARDS) {
  const topic = TOPICS[card.id] || '';
  for (const work of worksOf(card)) {
    jobs.push({
      file: `${card.id}/${work.face}${work.index}.png`,
      data: {
        id: card.id,
        num: card.label.replace('№', ''),
        topic,
        type: work.type,
        name: work.name,
      },
    });
  }
}

console.log(`обложек к отрисовке: ${jobs.length}, вариант «${VARIANT}», масштаб ${SCALE}×`);

await rm(OUT, { recursive: true, force: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W + 80, height: H + 80 }, deviceScaleFactor: SCALE });

/* Открываем реальную страницу приложения: оттуда берутся и шрифт, и токены цвета. */
try {
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 });
} catch (e) {
  console.error(`не открылся ${BASE}: подними dev-сервер (npm run dev) и запусти снова`);
  await browser.close();
  process.exit(1);
}
/* Ждём, пока применятся стили приложения: в dev-режиме CSS приезжает не сразу, и без
   этой проверки обложки уезжали на системный шрифт и дефолтные цвета. */
await page.waitForFunction(
  () => getComputedStyle(document.documentElement).getPropertyValue('--green').trim() !== '',
  null,
  { timeout: 30000 },
);
await page.evaluate(() => document.fonts.ready);
/* Просим браузер реально подгрузить начертания, которыми набрана обложка. */
await page.evaluate(async () => {
  const fam = getComputedStyle(document.body).fontFamily;
  await Promise.all([
    document.fonts.load(`500 150px ${fam}`),
    document.fonts.load(`600 38px ${fam}`),
  ]).catch(() => {});
  await document.fonts.ready;
});
await page.waitForTimeout(300);
const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
console.log('шрифт приложения:', font);

/* Сцена поверх страницы: ровно кадр обложки, шрифт наследуется от приложения. */
await page.evaluate(({ w, h }) => {
  const stage = document.createElement('div');
  stage.id = 'cover-stage';
  Object.assign(stage.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: w + 'px',
    height: h + 'px',
    overflow: 'hidden',
    background: '#fff',
    zIndex: '2147483647',
    /* SVG-текст не наследует шрифт страницы сам: берём семейство у body приложения,
       иначе браузер подставляет serif по умолчанию. */
    fontFamily: getComputedStyle(document.body).fontFamily,
  });
  document.body.appendChild(stage);
}, { w: W, h: H });
await page.addScriptTag({ content: RENDER_JS });
await page.evaluate((s) => window.setShapes(s), SHAPES);

const index = [];
for (const job of jobs) {
  await page.evaluate(({ d, v }) => window.renderCover(d, v), { d: job.data, v: VARIANT });
  const out = resolve(OUT, job.file);
  await mkdir(dirname(out), { recursive: true });
  await page.locator('#cover-stage').screenshot({ path: out });
  index.push({ file: 'covers/' + job.file, ...job.data });
}
await browser.close();

await writeFile(
  resolve(OUT, 'index.json'),
  JSON.stringify({ variant: VARIANT, width: W, height: H, scale: SCALE, covers: index }, null, 2) +
    '\n',
  'utf8',
);
console.log(`готово: ${jobs.length} PNG в public/covers`);
