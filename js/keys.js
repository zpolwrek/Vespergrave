'use strict';
// Key bindings. Keys are stored by physical position (KeyboardEvent.code); extra mouse buttons are Mouse3 to Mouse5.
// Left click, right click and Esc are fixed.
const BIND_LIST=[
 ['skill1','Skill 1','Digit1'],['skill2','Skill 2','Digit2'],['skill3','Skill 3','Digit3'],['skill4','Skill 4','Digit4'],['skill5','Skill 5','Digit5'],['skill6','Skill 6','Digit6'],['skill7','Skill 7','Digit7'],['skill8','Skill 8','Digit8'],
 ['hp','Life potion','KeyQ'],['mp','Mana potion','KeyE'],['portal','Return to town','KeyT'],['inv','Inventory','KeyI'],['skills','Skill tree','KeyK'],['map','Map','KeyM'],['quests','Journal','KeyJ'],['codex','Item list','KeyL'],['dance','Dance','KeyG'],['stand','Attack in place (hold)','Shift'],['labels','Show all loot and gold (hold)','Alt']];
// spare keys that also work, unless the player has bound them to something else
const SPARE={KeyB:'inv',KeyC:'inv',KeyS:'skills',Tab:'map',Space:'close',Numpad1:'skill1',Numpad2:'skill2',Numpad3:'skill3',Numpad4:'skill4',Numpad5:'skill5',Numpad6:'skill6',Numpad7:'skill7',Numpad8:'skill8'};
const Keys={store:'vespergrave.keys',map:{},layout:null,
 defaults(){return Object.fromEntries(BIND_LIST.map(b=>[b[0],b[2]]));},
 load(){this.map=this.defaults();try{const s=JSON.parse(localStorage.getItem(this.store)||'{}');const m={...this.map};for(const k in m)if(typeof s[k]==='string')m[k]=s[k];
  // an action added since these keys were saved must not take a key the player already uses
  for(const k in m)if(typeof s[k]!=='string'){const used=c=>Object.keys(m).some(o=>o!==k&&m[o]===c);if(used(m[k]))m[k]=['KeyJ','KeyL','KeyO','KeyU','KeyP','KeyN','KeyH','KeyY','KeyG','KeyZ','KeyX','KeyV','KeyF','KeyR'].find(c=>!used(c))||m[k];}if(new Set(Object.values(m)).size===BIND_LIST.length)this.map=m;}catch(e){}
  // print the letters of the player's own keyboard layout where the browser can tell us
  try{navigator.keyboard?.getLayoutMap?.().then(l=>{this.layout=l;UI.keysChanged();},()=>{});}catch(e){}},
 save(){try{localStorage.setItem(this.store,JSON.stringify(this.map));}catch(e){}},
 code(e){return e.code.replace(/^(Shift|Alt|Control|Meta)(Left|Right)$/,'$1');},
 action(code){for(const k in this.map)if(this.map[k]===code)return k;return SPARE[code]||null;},
 // keys the browser or the game keeps for itself
 reserved(code){return!code||/^(Escape|Control|Meta|OS|F\d+|ContextMenu|PrintScreen|CapsLock|NumLock|ScrollLock|Unidentified)$/.test(code);},
 // give an action a key; whatever held that key gets the old one, so nothing is ever left without a key
 set(action,code){const old=this.map[action],other=Object.keys(this.map).find(k=>k!==action&&this.map[k]===code);if(other)this.map[other]=old;this.map[action]=code;this.save();return other||null;},
 reset(){this.map=this.defaults();this.save();},
 name(a){return BIND_LIST.find(b=>b[0]===a)[1].replace(' (hold)','');},
 label(a){const c=this.map[a];const l=this.layout?.get(c);if(l&&l.trim())return l.toUpperCase();const N={Space:'Space',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Mouse3:'Middle click',Mouse4:'Mouse 4',Mouse5:'Mouse 5',ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right'};
  return N[c]||c.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ').replace(/([a-z])([A-Z])/g,'$1 $2');},
 short(a){return this.label(a).replace('Middle click','M3').replace('Mouse ','M').replace('Num ','N').replace('Backspace','Bksp').replace('Page ','Pg');}
};
