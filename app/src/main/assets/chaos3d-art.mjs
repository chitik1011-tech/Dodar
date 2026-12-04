import {TYPES} from './meme-game.mjs';
import {MEME_PIECES} from './pieces-memes.mjs';
import {CLASSIC_PIECES} from './pieces-classic.mjs';
function extraShape(t){
 const shapes={
 A:'<path d="M8 53 24 31 51 24 65 7 70 29 94 46 72 62 49 67 21 62 9 77 17 53Z"/><circle cx="73" cy="42" r="3" fill="#111"/>',
 B:'<circle cx="27" cy="27" r="13"/><circle cx="73" cy="27" r="13"/><ellipse cx="50" cy="51" rx="34" ry="29"/><rect x="39" y="57" width="22" height="17" rx="2" fill="#fff"/><path d="M50 57v17"/>',
 C:'<circle cx="50" cy="49" r="30" fill="#f3e7d2"/><circle cx="50" cy="53" r="8" fill="#e45c4a"/><path d="M17 33 8 15 33 16 50 7 67 16 92 15 83 33z"/><path d="M31 65q19 15 38 0" fill="none"/>',
 D:'<path d="M11 68 26 40 14 15 44 31 60 17 66 38 91 47 76 65 58 74 28 74z"/><path d="M42 37 36 9 62 26" fill="#edb94e"/><circle cx="69" cy="47" r="4" fill="#111"/>',
 E:'<path d="M10 60 16 29 25 36 34 12 44 27 57 12 67 32 80 22 89 53 78 76H23z"/><ellipse cx="65" cy="58" rx="19" ry="15" fill="#f2d0a6"/><circle cx="74" cy="54" r="4" fill="#111"/>',
 F:'<path d="M16 77V38a34 34 0 0 1 68 0v39L67 66 50 77 33 66z" fill="#dddde5"/><ellipse cx="38" cy="43" rx="6" ry="10" fill="#25252b"/><ellipse cx="62" cy="43" rx="6" ry="10" fill="#25252b"/>',
 G:'<path d="M26 30 5 18 14 52 25 55 27 70 50 79 73 70 75 55 86 52 95 18 74 30 59 12 41 12z"/><path d="M32 44h12m12 0h12m-27 19h18" fill="none"/>',
 H:'<path d="M18 73V39C-1 16 31 4 50 13 69 4 101 16 82 39v34z" fill="#d2a062"/><path d="M26 66V34q24-18 48 0v32z" fill="#f6deb1"/><circle cx="39" cy="44" r="3"/><circle cx="61" cy="44" r="3"/>',
 I:'<ellipse cx="50" cy="42" rx="34" ry="37" fill="#9fce80"/><path d="M18 35q29-10 27 17-25 4-27-17zm64 0q-29-10-27 17 25 4 27-17z" fill="#222"/><path d="M43 66h14"/>',
 J:'<ellipse cx="50" cy="48" rx="25" ry="32"/><path d="M50 16v64M25 35 9 21m16 30H6m19 15L8 78m67-43 16-14M75 51h19M75 66l17 12" fill="none" stroke-width="5"/><circle cx="50" cy="18" r="12"/>',
 L:'<path d="M25 72V39L18 8l17 13 12-10 11 20 24 6v24H58v11z"/><path d="M43 42h7m14 0h7" fill="none"/>',
 M:'<circle cx="23" cy="23" r="13"/><circle cx="77" cy="23" r="13"/><circle cx="50" cy="49" r="35"/><ellipse cx="50" cy="61" rx="20" ry="14" fill="#d3a474"/><path d="M32 41h7m22 0h7m-24 15h12" fill="none"/>',
 N:'<ellipse cx="45" cy="49" rx="36" ry="27"/><path d="M63 44 91 20 85 60 60 65z" fill="#dad6c5"/><circle cx="64" cy="41" r="4"/>',
 O:'<circle cx="50" cy="33" r="27"/><path d="M22 49Q0 77 25 72l12-17q-9 33 9 20l4-19q5 33 16 18l-3-19q25 29 27 7L77 49" stroke-width="8" fill="none"/><circle cx="39" cy="33" r="4"/><circle cx="61" cy="33" r="4"/>',
 P:'<ellipse cx="50" cy="44" rx="33" ry="38" fill="#363845"/><ellipse cx="50" cy="55" rx="22" ry="24" fill="#f9f4e3"/><path d="M39 32h22l-11 13z" fill="#e6ab45"/>',
 Q:'<path d="M10 40 20 17 35 31h30l15-14 10 23-8 29H18z"/><path d="M24 49h17m18 0h17m-36 17h20" fill="none"/>',
 R:'<rect x="18" y="19" width="64" height="56" rx="6"/><path d="M50 19V7M11 39h7m64 0h7"/><rect x="29" y="34" width="42" height="17" fill="#d5efdc"/><path d="M35 64h30"/>',
 S:'<path d="M17 35a33 33 0 0 1 66 0v24H67v17H33V59H17z" fill="#eee7d4"/><circle cx="35" cy="41" r="9" fill="#333"/><circle cx="65" cy="41" r="9" fill="#333"/><path d="M42 61v14m16-14v14"/>',
 T:'<path d="M11 65 20 28 34 14 51 23 68 14 82 28 89 65 72 78H28z"/><path d="M27 45h17m12 0h17m-37 18h28" fill="none"/>',
 U:'<path d="M18 73Q3 64 18 47h44l8-21 8 21h12v26z"/><circle cx="39" cy="45" r="29" fill="#c69a66"/><path d="M39 27q24 0 16 18t-23 4q-5-11 7-11" fill="none"/>',
 V:'<path d="M15 30 35 12 50 25 65 12 85 30 76 70 50 81 24 70z" fill="#e9d8cb"/><path d="M23 27 50 9 77 27 67 36 50 23 33 36z" fill="#393441"/><path d="M37 60h26l-7 11-6-8-6 8z" fill="#fff"/>',
 W:'<path d="M15 51 8 12 36 29h28l28-17-7 39-12 26H27z"/><path d="m27 43 14 6m32-6-14 6m-20 14 11 6 11-6" fill="none"/>',
 X:'<rect x="19" y="12" width="62" height="66" rx="2" fill="#80b55e"/><path d="M29 27h16v16H29zm26 0h16v16H55zM42 43h16v10h10v20H56V60H44v13H32V53h10z" fill="#253825"/>',
 Y:'<path d="M11 70 16 33 28 17 42 21 50 8 58 21 72 17 84 33 89 70 74 80H26z" fill="#e7e5df"/><ellipse cx="50" cy="49" rx="24" ry="21"/><path d="M35 45h7m16 0h7m-24 15h18"/>',
 Z:'<path d="M22 72V39L15 10l21 14h23l19-14-6 29 10 18-21 15z" fill="#f4f1e7"/><path d="M34 22l8 49m10-49 10 44m9-39-5 24" stroke="#333" stroke-width="6"/>',
 i:'<path d="M12 16Q50 2 88 16L50 78z" fill="#f5cb5b"/><path d="M12 16Q50 2 88 16l-5 10Q50 14 17 26z" fill="#b77940"/><circle cx="36" cy="33" r="6" fill="#c95141"/><circle cx="61" cy="37" r="6" fill="#c95141"/>',
 l:'<path d="M14 12 40 31h20l26-19-7 46-29 23-29-23z" fill="#e6a054"/><path d="M24 47 50 75 76 47 50 57z" fill="#fff1d9"/><circle cx="50" cy="61" r="4"/>',
 q:'<ellipse cx="50" cy="47" rx="39" ry="29" fill="#a96c45"/><path d="M24 34l13 6 13-9 13 9 13-6M29 57l12-6 10 10 12-10 8 6" fill="none"/>',
 p:'<ellipse cx="45" cy="47" rx="29" ry="32"/><circle cx="59" cy="26" r="21"/><path d="M72 21 92 26 78 43 67 37z" fill="#e9b64d"/><circle cx="63" cy="23" r="4"/>',
 y:'<path d="M18 42 5 16 29 25 39 15h22l10 10 24-9-13 26 4 27-16 10H30L14 69z"/><path d="M29 35h42v35H29z" fill="#987153"/><path d="M36 49h7m14 0h7m-20 15h12"/>'
 };
 return shapes[t]||'';
}
export function art(piece){
 const [c,t]=piece;
 if(t==='k'||t==='j'){
  const uri=CLASSIC_PIECES[c+'k'];
  const original=decodeURIComponent(uri.slice(uri.indexOf(',')+1));
  // Distinct royal silhouettes/markers, with the original king nested inside.
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="48" r="44" fill="'+(t==='k'?'#d9b746':'#9e7bd6')+'" opacity=".65"/><svg x="8" y="0" width="84" height="84">'+original+'</svg><rect x="30" y="78" width="40" height="20" rx="4" fill="#222"/><text x="50" y="94" fill="white" text-anchor="middle" font-size="18" font-weight="bold">'+(t==='k'?'+':'×')+'</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }
 if(t==='f'){
  const body=c==='w'?'#9edb54':'#3873bd',ink=c==='w'?'#34551b':'#152b55';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><ellipse cx="50" cy="88" rx="33" ry="5" fill="#000" opacity=".2"/><g stroke="'+ink+'" stroke-width="4"><ellipse cx="50" cy="67" rx="40" ry="24" fill="'+body+'"/><circle cx="27" cy="33" r="20" fill="'+body+'"/><circle cx="73" cy="33" r="20" fill="'+body+'"/><circle cx="27" cy="32" r="11" fill="#fff"/><circle cx="73" cy="32" r="11" fill="#fff"/><circle cx="30" cy="34" r="5" fill="#171c21"/><circle cx="70" cy="34" r="5" fill="#171c21"/><path d="M24 64q26 17 52 0" fill="none" stroke-linecap="round"/></g></svg>');
 }
 // Relabel original artwork for the new role; retain contrasting side colors.
 const standard={c:['cats','q'],a:['capy','r'],x:['pixel','n']}[t];
 if(!standard){
  // Bold, distinct vector pictograms; no emoji font dependency.
  const shapes={
   d:'<path d="M19 48 10 18 39 34h22l29-16-9 30v28H19z"/><ellipse cx="50" cy="64" rx="20" ry="12" fill="#eac38f"/><path d="M42 61h16l-8 7z" fill="#29231e"/>',
   g:'<path d="M24 28 40 14h25l12 15v31L63 79H39L23 62z"/><path d="M24 51 46 58 76 48 66 78H38z" fill="#53515a"/><path d="M35 42h11m11 0h11" fill="none"/>',
   s:'<path d="M17 37h66v16H17zM24 53h52L65 77H35z"/><circle cx="50" cy="29" r="20" fill="#eac38f"/><path d="M42 29h3m12 0h3m-17 8q7 5 14 0" fill="none"/>',
   b:'<path d="M20 21q-9 47 43 46l17-17 8 8Q61 91 30 67 8 48 13 19z" fill="#f3ce43"/><path d="m20 21-7-2m67 31 8 8" fill="none"/>',
   t:'<rect x="13" y="46" width="74" height="31" rx="10"/><path d="M30 46V30h35v8h25v9z"/><circle cx="28" cy="63" r="8" fill="#393c32"/><circle cx="50" cy="63" r="8" fill="#393c32"/><circle cx="72" cy="63" r="8" fill="#393c32"/>',
   u:'<ellipse cx="50" cy="54" rx="43" ry="17"/><path d="M30 46q0-30 20-30t20 30z" fill="#b9e8ef"/><circle cx="27" cy="58" r="4" fill="#ffe687"/><circle cx="50" cy="60" r="4" fill="#ffe687"/><circle cx="73" cy="58" r="4" fill="#ffe687"/>',
   h:'<circle cx="25" cy="29" r="13"/><circle cx="75" cy="29" r="13"/><ellipse cx="50" cy="53" rx="35" ry="29"/><ellipse cx="50" cy="65" rx="21" ry="13" fill="#f4d0a6"/><path d="M35 48h4m22 0h4m-19 9h8" fill="none"/>',
   r:'<path d="M50 9Q73 29 65 64H35Q27 29 50 9z"/><path d="M35 48 19 70h16m30-22 16 22H65" fill="#d95e42"/><circle cx="50" cy="34" r="9" fill="#b9e8ef"/><path d="M42 67 50 83 58 67" fill="#ffb143"/>',
   m:'<rect x="17" y="27" width="66" height="49" rx="6"/><path d="M17 39h66v19H17z" fill="#392923"/><path d="m25 39 8 10 8-10 9 10 9-10 8 10 8-10" fill="#fff5da"/><rect x="44" y="19" width="12" height="12" rx="2" fill="#ffd65d"/>',
   z:'<rect x="21" y="18" width="58" height="60" rx="9" fill="#95bd6a"/><path d="M29 36h17v11H29zm25 0h17v11H54z" fill="#2c3b28"/><path d="M34 61h32m-16-8v16" fill="none"/>',
   e:'<path d="M18 57q12-22 39-12V22q0-14 14-14t14 15v8H70v33q-8 18-31 16T18 57z"/><path d="m85 19 10 8-10 7z" fill="#efb44b"/><circle cx="76" cy="20" r="3" fill="#29231e"/>',
   v:'<rect x="25" y="46" width="55" height="30" rx="12"/><path d="M35 48V19H17v8h10v21" fill="none" stroke-width="8"/><circle cx="42" cy="75" r="7" fill="#2b3038"/><circle cx="68" cy="75" r="7" fill="#2b3038"/>',
   n:'<circle cx="50" cy="43" r="34" fill="#363a45"/><path d="M18 33h64v21H18z"/><path d="M30 43h12m16 0h12" fill="none"/><path d="m77 37 15-12-5 23z"/>',
   o:'<ellipse cx="50" cy="58" rx="29" ry="21"/><path d="M25 51 8 36 13 18 27 33 37 29 34 47m41 4 17-15-5-18-14 15-10-4 3 18M26 66 11 76m22-2-9 12m50-20 15 10m-22-2 9 12" fill="none" stroke-width="6"/><circle cx="40" cy="45" r="4" fill="#222"/><circle cx="60" cy="45" r="4" fill="#222"/>'
  };
  const fill=c==='w'?'#ffdd8e':'#6089cf',ink=c==='w'?'#533a22':'#162741';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="'+fill+'" stroke="'+ink+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">'+(shapes[t]||extraShape(t))+'</g><rect x="34" y="81" width="32" height="17" rx="4" fill="'+ink+'"/><text x="50" y="94" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="15" fill="#fff">'+TYPES[t].letter+'</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }
 const [theme,role]=standard;
 const uri=MEME_PIECES[theme][c+role];
 const svg=decodeURIComponent(uri.slice(uri.indexOf(',')+1)).replace(/>[^<>]+<\/text>/,'>'+TYPES[t].letter+'</text>');
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
