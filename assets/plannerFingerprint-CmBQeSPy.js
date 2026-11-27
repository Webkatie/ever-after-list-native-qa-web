function l(t){const n=JSON.stringify(t?{g:t.guests,t:t.tables}:null);let e=5381;for(let r=0;r<n.length;r++)e=(e*33^n.charCodeAt(r))>>>0;return`${n.length}-${e.toString(36)}`}export{l as p};
//# sourceMappingURL=plannerFingerprint-CmBQeSPy.js.map
