import roomTempleBuddhaUrl from './assets/images/pb_room_temple_buddha_1797323956170.jpg';
import roomPaperShopUrl from './assets/images/pb_room_paper_shop_1797323957011.jpg';
import roomSchoolClassroomUrl from './assets/images/pb_room_school_classroom_1797323959201.jpg';
import { registerBundledPaperBrideAssets } from './paperBrideStory';

export function initBundledPaperBrideAssets(): void {
  registerBundledPaperBrideAssets({
    portrait_protagonist: '/assets/mingdeng/lin_halfbody.png',
    portrait_black_cat: '/assets/mingdeng/black_cat_spirit.jpg',
    portrait_sun_paper: '/assets/mingdeng/npc_sun_normal.png',
    portrait_zhao_noodle: '/assets/mingdeng/npc_zhao_normal.png',
    portrait_monk_zhijing: '/assets/mingdeng/npc_monk_normal.png',
    portrait_geng_watchman: '/assets/mingdeng/npc_geng_normal.png',
    portrait_school_teacher: '/assets/mingdeng/npc_shen_normal.png',
    portrait_student_liang: '/assets/mingdeng/npc_liang_normal.png',
    portrait_dr_sun: '/assets/mingdeng/npc_doctor_normal.png',
    portrait_boatman_jiang: '/assets/mingdeng/npc_jiang_normal.png',
    portrait_gu_elder: '/assets/mingdeng/npc_gu_normal.png',
    portrait_baozi_wang: '/assets/mingdeng/boss_baozi_wang.jpg',
    portrait_fortune_yuan: '/assets/mingdeng/boss_fortune_yuan.jpg',
    portrait_newsboy_aming: '/assets/mingdeng/boss_newsboy_aming.jpg',
    portrait_flower_lian: '/assets/mingdeng/boss_flower_lian.jpg',
    room_apothecary_tea: '/assets/mingdeng/shop_apothecary_closeup.jpg',
    room_lin_residence: '/assets/mingdeng/lin_ancestral_manor.jpg',
    room_lin_inner_room: '/assets/mingdeng/lin_ancestral_manor.jpg',
    room_paper_shop: roomPaperShopUrl,
    room_school_classroom: roomSchoolClassroomUrl,
    room_temple_buddha: roomTempleBuddhaUrl,
  });
}
