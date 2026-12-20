import {canvas,themes} from './visual.js';

// Drawing commands use a common 48-unit artboard. Keep them font-independent.
const badges={
 Racing:'M5 34L20 14M17 34L32 14M29 34L44 14',
 Arcade:'M6 35V18Q6 12 14 12H34Q42 12 42 18V35L32 29H16ZM12 21H20M16 17V25M30 22H31M36 18H37',
 Adventure:'M3 37L19 10L35 37ZM13 21L20 25L25 20M27 24L33 15L45 37H35',
 Menu:'M8 10H40M8 24H32M8 38H23',
 Ocean:'M3 14Q8 8 14 14T25 14T36 14T46 14M3 25Q8 19 14 25T25 25T36 25T46 25M3 36Q8 30 14 36T25 36T36 36T46 36',
 Arena:'M6 8L39 41M6 8L9 18L18 9ZM28 40L40 28M9 41L20 30M28 20L41 7L39 18M8 29L20 41',
 Blank:'M7 7H41V41H7ZM24 15V33M15 24H33',
 Shooter:'M24 7A17 17 0 1 1 23.9 7ZM24 2V15M24 33V46M2 24H15M33 24H46M23 24H25',
 Puzzle:'M7 8H17C13 -2 35 -2 31 8H40V18C29 15 29 33 40 30V40H30C33 30 15 30 18 40H7V30C-2 34 -2 14 7 18Z',
 Horror:'M7 40V22C7 1 41 1 41 22V40L33 34L24 41L15 34ZM17 20V24M30 20V24',
 Quiz:'M14 15C14 2 36 2 36 15C36 23 24 24 24 30M24 38V40',
 Platformer:'M4 38H17M24 31H34M37 22H45M13 27V7L8 12M13 7L19 12',
 Luxury:'M4 17L13 7H35L44 17L24 41ZM4 17H44M24 41L16 17L24 7L32 17Z',
 Lens:'M5 36V41H14M34 41H43V36M43 13V7H34M14 7H5V13M24 13A11 11 0 1 1 23.9 13Z'
};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function card(doc,selected=false){
 const t=themes[doc.theme]||themes[0],name=doc.name||'Custom';
 const edge=selected?t.accent:'#414d60';
 const art=canvas(doc,{screen:0,preview:true}).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
 const symbol=badges[name]||badges.Lens;
 const text=(y,s,size,c)=>'<text x="145" y="'+y+'" font-family="Arial" font-size="'+size+'" font-weight="bold" fill="'+c+'">'+esc(s)+'</text>';
 return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="320" height="248" viewBox="0 0 320 248">'+
 '<defs><linearGradient id="back" x1="0%" y1="0%" x2="100%" y2="90%"><stop offset="0%" stop-color="'+t.panel+'"/><stop offset="100%" stop-color="'+t.bg+'"/></linearGradient></defs>'+
 '<rect x="2" y="2" width="316" height="244" rx="22" fill="url(#back)" stroke="'+edge+'" stroke-width="'+(selected?4:2)+'"/>'+
 '<circle cx="169" cy="56" r="31" fill="'+t.accent+'" opacity=".08"/>'+
 '<path transform="translate(150 37) scale(.8)" d="'+symbol+'" fill="none" stroke="'+t.accent+'" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'+
 '<rect x="13" y="21" width="114" height="206" rx="12" fill="#090e19" stroke="'+t.secondary+'" stroke-opacity=".55" stroke-width="2"/>'+
 '<g transform="translate(16 28) scale(.3)">'+art+'</g>'+
 text(129,name,Math.min(32,280/Math.max(1,name.length)),t.ink)+text(160,t.name,19,t.accent)+
 [t.accent,t.secondary,t.ink].map((c,i)=>'<circle cx="'+(153+i*23)+'" cy="202" r="8" fill="'+c+'"/>').join('')+
 (selected?'<circle cx="280" cy="43" r="19" fill="'+t.accent+'"/><path d="M271 43L278 50L290 36" fill="none" stroke="'+t.bg+'" stroke-width="4" stroke-linecap="round"/>':'')+
 '</svg>';
}
