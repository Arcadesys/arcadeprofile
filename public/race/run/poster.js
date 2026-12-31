// Native controls sit above the two illustrated crops. The wordmark scales with the menu.
window.RunPoster = (() => {
  'use strict';
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text });
  function menu(screen_, {start, setup, controls, settings, online}) {
    screen_.innerHTML = `
      <div class="scene" aria-hidden="true"></div>
      <div class="ticket">
        <h1 class="emblem" aria-label="Fur & Fenders • Time Extended">
          <svg aria-hidden="true" viewBox="0 0 510 246" width="510" height="246">
            <defs>
              <pattern id="checks" width="32" height="32" patternUnits="userSpaceOnUse">
                <path fill="#fff4d6" d="M0 0h16v16H0zM16 16h16v16H16z"/>
              </pattern>
              <g id="mark" font-family="Racing Sans One,Impact,sans-serif" font-weight="400" stroke-linejoin="round" paint-order="stroke">
                <text x="49" y="102" font-size="147" textLength="227" lengthAdjust="spacingAndGlyphs">FUR</text>
                <text x="287" y="100" font-size="104" textLength="91" lengthAdjust="spacingAndGlyphs">&amp;</text>
                <text x="19" y="191" font-size="125" textLength="461" lengthAdjust="spacingAndGlyphs">FENDERS</text>
              </g>
            </defs>
            <g transform="translate(37 6) skewX(-17)">
              <path fill="url(#checks)" d="M358 24H450V88H358z"/>
            </g>
            <use href="#mark" transform="translate(0 10)" fill="#ec3e22" stroke="#071631" stroke-width="20"/>
            <use href="#mark" transform="translate(0 7)" fill="#f45324" stroke="#ed421f" stroke-width="8"/>
            <use href="#mark" fill="#ffcf34" stroke="#071631" stroke-width="12"/>
            <path fill="#071631" d="M17 109h444l-9 8H14z"/>
            <text x="19" y="191" font-family="Racing Sans One,Impact,sans-serif" font-weight="400" font-size="125" textLength="461" lengthAdjust="spacingAndGlyphs" fill="#fff6dc" paint-order="stroke" stroke="#071631" stroke-width="10" stroke-linejoin="round">FENDERS</text>
            <path fill="#071631" stroke="#071631" stroke-width="8" d="M92 204H425L400 245H66z"/>
            <path fill="#46eee6" d="M90 202H426L404 242H68z"/>
            <path stroke="#071631" stroke-width="7" d="M106 202l-22 40m36-40-22 40m299-40-22 40m36-40-22 40"/>
            <text x="133" y="233" font-family="Saira Semi Condensed,Arial,sans-serif" font-weight="700" font-size="34" fill="#071631" textLength="231" lengthAdjust="spacingAndGlyphs" letter-spacing="3">TIME EXTENDED</text>
          </svg>
        </h1>
        <div class="modes"></div>
        <div class="utilities"></div>
      </div>`;
    const modes=screen_.querySelector('.modes'), utilities=screen_.querySelector('.utilities');
    const items = [
      ['full','Full race','5 stages',()=>start('full')],
      ['short','Short race','1 rival',()=>start('short')],
      ['split','Split screen','2 players',setup],
      ...(online ? [['online','Race online','Invite',online]] : []),
      ['controls','Controls','',controls],
      ['options','Options','',settings],
      ['replay','Crash viewer','',()=>location.assign(new URL('?race=run&impact=1', location.href))]
    ];
    for (const [id,label,hint,action] of items) {
      const button=el('button','');
      button.dataset.item=id;
      button.setAttribute('aria-label',label);
      const text=el('span','choice',label);
      button.innerHTML=icon(id);
      button.append(text);
      if (hint) {
        const note=el('span','tagline',hint);
        note.id='hint-'+id;
        button.setAttribute('aria-describedby',note.id);
        button.append(note);
        button.insertAdjacentHTML('beforeend',icon('go'));
        modes.append(button);
      } else utilities.append(button);
      button.onclick=action;
    }
    screen_.scrollTop=0;
    modes.firstChild.focus({preventScroll:true});
  }
  function icon(name) {
    const paths={
      full:'<path d="M5 29 10 4M10 5c8-5 12 4 20-1l-3 15c-9 5-12-5-20 0"/><path fill="currentColor" stroke="none" d="m10 5 7-1-1 7-7 1zm12 1 7-1-1 7-7 1zm-6 5 6 1-1 7-6-2z"/>',
      short:'<circle cx="16" cy="18" r="11"/><path d="M12 2h8m-4 1v4m8 3 3-3M16 18l5-6"/><circle cx="16" cy="18" r="1.3" fill="currentColor"/>',
      split:'<circle cx="10" cy="11" r="5"/><path d="M2 27v-2c0-9 16-9 16 0v2H2Zm18-21a5 5 0 1 1 1 10m1 3c5 0 8 2 8 8h-7"/>',
      online:'<circle cx="16" cy="16" r="13"/><ellipse cx="16" cy="16" rx="6" ry="13"/><path d="M3 16h26M6 8h20M6 24h20"/>',
      go:'<path d="m10 5 11 11-11 11" stroke-width="5"/>',
      controls:'<rect x="2" y="6" width="28" height="20" rx="4"/><path d="M7 12h.6m4.9 0h.6m5 0h.6m5 0h.6M7 16.5h.6m4.9 0h.6m5 0h.6m5 0h.6M10 21h12"/>',
      options:'<path d="M3 9h5m8 0h13M3 23h13m8 0h5"/><circle cx="12" cy="9" r="4"/><circle cx="20" cy="23" r="4"/>',
      replay:'<path d="M5 13A12 12 0 1 1 7 24M4 5v9h9"/><path d="m14 12 7 4-7 4Z" fill="currentColor"/>'
    };
    return '<svg class="symbol badge-'+name+'" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
  }
  function guide(screen_, two) {
    const grid=el('div','mapping');
    const meta=el('p','byline',two?'2 players  /  4 rivals  /  5 stages':'Slide and make close passes to earn time.');
    const cols=two?['','Player 1','Player 2']:['','Keyboard','Gamepad'];
    const rows=two?[['Steer',['A','D'],['←','→']],['Boost',['W'],['↑']],['Brake',['S'],['↓']],['Slide',['Space'],['Enter']]]:[['Steer',['←','→'],['Stick']],['Boost',['Shift'],['X']],['Brake',['↓'],['B']],['Slide',['Space'],['A']]];
    const table=el('table');
    table.setAttribute('aria-label',two?'Two player keyboard controls':'Solo controls');
    const head=table.createTHead().insertRow();
    cols.forEach(name=>{const th=el('th','',name);th.scope='col';head.append(th)});
    const body=table.createTBody();
    for(const [label,...cell] of rows) {
      const tr=body.insertRow(),th=el('th','',label);
      th.scope='row';tr.append(th);
      for(const set of cell){const td=tr.insertCell();for(const key of set)td.append(el('kbd','',key));}
    }
    grid.append(meta,table,el('p','padnote',two?'Or use gamepads. A slides, X boosts, B brakes.':'Karts accelerate automatically.'),el('p','padnote',two?'Esc or Start pauses the race.':'Esc or P pauses the race.'));
    screen_.lastChild.before(grid);
  }

  return { menu, guide };
})();
