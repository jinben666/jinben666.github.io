'use strict';
const lineIcons={
 back:'m15 5-7 7 7 7',right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',forward:'M4 12h16m-6-6 6 6-6 6',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5.5 5.5',
 star:'M12 2.5 15 9l7 .8-5.2 4.9 1.5 6.8-6.3-3.4-6.3 3.4 1.5-6.8L2 9.8 9 9z',
 close:'M6 6l12 12M6 18 18 6',check:'m4 12 5 5L20 6',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.6M3 12h.6M3 19h.6',
 home:'M3 10 12 2.7 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM9 16h6',
 book:'M12 6Q8 3 2.5 5v14Q8 17 12 20q4-3 9.5-1V5Q16 3 12 6v14',
 review:'M3 19h18M5 15v-4m7 4V5m7 10V8',
 pen:'M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M9 15l1-4 9-9 3 3-9 9z',
 card:'M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z',
 light:'M9 17v-1c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7v1zM10 21h4',
 expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',minus:'M5 12h14',plus:'M5 12h14m-7-7v14',
 calendar:'M4 5h16q1 0 1 1v13q0 2-2 2H5q-2 0-2-2V6q0-1 1-1ZM7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',
 replay:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',text:'M4 5h16m-8 0v15m-4 0h8',
 branch:'M7 3v14m0 0a2 2 0 1 0 .1 0M7 12q10 0 10-6m0 0a2 2 0 1 0-.1 0',
 box:'m12 2 9 5v10l-9 5-9-5V7Zm0 10L3 7m9 5 9-5m-9 5v10',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-5 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
 file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6',
 link:'m10 14 4-4m-6 1 5-5a4 4 0 0 1 6 6l-2 2m-1-1-5 5a4 4 0 0 1-6-6l2-2',
 spark:'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Zm9-2v6m-3-3h6',
 laptop:'M4 4h16v12H4zM2 19h20',
 roll:'M3 18 6 6q.4-2 2.5-1.5l11 2.7Q22 8 21 10l-3 10q-.3 2-3 1L4 18.5ZM9 9h.2m5.8 7h.2m-3.7-3.5h.2M14 2l5 1',
 mark:'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM9 8l6 6m-6 0 6-6M4 18h15',
 layers:'m12 3 10 5-10 5L2 8Zm-9 9 9 5 9-5M3 16l9 5 9-5',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5M12 7.5v.2',
 trash:'M4 6h16m-14 0 1 15h10l1-15M9 6V3h6v3m-7 5h0m2 0v6m4-6v6',
};
function icon(name,size=22,solid=false){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${solid?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="${lineIcons[name]}"/></svg>`
}
