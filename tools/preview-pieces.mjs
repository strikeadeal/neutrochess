import { chromium } from '@playwright/test';
import { pieceSvg } from '../src/pieces.js';
const cells = (size) => ['w','b'].map(c => ['k','q','r','b','n','p'].map((t,i) => `<div style="width:${size}px;height:${size}px;background:${(i + (c==='b'?1:0))%2?'#6e9c6b':'#ebe8d6'}">${pieceSvg(c,t)}</div>`).join('')).map(r=>`<div style="display:flex">${r}</div>`).join('');
const html = `<body style="margin:0;background:#232220;padding:10px">${cells(120)}<div style="height:10px"></div>${cells(46)}</body>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 760, height: 400 } });
await p.setContent(html.replace(/<svg /g, '<svg width="100%" height="100%" '));
await p.screenshot({ path: '/tmp/claude-0/s/pieces.png' }); await b.close();
