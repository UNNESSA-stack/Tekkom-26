// Uji otomatis (hanya untuk sandbox AI, TIDAK dibutuhkan untuk menjalankan game).
// Butuh: npm i puppeteer-core @sparticuz/chromium. Jalankan: node tools/browser-test.js
const chromium = require('@sparticuz/chromium').default || require('@sparticuz/chromium');
const puppeteer = require('puppeteer-core');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.wav':'audio/wav','.ttf':'font/ttf'};
const srv = http.createServer((q,r)=>{ let p = decodeURIComponent(q.url.split('?')[0]); if(p==='/')p='/index.html';
  fs.readFile(path.join(ROOT,p),(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}); r.end(d);});});
const sleep = (ms)=>new Promise(r=>setTimeout(r,ms));
const S = ROOT + '/';
(async()=>{
  await new Promise(r=>srv.listen(8125,r));
  const browser = await puppeteer.launch({args: chromium.args, executablePath: await chromium.executablePath(), headless: 'shell'});
  const page = await browser.newPage(); await page.setViewport({width:960,height:540});
  const errs=[]; page.on('pageerror',e=>errs.push('PAGEERROR '+e.message)); page.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  // 1. buka lewat file:// seperti user
  await page.goto('file://'+ROOT+'/index.html'); await sleep(1800);
  console.log('A file:// scene=', await page.evaluate(()=>Game.scene.constructor.name), ' font Pixelify dimuat=', await page.evaluate(()=>document.fonts.check('bold 20px "Pixelify Sans"')));
  await sleep(3500);
  await page.screenshot({path:S+'h_menu.png'});
  // 2. klik CARA BERMAIN
  await page.mouse.click(480,469); await sleep(300);
  console.log('B help terbuka=', await page.evaluate(()=>Game.scene.showHelp));
  await page.screenshot({path:S+'h_help.png'});
  await page.mouse.click(480,453); await sleep(300);
  console.log('C help tertutup=', !(await page.evaluate(()=>Game.scene.showHelp)));
  // 3. klik MULAI
  await page.mouse.click(480,402); await sleep(400);
  console.log('D setelah klik MULAI=', await page.evaluate(()=>Game.scene.constructor.name));
  await sleep(2300);
  // 4. klik kiri menebas ke arah kursor
  const info = await page.evaluate(()=>{
    const g=Game.scene; g.enemies.forEach(e=>e.dead=true); g.enemies=[]; g.queue=[];
    const p=g.player; p.x=0;p.y=60; p.state='idle'; p.hurtDone=0; p.invincible=999;
    const e=g.spawnEnemy('warrior', -55, 60); e.state='chase'; e.cooldown=99; e.speed=0; // musuh di KIRI
    g.camera.snapTo(p);
    return {hp:e.hp, sx:e.x-g.camera.x, sy:e.y-g.camera.y-18};
  });
  await sleep(300);
  await page.mouse.click(Math.round(info.sx), Math.round(info.sy)); await sleep(500);
  const after = await page.evaluate(()=>{const e=Game.scene.enemies[0]; return e?{hp:e.hp}:{gone:true}});
  console.log('E klik kiri ke kiri: sebelum', info.hp, 'sesudah', JSON.stringify(after), '| player menghadap kiri=', await page.evaluate(()=>Game.scene.player.facingX<0));
  // 5. klik kanan guling
  await page.evaluate(()=>{const p=Game.scene.player; p.state='idle'; p.rollCd=0; p.invincible=0;});
  await page.mouse.move(700,300); await page.mouse.click(700,300,{button:'right'}); await sleep(90);
  console.log('F klik kanan guling:', JSON.stringify(await page.evaluate(()=>({state:Game.scene.player.state, kebal:Game.scene.player.invincible>0, dx:Game.scene.player.x}))));
  await sleep(400);
  await page.screenshot({path:S+'h_play_cooldown.png'});
  // contextmenu dicegah?
  console.log('G contextmenu dicegah=', await page.evaluate(()=>!document.getElementById('game').dispatchEvent(new MouseEvent('contextmenu',{cancelable:true,bubbles:true}))));
  await sleep(900);
  await page.screenshot({path:S+'h_play_ready.png'});
  // 6. jeda lalu klik LANJUT
  await page.evaluate(()=>{const p=Game.scene.player; p.invincible=0;});
  await page.keyboard.press('Escape'); await sleep(300);
  console.log('H state jeda=', await page.evaluate(()=>Game.scene.state));
  await page.mouse.click(480,253); await sleep(300);
  const st = await page.evaluate(()=>({state:Game.scene.state, pstate:Game.scene.player.state}));
  console.log('I klik LANJUT:', JSON.stringify(st), '(pemain tidak boleh langsung menebas karena klik tadi)');
  // 7. jeda lalu klik MENU UTAMA
  await page.keyboard.press('Escape'); await sleep(250);
  await page.mouse.click(480,333); await sleep(400);
  console.log('J klik MENU UTAMA=', await page.evaluate(()=>Game.scene.constructor.name));
  // 8. mulai lagi (Enter), kartu upgrade diklik
  await page.keyboard.press('Enter'); await sleep(600);
  await page.evaluate(()=>{const g=Game.scene; g.enemies=[]; g.queue=[]; g.upgradeChoices=Upgrades.pick(g.player,3); g.setState('upgrade');});
  await sleep(200); await page.screenshot({path:S+'h_upgrade.png'});
  await page.mouse.click(222,285); await sleep(300);
  console.log('K klik kartu upgrade -> wave', await page.evaluate(()=>Game.scene.wave), 'state', await page.evaluate(()=>Game.scene.state), 'upgrade dimiliki', await page.evaluate(()=>JSON.stringify(Game.scene.player.upgrades)));
  // 9. kalah lalu klik MAIN LAGI dan MENU UTAMA
  await sleep(2200);
  await page.evaluate(()=>{const g=Game.scene; g.player.invincible=0; g.player.hp=1; g.player.hurt(5,0,0);}); await sleep(2000);
  await page.screenshot({path:S+'h_gameover.png'});
  await page.mouse.click(480,399); await sleep(500);
  console.log('L klik MAIN LAGI=', await page.evaluate(()=>Game.scene.constructor.name+':wave'+Game.scene.wave));
  await sleep(2200);
  await page.evaluate(()=>{const g=Game.scene; g.player.invincible=0; g.player.hp=1; g.player.hurt(5,0,0);}); await sleep(2000);
  await page.mouse.click(480,467); await sleep(500);
  console.log('M klik MENU UTAMA=', await page.evaluate(()=>Game.scene.constructor.name));
  console.log('ERRORS', JSON.stringify(errs));
  await browser.close(); srv.close();
})().catch(e=>{console.log('FATAL',e.message); process.exit(1);});
