const n={lat:54.2379,lng:-2.3697};function a(e){const t=Number(e.latitude),l=Number(e.longitude);return!(e.latitude==null||e.longitude==null||!Number.isFinite(t)||!Number.isFinite(l)||t===0&&l===0||e.location_precision==="country_fallback"||Math.abs(t-n.lat)<1e-4&&Math.abs(l-n.lng)<1e-4)}export{a as h};
//# sourceMappingURL=locationPrecision-CyKX8A1J.js.map
