import { CLASSIC_PIECES } from './pieces-classic.mjs';
import { MODERN_PIECES } from './pieces-modern.mjs';
import { MEME_PIECES } from './pieces-memes.mjs';
// GPL-3.0-or-later. All setup UI operates locally.
import { BOTS, BOT_GROUPS, botById } from './bots.mjs';

const $ = id => document.getElementById(id);
export function portraitFor(bot) {
  const face=document.createElement('span');
  face.className='bot-face';
  face.dataset.style=String(bot.style);
  for(const [key,value] of [['hair',bot.hair],['skin',bot.skin],['shirt',bot.shirt]])
    face.style.setProperty('--'+key,value);
  for(const part of ['body','neck','head','hair','eyes','mouth']){
    const node=document.createElement('span');
    node.className='face-'+part;
    face.appendChild(node);
  }
  return face;
}

export function initializeBotMenu({settings,onStart,onClose}) {
  const state={botId:settings.botId||'tim',color:settings.color||'w',
    mode:settings.hintMode||'all',pieces:settings.pieces||'classic',
    board:settings.board||'green',match:settings.match||'bot',time:String(settings.time||0),friendCoach:!!settings.friendCoach,autoFlip:!!settings.autoFlip};
  const selectBot=id=>{
    state.botId=id;
    const bot=botById(id);
    $('selectedBotName').textContent=bot.name;
    $('selectedBotElo').textContent=String(bot.elo);
    $('selectedBotDescription').textContent=bot.bio;
    $('botQuote').textContent=bot.elo<=300
      ? 'Не обещаю выиграть, но попробую!'
      : bot.elo<1000 ? 'Проверим, кто сегодня играет лучше.'
      : bot.elo<1800 ? 'Не торопись. Каждый ход важен.'
      : 'Начнём. Удачи тебе.';
    $('selectedBotPortrait').replaceChildren(portraitFor(bot));
    for(const button of $('botGrid').querySelectorAll('[data-bot]')){
      const active=button.dataset.bot===id;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    }
  };
  const makeBot=bot=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='bot-tile';
    button.dataset.bot=bot.id;
    button.setAttribute('aria-label',bot.name+' '+bot.elo);
    button.appendChild(portraitFor(bot));
    const name=document.createElement('span');
    name.className='bot-tile-name';
    name.textContent=bot.name;
    const rating=document.createElement('span');
    rating.className='bot-tile-rating';
    rating.textContent=String(bot.elo);
    button.append(name,rating);
    button.addEventListener('click',()=>selectBot(bot.id));
    return button;
  };
  const catalog=document.createDocumentFragment();
  for(const group of BOT_GROUPS){
    const members=BOTS.filter(bot=>bot.group===group);
    const section=document.createElement('section');
    section.className='bot-group';
    const title=document.createElement('div');
    title.className='bot-group-head';
    const heading=document.createElement('b');
    heading.textContent=group;
    const count=document.createElement('small');
    count.textContent=members.length+' ботов';
    title.append(heading,count);
    const row=document.createElement('div');
    row.className='bot-grid-row';
    for(const bot of members)row.appendChild(makeBot(bot));
    section.append(title,row);catalog.appendChild(section);
  }
  $('botGrid').replaceChildren(catalog);
  const bind=(holder,dataKey,stateKey)=>{
    const node=$(holder);
    node.addEventListener('click',event=>{
      const button=event.target.closest('button[data-'+dataKey+']');
      if(!button || !node.contains(button))return;
      state[stateKey]=button.dataset[dataKey];
      repaintChoices();
    });
  };
  const repaintChoices=()=>{
    for(const [holder,key,value] of [
      ['colorChoices','color',state.color],['modeChoices','mode',state.mode],
      ['pieceChoices','pieces',state.pieces],['boardChoices','board',state.board],
      ['matchChoices','match',state.match],['timeChoices','time',state.time]
    ]) for(const button of $(holder).querySelectorAll('button')){
      const active=button.dataset[key]===value;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    }
  };
  function paintMatch(){
    const friend=state.match==='friend';
    for(const id of ['botSetupInfo','botGrid','botColorField','botModeField'])$(id).hidden=friend;
    $('friendInfo').hidden=!friend;$('friendCoachField').hidden=!friend;
    $('friendCoach').checked=state.friendCoach;
    $('friendFlipField').hidden=!friend;
    $('friendAutoFlip').checked=state.autoFlip;
    $('setupScreen').classList.toggle('friend-setup',friend);
  }
  bind('matchChoices','match','match');
  $('matchChoices').addEventListener('click',paintMatch);
  bind('timeChoices','time','time');
  $('friendCoach').addEventListener('change',()=>{state.friendCoach=$('friendCoach').checked;});
  $('friendAutoFlip').addEventListener('change',()=>{state.autoFlip=$('friendAutoFlip').checked;});
  bind('colorChoices','color','color');
  bind('modeChoices','mode','mode');
  const themes={classic:CLASSIC_PIECES,modern:MODERN_PIECES,...MEME_PIECES};
  for(const button of $('pieceChoices').querySelectorAll('[data-pieces]')){
    const name=button.textContent;
    const preview=document.createElement('span');
    preview.className='piece-preview';
    preview.setAttribute('aria-hidden','true');
    for(const key of ['wk','bq','wn']){
      const img=document.createElement('img');img.src=themes[button.dataset.pieces][key];img.alt='';
      preview.append(img);
    }
    const label=document.createElement('span');label.textContent=name;
    button.replaceChildren(preview,label);
  }
  bind('pieceChoices','pieces','pieces');
  bind('boardChoices','board','board');

  const close=()=>{
    $('setupScreen').hidden=true;
    document.body.classList.remove('setup-open');
    onClose?.();
  };
  const open=()=>{
    state.botId=settings.botId||'tim';
    state.color=settings.color||'w';
    state.mode=settings.hintMode||'all';
    state.pieces=settings.pieces||'classic';
    state.board=settings.board||'green';
    state.match=settings.match||'bot';
    state.time=String(settings.time||0);
    state.friendCoach=!!settings.friendCoach;
    state.autoFlip=!!settings.autoFlip;
    paintMatch();
    $('setupScreen').hidden=false;
    document.body.classList.add('setup-open');
    $('closeSetupBtn').hidden=false;
    selectBot(state.botId);
    repaintChoices();
    $('setupScreen').scrollTop=0;
  };
  $('closeSetupBtn').addEventListener('click',close);
  $('launchGameBtn').addEventListener('click',()=>{
    const choice={...state};
    close();
    onStart(choice);
  });
  selectBot(state.botId);
  repaintChoices();
  paintMatch();
  return {open,close,isOpen:()=>!$('setupScreen').hidden};
}
