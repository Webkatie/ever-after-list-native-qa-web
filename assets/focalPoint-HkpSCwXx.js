const s={x:.5,y:.35},r=o=>typeof o=="number"&&Number.isFinite(o)&&o>=0&&o<=1,c=(o,t)=>{const n=r(o)?o:s.x,e=r(t)?t:s.y;return`${Math.round(n*1e3)/10}% ${Math.round(e*1e3)/10}%`},i=(o,t)=>{const n=c(o,t);return{objectPosition:n,transformOrigin:n}};export{i as f};
//# sourceMappingURL=focalPoint-HkpSCwXx.js.map
