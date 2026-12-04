// Original vector artwork for Dodar; no network, fonts or external assets.
const roles=['k','q','r','b','n','p'];
const letters={k:'K',q:'Q',r:'R',b:'B',n:'N',p:'P'};
const colors={
  cats:{w:['#fff0cf','#e6b368','#533829','#fff8e9'],b:['#505b78','#30384e','#151c2d','#b9d1ff']},
  capy:{w:['#e9bd7a','#b9854e','#523420','#fff4d2'],b:['#805448','#51342e','#2a1c24','#ffc3a0']},
  pixel:{w:['#ffdf55','#df9e29','#493322','#fff5bd'],b:['#5594ee','#315abe','#15264d','#bbdfff']}
};
// Each role has a unique silhouette: king cross, queen crown, rook turret,
// bishop mitre, knight long ears and pawn beanie.
function hat(role,accent,ink,light){
  const paths={
    k:'<path d="M43 13h14v11h11v13H57v11H43V37H32V24h11z"/>',
    q:'<path d="M22 40 17 14l20 12 13-17 13 17 20-12-5 26z"/><circle cx="17" cy="12" r="4"/><circle cx="50" cy="8" r="4"/><circle cx="83" cy="12" r="4"/>',
    r:'<path d="M24 39V13h13v9h9v-9h9v9h9v-9h12v26z"/>',
    b:'<path d="M32 40Q22 26 50 8q28 18 18 32z"/><path d="m54 17-11 13" fill="none" stroke="'+light+'"/>',
    n:'<path d="M26 40 22 9l21 18 12 9 10-13 13-9-3 27z"/>',
    p:'<path d="M34 40q0-22 16-22t16 22z"/><circle cx="50" cy="16" r="5"/>'
  };
  return '<g fill="'+accent+'" stroke="'+ink+'" stroke-width="3.3" stroke-linejoin="round">'+paths[role]+'</g>';
}
function cat(role,body,shade,ink,light){
  const mouths={k:'M41 69q9-8 18 0',q:'M39 64q11 13 22 0',r:'M43 69h14',b:'M43 66q7 8 14 0',n:'M41 65q8 11 19 1',p:'M44 65q6 5 12 0'};
  return '<g stroke="'+ink+'" stroke-width="3" stroke-linejoin="round">'
    +'<path fill="'+shade+'" d="M18 57 13 30l25 12h24l25-12-5 28q8 12-1 26H19Q10 70 18 57z"/>'
    +'<path fill="'+body+'" d="M23 53q27-21 54 0 11 8 8 21-4 14-35 14T15 74q-3-13 8-21z"/>'
    +'<path fill="'+light+'" stroke="none" d="m20 36 13 11-11 5zm60 0-13 11 11 5z"/>'
    +'<path fill="'+ink+'" stroke="none" d="M29 57q7-7 14 0v5H29zm28 0q7-7 14 0v5H57z"/>'
    +'<path fill="'+light+'" stroke="none" d="M35 58h3v3h-3zm29 0h3v3h-3z"/>'
    +'<path fill="'+ink+'" stroke="none" d="m46 63 8 0-4 5z"/>'
    +'<path d="'+mouths[role]+'" fill="none" stroke-linecap="round"/>'
    +'<path d="M15 66 8 63m7 9-7 3m77-9 7-3m-7 9 7 3" fill="none" stroke-width="2.5"/>'
    +'</g>';
}
function capy(role,body,shade,ink,light){
  return '<g stroke="'+ink+'" stroke-width="3" stroke-linejoin="round">'
    +'<circle cx="28" cy="43" r="10" fill="'+shade+'"/><circle cx="72" cy="43" r="10" fill="'+shade+'"/>'
    +'<path fill="'+body+'" d="M22 46Q50 33 78 46L86 70q0 17-36 17T14 70z"/>'
    +'<path fill="'+shade+'" d="M28 66q22-10 44 0l6 10q-28 15-56 0z"/>'
    +'<path d="M30 56h11m18 0h11" stroke-linecap="round"/>'
    +'<path fill="'+ink+'" stroke="none" d="M43 64h14l-7 6z"/><path d="M50 70v5m-8 0 8 2 8-2" fill="none" stroke-width="2"/>'
    +(role==='q'?'<path d="M32 52h12m12 0h12" stroke="'+light+'" stroke-width="3"/>':'')
    +'</g>';
}
function pixel(role,body,shade,ink,light){
  return '<g stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="miter">'
    +'<path fill="'+body+'" d="M20 43h10v-8h40v8h10v35H70v8H30v-8H20z"/>'
    +'<path fill="'+shade+'" stroke="none" d="M70 46h8v30H68v8H32v-8h36z"/>'
    +'<path fill="'+light+'" stroke="none" d="M24 46h8v9h-8zm10-9h20v7H34z"/>'
    +'<path fill="'+ink+'" stroke="none" d="M32 52h10v12H32zm26 0h10v12H58z"/>'
    +(role==='r'?'<path d="M40 72h20" stroke-linecap="square"/>':'<path d="M38 68v7h24v-7" fill="none"/>')
    +'</g>';
}
function make(theme,color,role){
  const [body,shade,ink,light]=colors[theme][color];
  const draw={cats:cat,capy:capy,pixel:pixel}[theme];
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
    +'<ellipse cx="50" cy="91" rx="33" ry="5" fill="#000" opacity=".19"/>'
    +hat(role,color==='w'?'#f7cf55':'#a0b7e9',ink,light)
    +draw(role,body,shade,ink,light)
    +'<rect x="29" y="82" width="42" height="14" rx="4" fill="'+(color==='w'?light:ink)+'" stroke="'+ink+'" stroke-width="2"/>'
    +'<text x="50" y="92.5" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle" fill="'+(color==='w'?ink:light)+'">'+letters[role]+'</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
export const MEME_PIECES=Object.freeze(Object.fromEntries(Object.keys(colors).map(theme=>[
  theme,Object.freeze(Object.fromEntries(['w','b'].flatMap(color=>roles.map(role=>[color+role,make(theme,color,role)]))))
])));
