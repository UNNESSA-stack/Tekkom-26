/* skills.js — efek skill. Skills.use(id, state). Cooldown diatur di game.js (SKILLS di config.js).
 * Mau tambah skill baru? Tambah 'case' di sini + entri di SKILLS (config.js) + teks di js/lang.
 */
window.Skills = {
  use(id, S) {
    const p = S.p;
    if (window.Boss) Boss.skillHit(S, id);   // skill tertentu juga melukai bos

    switch (id) {
      // Lompatan super, bisa di udara
      case 'leap':
        p.vy = CFG.jumpV * 1.3;
        p.onGround = false;
        Fx.burst(CFG.px, CFG.GROUND - p.y, 12, '#ffd23f', 130, 0.5);
        break;

      // Hancurkan rintangan di depan
      case 'slash':
        S.slash = 0.35;
        S.obs = S.obs.filter(o => {
          if (o.x > CFG.px && o.x < CFG.px + CFG.slashRange) {
            Fx.burst(o.x, o.y + o.h / 2, 12, '#ffffff', 150, 0.5);
            return false;
          }
          return true;
        });
        break;

      // Kebal sementara
      case 'shield':
        S.shield = CFG.shieldTime;
        break;

      // Tarik Berry
      case 'magnet':
        S.magnet = CFG.magnetTime;
        break;
    }
  }
};