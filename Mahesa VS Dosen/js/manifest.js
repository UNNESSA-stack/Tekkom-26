// Daftar semua gambar (sprite dan latar) beserta ukuran dan titik acuannya.
const EXPORT_SCALE = 2; // sprite diekspor 2x, digambar 1/2 ukuran
const SPRITE_DEFS = {
 "arka_run_0": {
  "file": "assets/sprites/arka_run_0.png",
  "w": 290,
  "h": 368,
  "ax": 145,
  "ay": 360
 },
 "arka_run_1": {
  "file": "assets/sprites/arka_run_1.png",
  "w": 290,
  "h": 368,
  "ax": 145,
  "ay": 360
 },
 "arka_run_2": {
  "file": "assets/sprites/arka_run_2.png",
  "w": 290,
  "h": 368,
  "ax": 145,
  "ay": 360
 },
 "arka_run_3": {
  "file": "assets/sprites/arka_run_3.png",
  "w": 290,
  "h": 368,
  "ax": 145,
  "ay": 360
 },
 "arka_jump_up": {
  "file": "assets/sprites/arka_jump_up.png",
  "w": 290,
  "h": 368,
  "ax": 145,
  "ay": 360
 },
 "arka_jump_down": {
  "file": "assets/sprites/arka_jump_down.png",
  "w": 290,
  "h": 368,
  "ax": 145,
  "ay": 360
 },
 "arka_slide": {
  "file": "assets/sprites/arka_slide.png",
  "w": 290,
  "h": 368,
  "ax": 145,
  "ay": 360
 },
 "arka_hurt": {
  "file": "assets/sprites/arka_hurt.png",
  "w": 290,
  "h": 368,
  "ax": 145,
  "ay": 360
 },
 "arka_shuttle_0": {
  "file": "assets/sprites/arka_shuttle_0.png",
  "w": 527,
  "h": 323,
  "ax": 264,
  "ay": 316
 },
 "arka_shuttle_1": {
  "file": "assets/sprites/arka_shuttle_1.png",
  "w": 527,
  "h": 323,
  "ax": 264,
  "ay": 316
 },
 "arka_shuttle_broken": {
  "file": "assets/sprites/arka_shuttle_broken.png",
  "w": 527,
  "h": 323,
  "ax": 264,
  "ay": 316
 },
 "arka_plane_0": {
  "file": "assets/sprites/arka_plane_0.png",
  "w": 488,
  "h": 257,
  "ax": 244,
  "ay": 128
 },
 "arka_plane_1": {
  "file": "assets/sprites/arka_plane_1.png",
  "w": 488,
  "h": 257,
  "ax": 244,
  "ay": 128
 },
 "arka_plane_tilt": {
  "file": "assets/sprites/arka_plane_tilt.png",
  "w": 488,
  "h": 257,
  "ax": 244,
  "ay": 128
 },
 "damar_walk_0": {
  "file": "assets/sprites/damar_walk_0.png",
  "w": 287,
  "h": 345,
  "ax": 143,
  "ay": 338
 },
 "damar_walk_1": {
  "file": "assets/sprites/damar_walk_1.png",
  "w": 287,
  "h": 345,
  "ax": 143,
  "ay": 338
 },
 "damar_throw_0": {
  "file": "assets/sprites/damar_throw_0.png",
  "w": 287,
  "h": 345,
  "ax": 143,
  "ay": 338
 },
 "damar_throw_1": {
  "file": "assets/sprites/damar_throw_1.png",
  "w": 287,
  "h": 345,
  "ax": 143,
  "ay": 338
 },
 "proj_tugas": {
  "file": "assets/sprites/proj_tugas.png",
  "w": 98,
  "h": 89,
  "ax": 49,
  "ay": 44
 },
 "proj_kertas": {
  "file": "assets/sprites/proj_kertas.png",
  "w": 131,
  "h": 127,
  "ax": 66,
  "ay": 64
 },
 "proj_berkas": {
  "file": "assets/sprites/proj_berkas.png",
  "w": 146,
  "h": 125,
  "ax": 73,
  "ay": 62
 },
 "obs_cat_0": {
  "file": "assets/sprites/obs_cat_0.png",
  "w": 271,
  "h": 204,
  "ax": 136,
  "ay": 204
 },
 "obs_box_0": {
  "file": "assets/sprites/obs_box_0.png",
  "w": 194,
  "h": 201,
  "ax": 97,
  "ay": 201
 },
 "obs_barrier_0": {
  "file": "assets/sprites/obs_barrier_0.png",
  "w": 244,
  "h": 193,
  "ax": 122,
  "ay": 193
 },
 "obs_cone_0": {
  "file": "assets/sprites/obs_cone_0.png",
  "w": 116,
  "h": 154,
  "ax": 58,
  "ay": 154
 },
 "obs_cat_1": {
  "file": "assets/sprites/obs_cat_1.png",
  "w": 334,
  "h": 181,
  "ax": 167,
  "ay": 181
 },
 "obs_crate_0": {
  "file": "assets/sprites/obs_crate_0.png",
  "w": 256,
  "h": 208,
  "ax": 128,
  "ay": 208
 },
 "obs_barrier_1": {
  "file": "assets/sprites/obs_barrier_1.png",
  "w": 259,
  "h": 214,
  "ax": 130,
  "ay": 214
 },
 "obs_cone_1": {
  "file": "assets/sprites/obs_cone_1.png",
  "w": 122,
  "h": 187,
  "ax": 61,
  "ay": 187
 },
 "monkey_0": {
  "file": "assets/sprites/monkey_0.png",
  "w": 302,
  "h": 211,
  "ax": 151,
  "ay": 205
 },
 "monkey_1": {
  "file": "assets/sprites/monkey_1.png",
  "w": 302,
  "h": 211,
  "ax": 151,
  "ay": 205
 },
 "monkey_2": {
  "file": "assets/sprites/monkey_2.png",
  "w": 302,
  "h": 211,
  "ax": 151,
  "ay": 205
 },
 "monkey_hang_0": {
  "file": "assets/sprites/monkey_hang_0.png",
  "w": 226,
  "h": 375,
  "ax": 113,
  "ay": 0
 },
 "monkey_hang_1": {
  "file": "assets/sprites/monkey_hang_1.png",
  "w": 248,
  "h": 344,
  "ax": 124,
  "ay": 0
 },
 "cloud_0": {
  "file": "assets/sprites/cloud_0.png",
  "w": 393,
  "h": 238,
  "ax": 196,
  "ay": 119
 },
 "cloud_1": {
  "file": "assets/sprites/cloud_1.png",
  "w": 393,
  "h": 238,
  "ax": 196,
  "ay": 119
 },
 "eagle_0": {
  "file": "assets/sprites/eagle_0.png",
  "w": 303,
  "h": 208,
  "ax": 152,
  "ay": 104
 },
 "eagle_1": {
  "file": "assets/sprites/eagle_1.png",
  "w": 303,
  "h": 208,
  "ax": 152,
  "ay": 104
 },
 "drone_0": {
  "file": "assets/sprites/drone_0.png",
  "w": 238,
  "h": 98,
  "ax": 119,
  "ay": 49
 },
 "drone_1": {
  "file": "assets/sprites/drone_1.png",
  "w": 238,
  "h": 98,
  "ax": 119,
  "ay": 49
 },
 "coin_0": {
  "file": "assets/sprites/coin_0.png",
  "w": 83,
  "h": 83,
  "ax": 42,
  "ay": 42
 },
 "coin_1": {
  "file": "assets/sprites/coin_1.png",
  "w": 83,
  "h": 83,
  "ax": 42,
  "ay": 42
 },
 "coin_2": {
  "file": "assets/sprites/coin_2.png",
  "w": 83,
  "h": 83,
  "ax": 42,
  "ay": 42
 },
 "coin_3": {
  "file": "assets/sprites/coin_3.png",
  "w": 83,
  "h": 83,
  "ax": 42,
  "ay": 42
 },
 "item_flashdisk": {
  "file": "assets/sprites/item_flashdisk.png",
  "w": 138,
  "h": 117,
  "ax": 69,
  "ay": 58
 },
 "item_helm_0": {
  "file": "assets/sprites/item_helm_0.png",
  "w": 122,
  "h": 122,
  "ax": 61,
  "ay": 61
 },
 "item_helm_1": {
  "file": "assets/sprites/item_helm_1.png",
  "w": 125,
  "h": 116,
  "ax": 62,
  "ay": 58
 },
 "item_helm_2": {
  "file": "assets/sprites/item_helm_2.png",
  "w": 125,
  "h": 128,
  "ax": 62,
  "ay": 64
 },
 "item_helm_3": {
  "file": "assets/sprites/item_helm_3.png",
  "w": 122,
  "h": 89,
  "ax": 61,
  "ay": 44
 },
 "item_drink_0": {
  "file": "assets/sprites/item_drink_0.png",
  "w": 69,
  "h": 145,
  "ax": 34,
  "ay": 72
 },
 "item_drink_1": {
  "file": "assets/sprites/item_drink_1.png",
  "w": 90,
  "h": 114,
  "ax": 45,
  "ay": 57
 },
 "item_drink_2": {
  "file": "assets/sprites/item_drink_2.png",
  "w": 69,
  "h": 139,
  "ax": 34,
  "ay": 70
 },
 "item_drink_3": {
  "file": "assets/sprites/item_drink_3.png",
  "w": 76,
  "h": 116,
  "ax": 38,
  "ay": 58
 },
 "item_key": {
  "file": "assets/sprites/item_key.png",
  "w": 179,
  "h": 182,
  "ax": 90,
  "ay": 91
 },
 "ramp": {
  "file": "assets/sprites/ramp.png",
  "w": 384,
  "h": 357,
  "ax": 192,
  "ay": 357
 },
 "fx_spark": {
  "file": "assets/sprites/fx_spark.png",
  "w": 109,
  "h": 99,
  "ax": 54,
  "ay": 50
 },
 "fx_boom_0": {
  "file": "assets/sprites/fx_boom_0.png",
  "w": 290,
  "h": 230,
  "ax": 145,
  "ay": 223
 },
 "fx_boom_1": {
  "file": "assets/sprites/fx_boom_1.png",
  "w": 290,
  "h": 230,
  "ax": 145,
  "ay": 223
 },
 "fx_boom_2": {
  "file": "assets/sprites/fx_boom_2.png",
  "w": 290,
  "h": 230,
  "ax": 145,
  "ay": 223
 },
 "fx_boom_3": {
  "file": "assets/sprites/fx_boom_3.png",
  "w": 290,
  "h": 230,
  "ax": 145,
  "ay": 223
 },
 "fx_dust_0": {
  "file": "assets/sprites/fx_dust_0.png",
  "w": 184,
  "h": 139,
  "ax": 92,
  "ay": 133
 },
 "fx_dust_1": {
  "file": "assets/sprites/fx_dust_1.png",
  "w": 184,
  "h": 139,
  "ax": 92,
  "ay": 133
 },
 "fx_dust_2": {
  "file": "assets/sprites/fx_dust_2.png",
  "w": 184,
  "h": 139,
  "ax": 92,
  "ay": 133
 },
 "fx_dust_3": {
  "file": "assets/sprites/fx_dust_3.png",
  "w": 184,
  "h": 139,
  "ax": 92,
  "ay": 133
 },
 "hud_coin": {
  "file": "assets/sprites/hud_coin.png",
  "w": 73,
  "h": 76,
  "ax": 0,
  "ay": 0
 },
 "hud_heart": {
  "file": "assets/sprites/hud_heart.png",
  "w": 70,
  "h": 66,
  "ax": 0,
  "ay": 0
 },
 "hud_boss": {
  "file": "assets/sprites/hud_boss.png",
  "w": 730,
  "h": 210,
  "ax": 0,
  "ay": 0,
  "fill": [
   9,
   0,
   722,
   185
  ]
 },
 "hud_power": {
  "file": "assets/sprites/hud_power.png",
  "w": 486,
  "h": 140,
  "ax": 0,
  "ay": 0,
  "fill": [
   4,
   7,
   479,
   98
  ]
 },
 "icon_shield": {
  "file": "assets/sprites/icon_shield.png",
  "w": 115,
  "h": 114,
  "ax": 58,
  "ay": 57
 },
 "icon_magnet": {
  "file": "assets/sprites/icon_magnet.png",
  "w": 114,
  "h": 114,
  "ax": 57,
  "ay": 57
 },
 "icon_key": {
  "file": "assets/sprites/icon_key.png",
  "w": 115,
  "h": 114,
  "ax": 58,
  "ay": 57
 },
 "btn_play": {
  "file": "assets/sprites/btn_play.png",
  "w": 391,
  "h": 196,
  "ax": 196,
  "ay": 98
 },
 "btn_retry": {
  "file": "assets/sprites/btn_retry.png",
  "w": 431,
  "h": 196,
  "ax": 216,
  "ay": 98
 },
 "btn_shop": {
  "file": "assets/sprites/btn_shop.png",
  "w": 391,
  "h": 195,
  "ax": 196,
  "ay": 98
 },
 "btn_pause": {
  "file": "assets/sprites/btn_pause.png",
  "w": 129,
  "h": 118,
  "ax": 64,
  "ay": 59
 },
 "btn_mute": {
  "file": "assets/sprites/btn_mute.png",
  "w": 133,
  "h": 118,
  "ax": 66,
  "ay": 59
 },
 "btn_sound_on": {
  "file": "assets/sprites/btn_sound_on.png",
  "w": 133,
  "h": 116,
  "ax": 66,
  "ay": 58
 },
 "ui_board": {
  "file": "assets/sprites/ui_board.png",
  "w": 1546,
  "h": 823,
  "ax": 773,
  "ay": 412
 },
 "zia_run_0": {
  "file": "assets/sprites/zia_run_0.png",
  "w": 250,
  "h": 322,
  "ax": 125,
  "ay": 308
 },
 "zia_run_1": {
  "file": "assets/sprites/zia_run_1.png",
  "w": 189,
  "h": 322,
  "ax": 94,
  "ay": 308
 },
 "zia_run_2": {
  "file": "assets/sprites/zia_run_2.png",
  "w": 217,
  "h": 322,
  "ax": 108,
  "ay": 308
 },
 "zia_run_3": {
  "file": "assets/sprites/zia_run_3.png",
  "w": 226,
  "h": 322,
  "ax": 113,
  "ay": 308
 },
 "zia_jump_up": {
  "file": "assets/sprites/zia_jump_up.png",
  "w": 222,
  "h": 336,
  "ax": 111,
  "ay": 322
 },
 "zia_jump_down": {
  "file": "assets/sprites/zia_jump_down.png",
  "w": 170,
  "h": 296,
  "ax": 85,
  "ay": 282
 },
 "zia_slide": {
  "file": "assets/sprites/zia_slide.png",
  "w": 303,
  "h": 226,
  "ax": 151,
  "ay": 212
 },
 "zia_hurt": {
  "file": "assets/sprites/zia_hurt.png",
  "w": 257,
  "h": 233,
  "ax": 128,
  "ay": 219
 },
 "zia_shuttle_0": {
  "file": "assets/sprites/zia_shuttle_0.png",
  "w": 568,
  "h": 311,
  "ax": 284,
  "ay": 299
 },
 "zia_shuttle_1": {
  "file": "assets/sprites/zia_shuttle_1.png",
  "w": 525,
  "h": 312,
  "ax": 262,
  "ay": 300
 },
 "zia_shuttle_broken": {
  "file": "assets/sprites/zia_shuttle_broken.png",
  "w": 525,
  "h": 347,
  "ax": 253,
  "ay": 335
 },
 "zia_plane_0": {
  "file": "assets/sprites/zia_plane_0.png",
  "w": 501,
  "h": 227,
  "ax": 250,
  "ay": 113
 },
 "zia_plane_1": {
  "file": "assets/sprites/zia_plane_1.png",
  "w": 496,
  "h": 220,
  "ax": 247,
  "ay": 110
 },
 "zia_plane_tilt": {
  "file": "assets/sprites/zia_plane_tilt.png",
  "w": 486,
  "h": 269,
  "ax": 243,
  "ay": 134
 },
 "devan_run_0": {
  "file": "assets/sprites/devan_run_0.png",
  "w": 248,
  "h": 322,
  "ax": 124,
  "ay": 308
 },
 "devan_run_1": {
  "file": "assets/sprites/devan_run_1.png",
  "w": 181,
  "h": 322,
  "ax": 90,
  "ay": 308
 },
 "devan_run_2": {
  "file": "assets/sprites/devan_run_2.png",
  "w": 218,
  "h": 322,
  "ax": 109,
  "ay": 308
 },
 "devan_run_3": {
  "file": "assets/sprites/devan_run_3.png",
  "w": 223,
  "h": 322,
  "ax": 111,
  "ay": 308
 },
 "devan_jump_up": {
  "file": "assets/sprites/devan_jump_up.png",
  "w": 218,
  "h": 331,
  "ax": 109,
  "ay": 317
 },
 "devan_jump_down": {
  "file": "assets/sprites/devan_jump_down.png",
  "w": 170,
  "h": 296,
  "ax": 85,
  "ay": 282
 },
 "devan_slide": {
  "file": "assets/sprites/devan_slide.png",
  "w": 303,
  "h": 232,
  "ax": 151,
  "ay": 218
 },
 "devan_hurt": {
  "file": "assets/sprites/devan_hurt.png",
  "w": 262,
  "h": 232,
  "ax": 131,
  "ay": 218
 },
 "devan_shuttle_0": {
  "file": "assets/sprites/devan_shuttle_0.png",
  "w": 559,
  "h": 308,
  "ax": 279,
  "ay": 297
 },
 "devan_shuttle_1": {
  "file": "assets/sprites/devan_shuttle_1.png",
  "w": 519,
  "h": 309,
  "ax": 259,
  "ay": 297
 },
 "devan_shuttle_broken": {
  "file": "assets/sprites/devan_shuttle_broken.png",
  "w": 522,
  "h": 343,
  "ax": 261,
  "ay": 332
 },
 "devan_plane_0": {
  "file": "assets/sprites/devan_plane_0.png",
  "w": 498,
  "h": 236,
  "ax": 249,
  "ay": 118
 },
 "devan_plane_1": {
  "file": "assets/sprites/devan_plane_1.png",
  "w": 497,
  "h": 235,
  "ax": 248,
  "ay": 117
 },
 "devan_plane_tilt": {
  "file": "assets/sprites/devan_plane_tilt.png",
  "w": 488,
  "h": 271,
  "ax": 244,
  "ay": 135
 },
 "keysa_run_0": {
  "file": "assets/sprites/keysa_run_0.png",
  "w": 250,
  "h": 313,
  "ax": 125,
  "ay": 299
 },
 "keysa_run_1": {
  "file": "assets/sprites/keysa_run_1.png",
  "w": 185,
  "h": 322,
  "ax": 92,
  "ay": 308
 },
 "keysa_run_2": {
  "file": "assets/sprites/keysa_run_2.png",
  "w": 213,
  "h": 322,
  "ax": 106,
  "ay": 308
 },
 "keysa_run_3": {
  "file": "assets/sprites/keysa_run_3.png",
  "w": 236,
  "h": 296,
  "ax": 118,
  "ay": 282
 },
 "keysa_jump_up": {
  "file": "assets/sprites/keysa_jump_up.png",
  "w": 225,
  "h": 329,
  "ax": 112,
  "ay": 315
 },
 "keysa_jump_down": {
  "file": "assets/sprites/keysa_jump_down.png",
  "w": 162,
  "h": 262,
  "ax": 81,
  "ay": 248
 },
 "keysa_slide": {
  "file": "assets/sprites/keysa_slide.png",
  "w": 301,
  "h": 222,
  "ax": 150,
  "ay": 208
 },
 "keysa_hurt": {
  "file": "assets/sprites/keysa_hurt.png",
  "w": 264,
  "h": 229,
  "ax": 132,
  "ay": 215
 },
 "keysa_shuttle_0": {
  "file": "assets/sprites/keysa_shuttle_0.png",
  "w": 567,
  "h": 307,
  "ax": 283,
  "ay": 295
 },
 "keysa_shuttle_1": {
  "file": "assets/sprites/keysa_shuttle_1.png",
  "w": 527,
  "h": 308,
  "ax": 263,
  "ay": 296
 },
 "keysa_shuttle_broken": {
  "file": "assets/sprites/keysa_shuttle_broken.png",
  "w": 526,
  "h": 346,
  "ax": 253,
  "ay": 334
 },
 "keysa_plane_0": {
  "file": "assets/sprites/keysa_plane_0.png",
  "w": 499,
  "h": 246,
  "ax": 249,
  "ay": 123
 },
 "keysa_plane_1": {
  "file": "assets/sprites/keysa_plane_1.png",
  "w": 496,
  "h": 242,
  "ax": 248,
  "ay": 121
 },
 "keysa_plane_tilt": {
  "file": "assets/sprites/keysa_plane_tilt.png",
  "w": 488,
  "h": 270,
  "ax": 244,
  "ay": 135
 }
};
const BG_DEFS = {
 "sky": {
  "file": "assets/images/bg_sky.jpg",
  "w": 3904,
  "h": 1088
 },
 "road": {
  "file": "assets/images/bg_road.jpg",
  "w": 2405,
  "h": 370
 },
 "landmark": {
  "file": "assets/images/bg_landmark.png",
  "w": 2261,
  "h": 221
 },
 "trees": {
  "file": "assets/images/bg_trees.png",
  "w": 2752,
  "h": 351
 }
};
